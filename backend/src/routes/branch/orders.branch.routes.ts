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
  notifyUserUpdated,
  notifyMenuItemAvailabilityChanged
} from "../../sockets/socketManager.js";
import { awardLoyaltyPointsIfCompleted, activateWheelPrizeIfCompleted, sendOrderCancellationWhatsAppAlert } from "../../services/settings.service.js";
import { canDriverServeBranch, isOrderAcceptedByDriver, clearOrderAcceptedByDriver } from "../../services/driver.service.js";
import { restoreFlashDealsForOrder } from "../../services/flashDeal.service.js";
import { restoreOrderStock, recalculateModifiedOrderTotals } from "../../services/orderModify.helpers.js";
import { findBestSmartDriverForBranch } from "../../services/dispatch.service.js";
import {
  sanitizeZoneNameForMatch,
  stripCustomDeliveryZonePrefix,
  recalculateOrderTotalForDeliveryFee,
} from "../customer/customer.helpers.js";
import { parsePaginationParams, setPaginationHeaders } from "../../utils/pagination.helpers.js";

const router = Router();

router.use(authenticateBranch);

// 16. جلب طلبات الفرع (شامل عدد طلبات العميل وملاحظات المطعم وحالة الحظر مع دعم التصفح والبحث اختيارياً)
router.get("/orders", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { status } = req.query;
    const { paginated, page, limit, skip, search } = parsePaginationParams(req.query as Record<string, any>);

    const whereClause: any = {
      branchId,
      ...(status ? { status: String(status) } : {}),
    };

    if (search) {
      const parsedOrderNum = parseInt(search.replace(/^#/, ""), 10);
      whereClause.OR = [
        { customerName: { contains: search, mode: "insensitive" } },
        { customerPhone: { contains: search, mode: "insensitive" } },
        { addressText: { contains: search, mode: "insensitive" } },
        ...(!isNaN(parsedOrderNum) ? [{ orderNumber: parsedOrderNum }] : []),
      ];
    }

    if (paginated) {
      const totalCount = await prisma.order.count({ where: whereClause });
      setPaginationHeaders(res, totalCount, page, limit);
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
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
      ...(paginated ? { skip, take: limit } : {}),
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
    let restoredStockItemIds: string[] = [];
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

        restoredStockItemIds = await restoreOrderStock(id, tx);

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
      for (const reEnabledItemId of restoredStockItemIds) {
        notifyMenuItemAvailabilityChanged(branchId, {
          type: "ITEM",
          id: reEnabledItemId,
          isAvailable: true,
          unavailableUntil: null,
        });
      }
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

// 27. تعديل أصناف الطلب النشط من الكاشير عند نفاد صنف (حذف / تعديل الكمية / استبدال بصنف آخر)
router.put("/orders/:id/modify-items", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { actions, reason } = req.body as {
      actions?: Array<{
        type: "REMOVE" | "UPDATE_QTY" | "REPLACE";
        orderItemId: string;
        quantity?: number;
        markUnavailable?: boolean;
        markOriginalUnavailable?: boolean;
        replacementMenuItemId?: string;
        replacementSizeName?: string | null;
      }>;
      reason?: string;
    };

    if (!Array.isArray(actions) || actions.length === 0) {
      res.status(400).json({ error: "يرجى تحديد إجراء واحد على الأقل لتعديل الطلب" });
      return;
    }

    const existingOrder = await prisma.order.findFirst({
      where: { id, branchId },
      include: { items: true },
    });
    if (!existingOrder) {
      res.status(404).json({ error: "الطلب غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    if (!["PENDING", "ACCEPTED", "PREPARING"].includes(existingOrder.status)) {
      res.status(400).json({
        error: "يمكن تعديل أصناف الطلب فقط أثناء حالات الانتظار أو القبول أو التجهيز",
      });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const orderItems = await tx.orderItem.findMany({
        where: { orderId: id },
      });
      const itemMap = new Map(orderItems.map((it) => [it.id, it]));
      const changeLogs: string[] = [];
      const availabilityChanges: Array<{ id: string; isAvailable: boolean }> = [];

      const restoreItemStock = async (menuItemId: string | null, qty: number) => {
        if (!menuItemId || qty <= 0) return;
        const mi = await tx.menuItem.findUnique({
          where: { id: menuItemId },
          select: { id: true, stockQuantity: true, isAvailable: true, unavailableUntil: true },
        });
        if (!mi || mi.stockQuantity === null || mi.stockQuantity === undefined) return;
        const reEnable = mi.stockQuantity === 0 && !mi.isAvailable && !mi.unavailableUntil;
        await tx.menuItem.update({
          where: { id: menuItemId },
          data: {
            stockQuantity: { increment: qty },
            ...(reEnable ? { isAvailable: true } : {}),
          },
        });
        if (reEnable) availabilityChanges.push({ id: menuItemId, isAvailable: true });
      };

      const deductItemStock = async (menuItemId: string, itemName: string, qty: number) => {
        if (qty <= 0) return;
        const mi = await tx.menuItem.findUnique({
          where: { id: menuItemId },
          select: { id: true, stockQuantity: true },
        });
        if (!mi || mi.stockQuantity === null || mi.stockQuantity === undefined) return;
        const dec = await tx.menuItem.updateMany({
          where: { id: menuItemId, stockQuantity: { gte: qty } },
          data: { stockQuantity: { decrement: qty } },
        });
        if (dec.count === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${itemName}`);
        }
        const after = await tx.menuItem.findUnique({
          where: { id: menuItemId },
          select: { stockQuantity: true, isAvailable: true },
        });
        if (after && after.stockQuantity !== null && after.stockQuantity <= 0 && after.isAvailable) {
          await tx.menuItem.update({
            where: { id: menuItemId },
            data: { isAvailable: false },
          });
          availabilityChanges.push({ id: menuItemId, isAvailable: false });
        }
      };

      for (const act of actions) {
        const target = itemMap.get(String(act.orderItemId));
        if (!target) {
          throw new Error("ORDER_ITEM_NOT_FOUND");
        }

        if (act.type === "REMOVE") {
          await tx.orderItem.delete({ where: { id: target.id } });
          itemMap.delete(target.id);
          if (act.markUnavailable && target.menuItemId) {
            await tx.menuItem.updateMany({
              where: { id: target.menuItemId, branchId },
              data: { isAvailable: false },
            });
            availabilityChanges.push({ id: target.menuItemId, isAvailable: false });
          } else {
            await restoreItemStock(target.menuItemId, target.quantity);
          }
          changeLogs.push(`حذف: ${target.itemName}`);
        } else if (act.type === "UPDATE_QTY") {
          const nextQty = Math.floor(Number(act.quantity));
          if (!Number.isFinite(nextQty) || nextQty < 1 || nextQty > 100) {
            throw new Error("INVALID_QUANTITY");
          }
          const delta = nextQty - target.quantity;
          if (delta > 0 && target.menuItemId) {
            await deductItemStock(target.menuItemId, target.itemName, delta);
          } else if (delta < 0) {
            await restoreItemStock(target.menuItemId, Math.abs(delta));
          }
          const nextTotalPrice = Number((target.unitPrice * nextQty).toFixed(2));
          const updatedItem = await tx.orderItem.update({
            where: { id: target.id },
            data: {
              quantity: nextQty,
              totalPrice: nextTotalPrice,
            },
          });
          itemMap.set(target.id, updatedItem);
          if (delta !== 0) {
            changeLogs.push(`تعديل كمية ${target.itemName} (${target.quantity} -> ${nextQty})`);
          }
        } else if (act.type === "REPLACE") {
          const repId = String(act.replacementMenuItemId || "").trim();
          if (!repId) {
            throw new Error("REPLACEMENT_REQUIRED");
          }
          const repMenuItem = await tx.menuItem.findFirst({
            where: { id: repId, branchId },
            include: { sizes: true },
          });
          if (!repMenuItem || !repMenuItem.isAvailable) {
            throw new Error("REPLACEMENT_UNAVAILABLE");
          }

          let repUnitPrice = repMenuItem.basePrice;
          let repSizeName: string | null = act.replacementSizeName ? String(act.replacementSizeName).trim() : null;
          if (repMenuItem.sizes.length > 0) {
            const matchedSize = repSizeName
              ? repMenuItem.sizes.find((s) => s.name === repSizeName)
              : repMenuItem.sizes[0];
            if (!matchedSize) {
              throw new Error("REPLACEMENT_SIZE_INVALID");
            }
            repUnitPrice = matchedSize.price;
            repSizeName = matchedSize.name;
          } else {
            repSizeName = null;
          }

          const repQty = act.quantity !== undefined ? Math.floor(Number(act.quantity)) : target.quantity;
          if (!Number.isFinite(repQty) || repQty < 1 || repQty > 100) {
            throw new Error("INVALID_QUANTITY");
          }

          if (act.markOriginalUnavailable && target.menuItemId) {
            await tx.menuItem.updateMany({
              where: { id: target.menuItemId, branchId },
              data: { isAvailable: false },
            });
            availabilityChanges.push({ id: target.menuItemId, isAvailable: false });
          } else {
            await restoreItemStock(target.menuItemId, target.quantity);
          }

          await deductItemStock(repMenuItem.id, repMenuItem.name, repQty);

          const updatedItem = await tx.orderItem.update({
            where: { id: target.id },
            data: {
              menuItemId: repMenuItem.id,
              itemName: repMenuItem.name,
              sizeName: repSizeName,
              unitPrice: repUnitPrice,
              quantity: repQty,
              totalPrice: Number((repUnitPrice * repQty).toFixed(2)),
              selectedModifiers: null,
            },
          });
          itemMap.set(target.id, updatedItem);
          changeLogs.push(`استبدال ${target.itemName} بـ ${repMenuItem.name}${repSizeName ? ` (${repSizeName})` : ""}`);
        }
      }

      const remainingItems = await tx.orderItem.findMany({
        where: { orderId: id },
      });
      if (remainingItems.length === 0) {
        throw new Error("CANNOT_EMPTY_ORDER");
      }

      const promoRecord = existingOrder.promoCode
        ? await tx.promoCode.findUnique({ where: { code: existingOrder.promoCode } })
        : null;

      const totals = recalculateModifiedOrderTotals({
        items: remainingItems.map((it) => ({ unitPrice: it.unitPrice, quantity: it.quantity })),
        deliveryFee: existingOrder.deliveryFee || 0,
        promo: promoRecord,
        existingDiscount: existingOrder.discount || 0,
        existingWalletDiscount: existingOrder.walletDiscount || 0,
      });

      if (totals.walletRefundAmount > 0) {
        await tx.user.update({
          where: { id: existingOrder.userId },
          data: { walletBalance: { increment: totals.walletRefundAmount } },
        });
      }

      const cleanReason = reason ? String(reason).trim() : "";
      const noteEntry = `[تعديل أصناف الطلب: ${changeLogs.join("، ") || "تحديث الفاتورة"}${cleanReason ? ` | السبب: ${cleanReason}` : ""}${totals.walletRefundAmount > 0 ? ` | استرداد للمحفظة: ${totals.walletRefundAmount} ج.م` : ""}]`;
      const updatedNotes = existingOrder.notes ? `${existingOrder.notes} | ${noteEntry}` : noteEntry;

      const updatedOrder = await tx.order.update({
        where: { id },
        data: {
          subtotal: totals.subtotal,
          discount: totals.discount,
          walletDiscount: totals.walletDiscount,
          total: totals.total,
          notes: updatedNotes,
        },
        include: {
          items: true,
          branch: { select: { id: true, name: true, phone: true, address: true, logoUrl: true } },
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

      return {
        updatedOrder,
        walletRefundAmount: totals.walletRefundAmount,
        availabilityChanges,
      };
    });

    notifyOrderStatusChanged(id, branchId, result.updatedOrder);
    for (const ch of result.availabilityChanges) {
      notifyMenuItemAvailabilityChanged(branchId, {
        type: "ITEM",
        id: ch.id,
        isAvailable: ch.isAvailable,
        unavailableUntil: null,
      });
    }
    if (result.walletRefundAmount > 0) {
      const freshUser = await prisma.user.findUnique({
        where: { id: existingOrder.userId },
        select: { id: true, loyaltyPoints: true, walletBalance: true },
      });
      if (freshUser) {
        notifyUserUpdated(existingOrder.userId, freshUser);
      }
    }

    res.json({
      success: true,
      order: result.updatedOrder,
      walletRefundAmount: result.walletRefundAmount,
    });
  } catch (error: any) {
    if (error?.message === "CANNOT_EMPTY_ORDER") {
      res.status(400).json({ error: "لا يمكن حذف جميع أصناف الطلب؛ يرجى إلغاء الطلب بدلاً من ذلك" });
      return;
    }
    if (error?.message === "ORDER_ITEM_NOT_FOUND") {
      res.status(404).json({ error: "أحد الأصناف المحددة غير موجود في الطلب" });
      return;
    }
    if (error?.message === "INVALID_QUANTITY") {
      res.status(400).json({ error: "الكمية يجب أن تكون بين 1 و 100" });
      return;
    }
    if (error?.message === "REPLACEMENT_REQUIRED" || error?.message === "REPLACEMENT_UNAVAILABLE") {
      res.status(400).json({ error: "الصنف البديل غير متاح أو غير صالح" });
      return;
    }
    if (error?.message === "REPLACEMENT_SIZE_INVALID") {
      res.status(400).json({ error: "حجم الصنف البديل غير صالح" });
      return;
    }
    if (typeof error?.message === "string" && error.message.startsWith("INSUFFICIENT_STOCK:")) {
      const itemName = error.message.slice("INSUFFICIENT_STOCK:".length);
      res.status(400).json({ error: `الكمية المتاحة من "${itemName}" لا تكفي لتنفيذ هذا التعديل` });
      return;
    }
    console.error("Modify branch order items error:", error);
    res.status(500).json({ error: "فشل تعديل أصناف الطلب" });
  }
});

export default router;
