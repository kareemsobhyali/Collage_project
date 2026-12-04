import { Router, Response } from "express";
import crypto from "crypto";
import prisma from "../../prisma.js";
import { authenticateBranch, AuthRequest } from "../../middleware/auth.js";
import { clampCancellationCompensation } from "../../utils/security.helpers.js";
import { 
  notifyOrderStatusChanged, 
  notifyOrderAddonProposed,
  notifyDriverAssigned,
  notifyDriverUnassigned,
  notifyUserUpdated
} from "../../sockets/socketManager.js";
import { awardLoyaltyPointsIfCompleted, activateWheelPrizeIfCompleted, sendOrderCancellationWhatsAppAlert } from "../../services/settings.service.js";
import { canDriverServeBranch, isOrderAcceptedByDriver, clearOrderAcceptedByDriver } from "../../services/driver.service.js";
import { restoreFlashDealsForOrder } from "../../services/flashDeal.service.js";
import { findBestSmartDriverForBranch } from "../../services/dispatch.service.js";
import {
  sanitizeZoneNameForMatch,
  stripCustomDeliveryZonePrefix,
  recalculateOrderTotalForDeliveryFee,
} from "../customer/customer.helpers.js";

const router = Router();

router.use(authenticateBranch);

// 16. جلب طلبات الفرع (شامل عدد طلبات العميل وملاحظات المطعم وحالة الحظر)
router.get("/orders", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { status } = req.query;

    const orders = await prisma.order.findMany({
      where: {
        branchId,
        status: status ? String(status) : undefined,
      },
      include: {
        items: true,
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            isBlocked: true,
            restaurantNotes: true,
            _count: {
              select: { orders: true },
            },
          },
        },
        driver: {
          select: { id: true, name: true, phone: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const branchCrmRecords = await prisma.branchBlockedCustomer.findMany({
      where: { branchId },
    });
    const branchCrmMap = new Map(branchCrmRecords.map((b) => [b.userId, b]));

    const enrichedOrders = await Promise.all(
      orders.map(async (o) => {
        const branchCrm = branchCrmMap.get(o.userId);
        const effectiveIsBlocked = branchCrm ? branchCrm.isBlocked : Boolean(o.user?.isBlocked);
        const effectiveNotes = branchCrm?.notes !== undefined && branchCrm?.notes !== null
          ? branchCrm.notes
          : (o.user?.restaurantNotes || null);

        return {
          ...o,
          isDriverAccepted: Boolean(o.driverPickedUpAt) || (o.driverId ? await isOrderAcceptedByDriver(o.id) : false),
          user: o.user
            ? {
                ...o.user,
                isBlocked: effectiveIsBlocked,
                restaurantNotes: effectiveNotes,
              }
            : o.user,
        };
      })
    );

    res.json(enrichedOrders);
  } catch (error) {
    console.error("Get branch orders error:", error);
    res.status(500).json({ error: "فشل استرجاع طلبات الفرع" });
  }
});

// 17. تحديث حالة الطلب من الديسكتوب (قبول، تحضير، جاهز، مكتمل، رفض)
router.put("/orders/:id/status", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { 
      status, 
      estimatedMinutes, 
      reason,
      compensationType,
      compensationValue,
      compensationDiscountType,
      compensationNote
    } = req.body;
    const branchId = req.branch!.branchId;

    const validStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "REJECTED"];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: "حالة الطلب غير صالحة" });
      return;
    }

    const existingOrder = await prisma.order.findFirst({
      where: { id, branchId },
    });
    if (!existingOrder) {
      res.status(404).json({ error: "الطلب غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    if (existingOrder.status === "REJECTED" && status !== "REJECTED") {
      res.status(400).json({ error: "لا يمكن إعادة فتح أو تغيير حالة طلب تم إلغاؤه واسترداد قيمته مسبقاً" });
      return;
    }
    if (existingOrder.status === "COMPLETED" && status !== "COMPLETED") {
      res.status(400).json({ error: "لا يمكن تغيير حالة طلب مكتمل بالفعل" });
      return;
    }

    const updateData: any = { status };
    const now = new Date();

    if (estimatedMinutes !== undefined && Number(estimatedMinutes) > 0) {
      updateData.estimatedMinutes = Number(estimatedMinutes);
    }

    let compensationDetails: any = null;

    if (status === "ACCEPTED" || status === "PREPARING") {
      if (!existingOrder.acceptedAt) {
        updateData.acceptedAt = now;
      }
      if (!existingOrder.preparingAt) {
        updateData.preparingAt = now;
      }
    } else if (status === "READY") {
      if (!existingOrder.readyAt) {
        updateData.readyAt = now;
      }
    } else if (status === "COMPLETED") {
      if (!existingOrder.completedAt) {
        updateData.completedAt = now;
      }
    } else if (status === "REJECTED") {
      if (!existingOrder.cancelledAt) {
        updateData.cancelledAt = now;
      }
      const rawReason = (reason || req.body.reason || req.body.notes || "").trim();
      if (rawReason) {
        updateData.notes = existingOrder.notes
          ? `${existingOrder.notes} | سبب الإلغاء: ${rawReason}`
          : `سبب الإلغاء: ${rawReason}`;
      }

      if (compensationType === "POINTS" && Number(compensationValue) > 0) {
        const pts = clampCancellationCompensation("POINTS", Number(compensationValue), "", existingOrder.total);
        compensationDetails = {
          type: "POINTS",
          amount: pts,
          note: compensationNote?.trim() || null,
          message: `تم إضافة ${pts} نقطة ولاء لمحفظتك كتعويض واعتذار من المطعم 🎁`,
        };
      } else if (compensationType === "COUPON" && Number(compensationValue) > 0) {
        const randSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        const couponCode = `SORRY-${randSuffix}`;
        const discType = compensationDiscountType === "FIXED" ? "FIXED" : "PERCENT";
        const val = clampCancellationCompensation("COUPON", Number(compensationValue), discType, existingOrder.total);
        const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

        compensationDetails = {
          type: "COUPON",
          code: couponCode,
          discountType: discType,
          value: val,
          expiresAt: expiresAt.toISOString(),
          note: compensationNote?.trim() || null,
          message: `تم منحك كود خصم خاص (${couponCode}) بقيمة ${val}${discType === "PERCENT" ? "%" : " ج.م"} كاعتذار من المطعم لطلبك القادم 🏷️`,
        };
      }

      if (compensationDetails) {
        const compText = `[تعويض العميل: ${compensationDetails.message}${compensationDetails.note ? ` | ${compensationDetails.note}` : ''}]`;
        updateData.notes = updateData.notes ? `${updateData.notes} | ${compText}` : compText;
      }
    }

    let updatedOrder: any;
    if (status === "REJECTED" && existingOrder.status !== "REJECTED") {
      updatedOrder = await prisma.$transaction(async (tx) => {
        if (existingOrder.wheelReward) {
          try {
            const parsedReward = typeof existingOrder.wheelReward === "string" ? JSON.parse(existingOrder.wheelReward) : existingOrder.wheelReward;
            if (parsedReward.isPendingDelivery || parsedReward.status === "PENDING_DELIVERY") {
              parsedReward.isPendingDelivery = false;
              parsedReward.status = "CANCELLED";
              parsedReward.voided = true;
              updateData.wheelReward = JSON.stringify(parsedReward);
              if (parsedReward.couponCode) {
                await tx.promoCode.updateMany({
                  where: { code: parsedReward.couponCode },
                  data: { isActive: false, maxUses: 0 },
                });
              }
            }
          } catch (_e) {}
        }

        const claim = await tx.order.updateMany({
          where: { id, branchId, status: { not: "REJECTED" } },
          data: updateData,
        });
        if (claim.count === 0) {
          throw new Error("ORDER_ALREADY_REJECTED");
        }

        if (compensationDetails?.type === "POINTS") {
          await tx.user.update({
            where: { id: existingOrder.userId },
            data: { loyaltyPoints: { increment: compensationDetails.amount } },
          });
        } else if (compensationDetails?.type === "COUPON") {
          await tx.promoCode.create({
            data: {
              code: compensationDetails.code,
              discountType: compensationDetails.discountType,
              value: compensationDetails.value,
              minOrder: 0,
              maxUses: 1,
              oncePerUser: true,
              showInDeals: false,
              assignedUserId: existingOrder.userId,
              assignedUserPhone: existingOrder.customerPhone,
              assignedUserName: existingOrder.customerName,
              applicableBranchIds: JSON.stringify([branchId]),
              expiresAt: new Date(compensationDetails.expiresAt),
              isActive: true,
            },
          });
        }

        await restoreFlashDealsForOrder(id, tx);

        const orderRes = await tx.order.findUniqueOrThrow({
          where: { id },
          include: {
            items: true,
            branch: {
              select: { id: true, name: true, phone: true, address: true, logoUrl: true },
            },
            user: {
              select: {
                id: true,
                name: true,
                phone: true,
                isBlocked: true,
                restaurantNotes: true,
                _count: {
                  select: { orders: true },
                },
              },
            },
            driver: { select: { id: true, name: true, phone: true } },
          },
        });

        if (existingOrder.walletDiscount > 0 || (existingOrder.pointsAwarded && existingOrder.pointsEarned > 0)) {
          const targetUser = await tx.user.findUnique({ where: { id: existingOrder.userId } });
          if (targetUser) {
            const refundedWallet = Number(((targetUser.walletBalance || 0) + (existingOrder.walletDiscount || 0)).toFixed(2));
            const updateUserData: any = { walletBalance: refundedWallet };
            if (existingOrder.pointsAwarded && existingOrder.pointsEarned > 0) {
              updateUserData.loyaltyPoints = Math.max(0, (targetUser.loyaltyPoints || 0) - existingOrder.pointsEarned);
            }
            await tx.user.update({
              where: { id: existingOrder.userId },
              data: updateUserData,
            });
          }
        }

        if (existingOrder.promoCode) {
          const promo = await tx.promoCode.findUnique({ where: { code: existingOrder.promoCode } });
          if (promo && promo.usedCount > 0) {
            await tx.promoCode.update({
              where: { id: promo.id },
              data: { usedCount: { decrement: 1 } },
            }).catch(() => {});
          }
        }

        return orderRes;
      });

      if (compensationDetails?.type === "POINTS") {
        const freshUser = await prisma.user.findUnique({
          where: { id: existingOrder.userId },
          select: { id: true, loyaltyPoints: true, walletBalance: true },
        });
        if (freshUser) {
          notifyUserUpdated(existingOrder.userId, freshUser);
        }
      }

      sendOrderCancellationWhatsAppAlert(id, (req.body.reason || req.body.notes || "").trim()).catch(() => {});
    } else {
      updatedOrder = await prisma.order.update({
        where: { id },
        data: updateData,
        include: {
          items: true,
          branch: {
            select: { id: true, name: true, phone: true, address: true, logoUrl: true },
          },
          user: {
            select: {
              id: true,
              name: true,
              phone: true,
              isBlocked: true,
              restaurantNotes: true,
              _count: {
                select: { orders: true },
              },
            },
          },
          driver: { select: { id: true, name: true, phone: true } },
        },
      });

      if (status === "COMPLETED") {
        await awardLoyaltyPointsIfCompleted(id);
        await activateWheelPrizeIfCompleted(id);
      }
    }

    updatedOrder = {
      ...updatedOrder,
      cancellationCompensation: compensationDetails,
      isDriverAccepted: Boolean(updatedOrder.driverPickedUpAt) || (updatedOrder.driverId ? await isOrderAcceptedByDriver(id) : false),
    };

    notifyOrderStatusChanged(id, branchId, updatedOrder, updatedOrder.driverId || undefined);

    res.json({ success: true, order: updatedOrder });
  } catch (error: any) {
    if (error?.message === "ORDER_ALREADY_REJECTED") {
      res.status(400).json({ error: "تم إلغاء هذا الطلب بالفعل" });
      return;
    }
    console.error("Update order status error:", error);
    res.status(500).json({ error: "فشل تحديث حالة الطلب" });
  }
});

// 17.5 اقتراح إضافة صنف خاص أو تعديل الفاتورة للعميل
router.post("/orders/:id/propose-addon", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { name, price, note } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      res.status(400).json({ error: "يرجى تحديد اسم الإضافة أو الصنف المطلوب" });
      return;
    }
    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice < 0) {
      res.status(400).json({ error: "يرجى إدخال سعر صحيح للإضافة" });
      return;
    }

    const order = await prisma.order.findFirst({
      where: { id, branchId },
      include: { items: true, user: true }
    });

    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    if (["COMPLETED", "REJECTED", "CANCELLED"].includes(order.status)) {
      res.status(400).json({ error: "لا يمكن اقتراح إضافة لطلب مكتمل أو ملغي" });
      return;
    }

    const proposal = {
      id: "prop_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
      name: name.trim(),
      price: numPrice,
      note: note ? String(note).trim() : null,
      status: "PENDING",
      createdAt: new Date().toISOString(),
      respondedAt: null
    };

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        customAddonProposal: JSON.stringify(proposal)
      },
      include: {
        items: true,
        branch: {
          select: { id: true, name: true, phone: true, address: true, logoUrl: true },
        },
        user: {
          select: { id: true, name: true, phone: true, isBlocked: true, restaurantNotes: true },
        },
        driver: { select: { id: true, name: true, phone: true } },
      }
    });

    notifyOrderStatusChanged(id, branchId, updatedOrder, updatedOrder.driverId || undefined);
    notifyOrderAddonProposed(id, order.userId, {
      orderId: id,
      orderNumber: order.orderNumber,
      branchName: updatedOrder.branch?.name || "المطعم",
      proposal,
      order: updatedOrder
    });

    res.json({ success: true, order: updatedOrder, proposal });
  } catch (error: any) {
    console.error("Propose addon error:", error);
    res.status(500).json({ error: "فشل إرسال اقتراح الإضافة للعميل" });
  }
});

// 17.6 تحديث منطقة التوصيل ورسوم التوصيل للطلب من جهة الفرع (اختيار منطقة موجودة أو كتابة منطقة + سعر يدوياً)
router.put("/orders/:id/delivery-zone", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { mode, zoneId, zoneName, deliveryFee, saveToBranchZones } = req.body || {};

    const order = await prisma.order.findFirst({
      where: { id, branchId },
    });

    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    if (order.orderType !== "DELIVERY") {
      res.status(400).json({ error: "هذا الطلب استلام من الفرع ولا يتطلب منطقة توصيل" });
      return;
    }

    if (["COMPLETED", "REJECTED", "CANCELLED"].includes(order.status)) {
      res.status(400).json({ error: "لا يمكن تعديل منطقة التوصيل لطلب مكتمل أو ملغي" });
      return;
    }

    let finalZoneName = "";
    let finalFee = 0;
    let createdZone: any = null;

    if (mode === "EXISTING" || (zoneId && mode !== "MANUAL")) {
      const zone = await prisma.branchDeliveryZone.findFirst({
        where: { id: String(zoneId || ""), branchId },
      });
      if (!zone) {
        res.status(400).json({ error: "المنطقة المختارة غير موجودة ضمن مناطق الفرع" });
        return;
      }
      finalZoneName = sanitizeZoneNameForMatch(zone.name) || zone.name.trim();
      finalFee = Math.max(0, Number(zone.fee) || 0);
    } else {
      finalZoneName = stripCustomDeliveryZonePrefix(String(zoneName || "")).slice(0, 120);
      if (finalZoneName.length < 2) {
        res.status(400).json({ error: "يرجى كتابة اسم منطقة التوصيل بشكل صحيح" });
        return;
      }
      const parsedFee = Number(deliveryFee);
      if (!Number.isFinite(parsedFee) || parsedFee < 0) {
        res.status(400).json({ error: "يرجى إدخال قيمة صحيحة لرسوم التوصيل (0 أو أكثر)" });
        return;
      }
      finalFee = Number(parsedFee.toFixed(2));

      if (Boolean(saveToBranchZones)) {
        const existingZones = await prisma.branchDeliveryZone.findMany({ where: { branchId } });
        const alreadyExists = existingZones.some(
          (z) => sanitizeZoneNameForMatch(z.name).toLowerCase() === finalZoneName.toLowerCase()
        );
        if (!alreadyExists) {
          createdZone = await prisma.branchDeliveryZone.create({
            data: {
              branchId,
              name: finalZoneName,
              fee: finalFee,
            },
          });
        }
      }
    }

    let isFreeDeliveryPromo = false;
    if (order.promoCode) {
      const promo = await prisma.promoCode.findUnique({ where: { code: order.promoCode } });
      if (promo?.discountType === "FREE_DELIVERY") {
        isFreeDeliveryPromo = true;
      }
    }

    const totals = recalculateOrderTotalForDeliveryFee(
      {
        subtotal: order.subtotal,
        discount: order.discount,
        walletDiscount: order.walletDiscount,
        isFreeDeliveryPromo,
      },
      finalFee
    );

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        deliveryZoneName: finalZoneName,
        deliveryFee: totals.deliveryFee,
        discount: totals.discount,
        total: totals.total,
      },
      include: {
        items: true,
        branch: {
          select: {
            id: true,
            name: true,
            phone: true,
            address: true,
            logoUrl: true,
            spinWheelEnabled: true,
            cashbackEnabled: true,
            cashbackPercentage: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            isBlocked: true,
            restaurantNotes: true,
            _count: { select: { orders: true } },
          },
        },
        driver: { select: { id: true, name: true, phone: true } },
      },
    });

    const enrichedUpdated = {
      ...updatedOrder,
      isDriverAccepted:
        Boolean(updatedOrder.driverPickedUpAt) ||
        (updatedOrder.driverId ? await isOrderAcceptedByDriver(id, updatedOrder.driverId) : false),
    };

    notifyOrderStatusChanged(id, branchId, enrichedUpdated, enrichedUpdated.driverId || undefined);

    res.json({ success: true, order: enrichedUpdated, createdZone });
  } catch (error: any) {
    console.error("Update order delivery zone error:", error);
    res.status(500).json({ error: "فشل تحديث منطقة ورسوم التوصيل للطلب" });
  }
});

// 22. إسناد الطلب لطيار محدد أو إسناد تلقائي ذكي
router.put("/orders/:id/assign-driver", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;
    const { driverId } = req.body;

    const order = await prisma.order.findFirst({
      where: { id, branchId },
    });
    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    if (driverId && order.status === "PENDING") {
      res.status(400).json({ error: "لا يمكن إسناد كابتن توصيل للطلب قبل قبول الطلب وتأكيده أولاً" });
      return;
    }

    let finalDriverId: string | null = driverId || null;
    let smartDispatchMeta: any = null;

    if (driverId === "AUTO") {
      const bestCandidate = await findBestSmartDriverForBranch(branchId);
      if (!bestCandidate) {
        res.status(400).json({ error: "لا يوجد كباتن توصيل نشطون متاحون حالياً لهذا الفرع" });
        return;
      }
      finalDriverId = bestCandidate.driver.id;
      smartDispatchMeta = {
        id: bestCandidate.driver.id,
        name: bestCandidate.driver.name,
        phone: bestCandidate.driver.phone,
        activeOrdersCount: bestCandidate.activeOrdersCount,
        distanceKm: bestCandidate.distanceKm,
        hasLiveGps: bestCandidate.hasLiveGps,
      };
    } else if (finalDriverId) {
      const assignedDriver = await prisma.deliveryDriver.findUnique({
        where: { id: finalDriverId },
      });
      if (!assignedDriver || !assignedDriver.isActive) {
        res.status(400).json({ error: "الطيار المحدد غير متاح حالياً" });
        return;
      }
      const allowed = await canDriverServeBranch(assignedDriver.id, assignedDriver.branchId, branchId);
      if (!allowed) {
        res.status(400).json({ error: "الطيار المحدد غير مصرح له بتوصيل طلبات هذا المطعم" });
        return;
      }
    }

    const oldDriverId = order.driverId;

    await clearOrderAcceptedByDriver(id);

    const rawUpdated = await prisma.order.update({
      where: { id },
      data: {
        driverId: finalDriverId,
        driverAssignedAt: finalDriverId ? new Date() : null,
        driverPickedUpAt: finalDriverId ? order.driverPickedUpAt : null,
      },
      include: {
        items: true,
        branch: {
          select: { id: true, name: true, phone: true, address: true, logoUrl: true },
        },
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            isBlocked: true,
            restaurantNotes: true,
            _count: {
              select: { orders: true },
            },
          },
        },
        driver: { select: { id: true, name: true, phone: true } },
      },
    });

    const updated = {
      ...rawUpdated,
      isDriverAccepted: Boolean(rawUpdated.driverPickedUpAt) || (finalDriverId ? await isOrderAcceptedByDriver(id, finalDriverId) : false),
    };

    if (oldDriverId && oldDriverId !== finalDriverId) {
      notifyDriverUnassigned(oldDriverId, id);
    }

    if (finalDriverId) {
      notifyDriverAssigned(finalDriverId, updated);
    }
    notifyOrderStatusChanged(id, branchId, updated, finalDriverId || undefined);

    res.json({
      success: true,
      order: updated,
      autoAssignedDriver: smartDispatchMeta,
    });
  } catch (error) {
    console.error("Assign driver error:", error);
    res.status(500).json({ error: "فشل إسناد الطلب للطيار" });
  }
});

// 25. جلب أو توليد رمز استلام الطلب من الطيار (Branch Return PIN)
router.get("/orders/:id/return-pin", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;
    const order = await prisma.order.findFirst({
      where: { id, branchId },
      include: { driver: { select: { name: true, phone: true } } },
    });
    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    const key = `branch_return_pin_${id}`;
    let record = await prisma.systemSetting.findUnique({ where: { key } });
    let pin = "";
    if (record && record.value) {
      try {
        const parsed = JSON.parse(record.value);
        pin = parsed.pin;
      } catch (_e) {}
    }
    if (!pin) {
      pin = String(crypto.randomInt(1000, 10000));
      await prisma.systemSetting.upsert({
        where: { key },
        update: { value: JSON.stringify({ pin, createdAt: new Date().toISOString() }) },
        create: { key, value: JSON.stringify({ pin, createdAt: new Date().toISOString() }) },
      });
    }

    res.json({
      success: true,
      pin,
      orderNumber: order.orderNumber,
      driverName: order.driver?.name || "الطيار",
    });
  } catch (error) {
    console.error("Get branch return pin error:", error);
    res.status(500).json({ error: "فشل توليد رمز استلام الطلب" });
  }
});

// 26. تأكيد استلام الوجبة المرتجعة من الطيار فورياً من جهة الكاشير
router.post("/orders/:id/confirm-return-from-driver", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;
    const order = await prisma.order.findFirst({
      where: { id, branchId },
      include: { driver: { select: { name: true } } },
    });
    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    const oldDriverId = order.driverId;
    const driverName = order.driver?.name || "الطيار";

    await clearOrderAcceptedByDriver(id);
    await prisma.systemSetting.deleteMany({ where: { key: `branch_return_pin_${id}` } });

    const updated = await prisma.order.update({
      where: { id },
      data: {
        driverId: null,
        driverAssignedAt: null,
        driverPickedUpAt: null,
        status: "READY",
        notes: `${order.notes ? order.notes + " | " : ""}تم استلام الوجبة بالفرع من الكابتن (${driverName})`,
      },
      include: {
        items: true,
        branch: { select: { id: true, name: true, phone: true, address: true, logoUrl: true } },
        user: { select: { id: true, name: true, phone: true } },
      },
    });

    if (oldDriverId) {
      notifyDriverUnassigned(oldDriverId, id);
    }
    notifyOrderStatusChanged(id, branchId, updated);

    res.json({
      success: true,
      message: "تم استلام الوجبة من الطيار بنجاح وإلغاء مسؤوليته عنها",
      order: updated,
    });
  } catch (error) {
    console.error("Confirm return from driver error:", error);
    res.status(500).json({ error: "فشل استلام الطلب من الطيار" });
  }
});

export default router;
