import { Router, Response } from "express";
import crypto from "crypto";
import prisma from "../../prisma.js";
import { AuthRequest } from "../../middleware/auth.js";
import {
  notifyBranchNewOrder,
  notifyOrderStatusChanged,
  notifyMenuItemAvailabilityChanged,
  notifyBranchReviewSubmitted,
  isBranchOnline,
} from "../../sockets/socketManager.js";
import { computeSubscriptionStatus } from "../../services/subscription.helpers.js";
import { restoreOrderStock } from "../../services/orderModify.helpers.js";
import { getLoyaltySettings } from "../../services/settings.service.js";
import { resolvePaymentProofMode } from "../../services/paymentMode.helpers.js";
import { isOrderAcceptedByDriver } from "../../services/driver.service.js";
import {
  recordFlashDealsConsumption,
  restoreFlashDealsForOrder,
  getDealStockInfo,
  findActiveFlashDealForItem,
} from "../../services/flashDeal.service.js";
import {
  sanitizeIncomingPromoCode,
  isPromoBoundToSpecificCustomer,
  doesCustomerMatchBoundPromo,
  isPromoValidForBranch,
  isBranchWithinWorkingHours,
  isFreeDeliveryTimeValid,
  sanitizeZoneNameForMatch,
  isValidDeliveryZoneSelection,
  classifyIncomingOrderItem,
  formatCustomDeliveryZoneName,
} from "./customer.helpers.js";

const router = Router();

// 3. إنشاء طلب جديد (Checkout)
router.post("/orders", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const {
      branchId,
      orderType, // "DELIVERY" أو "PICKUP"
      paymentMethod, // "CASH", "VODAFONE_CASH", "INSTAPAY", "CARD"
      addressText,
      deliveryZoneName,
      isCustomDeliveryZone,
      paymentProofUrl,
      paymentSenderPhone,
      promoCode,
      customerPhone,
      customerName,
      notes,
      items, // قائمة الأصناف المختارة
      isScheduled,
      scheduledFor,
      groupCartDetails,
      useWallet,
    } = req.body;

    if (!branchId || !orderType || !paymentMethod || !items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "بيانات الطلب غير مكتملة" });
      return;
    }

    if (req.user!.role !== "SUPERADMIN" && req.user!.branchId && req.user!.branchId !== branchId) {
      res.status(403).json({
        error: "عذراً، هذا الحساب خاص بمطعم آخر ولا يمكن استخدامه للطلب هنا، يرجى تسجيل الدخول بحساب هذا المطعم",
      });
      return;
    }

    if (orderType === "DELIVERY" && (!addressText || !addressText.trim())) {
      res.status(400).json({ error: "يرجى كتابة عنوان التوصيل بالتفصيل (الشارع / العمارة / الشقة)" });
      return;
    }

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      include: { paymentConfig: true, deliveryZones: true },
    });

    if (!branch || !branch.isActive) {
      res.status(400).json({ error: "المطعم غير متاح لاستقبال الطلبات حالياً" });
      return;
    }

    const subStatus = computeSubscriptionStatus(branch as any);
    if (subStatus.isExpired) {
      res.status(400).json({ error: "غير متاح استقبال طلبات من هذا المتجر في الوقت الحالي" });
      return;
    }

    const currentTime = new Date();
    if (branch.operationalStatus === "CLOSED") {
      res.status(400).json({ error: "عذراً، هذا المطعم مغلق حالياً ولا يستقبل أي طلبات فورية أو حجز مسبق." });
      return;
    }

    if (!isBranchWithinWorkingHours(branch.openingTime, branch.closingTime, currentTime, branch.workingDays)) {
      res.status(400).json({
        error: `عذراً، المطعم مغلق حالياً لانتهاء مواعيد العمل الرسمية (${branch.openingTime || "08:00"} - ${branch.closingTime || "22:00"}). غير متاح عمل طلبات أو حجز مسبق طالما الفرع مغلق.`,
      });
      return;
    }

    if (branch.operationalStatus === "BUSY" && branch.closedUntil && currentTime < new Date(branch.closedUntil)) {
      const remainingMinutes = Math.ceil((new Date(branch.closedUntil).getTime() - currentTime.getTime()) / (60 * 1000));
      res.status(400).json({
        error: `المطعم في فترة استراحة/تجهيز مؤقتة (${remainingMinutes} دقيقة تقريباً). لا يمكن استقبال الطلبات أو الحجز المسبق حالياً حتى عودة الفرع للعمل.`,
      });
      return;
    }

    if (!isBranchOnline(branch.id)) {
      res.status(400).json({
        error: `عذراً، سيستم استقبال الطلبات في مطعم "${branch.name}" غير متصل حالياً (انقطاع في الإنترنت أو إغلاق التطبيق). لا يمكن إرسال الطلب حتى يعود اتصال المطعم حفاظاً على وجبتك ووقتك.`,
      });
      return;
    }

    let resolvedDeliveryZoneName: string | null = deliveryZoneName ? String(deliveryZoneName).trim() : null;
    let isUsingCustomZone = false;

    if (orderType === "DELIVERY") {
      if (
        branch.deliveryZones.length > 0 &&
        (branch.deliveryZoneMode === "MANUAL_ZONES" || branch.deliveryType === "ZONES")
      ) {
        if (Boolean(isCustomDeliveryZone)) {
          const formattedCustomZone = formatCustomDeliveryZoneName(deliveryZoneName);
          if (!formattedCustomZone) {
            res.status(400).json({ error: "يرجى كتابة اسم المنطقة بشكل واضح (حرفان على الأقل)" });
            return;
          }
          resolvedDeliveryZoneName = formattedCustomZone;
          isUsingCustomZone = true;
        } else {
          const zoneCheck = isValidDeliveryZoneSelection(deliveryZoneName, branch.deliveryZones);
          if (!zoneCheck.valid) {
            res.status(400).json({ error: "يرجى اختيار منطقة التوصيل من القائمة المتاحة أولاً" });
            return;
          }
        }
      }

      if (branch.deliveryZoneMode !== "MANUAL_ZONES") {
        let clientLat: number | null =
          typeof req.body.latitude === "number" && !isNaN(req.body.latitude) ? req.body.latitude : null;
        let clientLng: number | null =
          typeof req.body.longitude === "number" && !isNaN(req.body.longitude) ? req.body.longitude : null;
        if (clientLat === null || clientLng === null) {
          const match = addressText?.match(/\[GPS:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/i);
          if (match) {
            const lat = parseFloat(match[1]);
            const lng = parseFloat(match[2]);
            if (!isNaN(lat) && !isNaN(lng)) {
              clientLat = lat;
              clientLng = lng;
            }
          }
        }

        if (clientLat !== null && clientLng !== null) {
          let bLat = typeof branch.latitude === "number" && !isNaN(branch.latitude) ? branch.latitude : null;
          let bLng = typeof branch.longitude === "number" && !isNaN(branch.longitude) ? branch.longitude : null;
          if ((bLat === null || bLng === null) && branch.address) {
            const bMatch = branch.address.match(/\[GPS:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/i);
            if (bMatch) {
              bLat = parseFloat(bMatch[1]);
              bLng = parseFloat(bMatch[2]);
            }
          }
          if (bLat === null || bLng === null) {
            bLat = 30.0275;
            bLng = 31.2095;
          }

          const radiusKm =
            typeof branch.deliveryRadiusKm === "number" && branch.deliveryRadiusKm > 0
              ? branch.deliveryRadiusKm
              : 10.0;
          const R = 6371;
          const dLat = ((clientLat - bLat) * Math.PI) / 180;
          const dLon = ((clientLng - bLng) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((bLat * Math.PI) / 180) *
              Math.cos((clientLat * Math.PI) / 180) *
              Math.sin(dLon / 2) *
              Math.sin(dLon / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          const distKm = R * c;

          if (distKm > radiusKm) {
            res.status(400).json({
              error: `عذراً، موقع التوصيل يقع خارج نطاق التوصيل المحدد لهذا المطعم (${distKm.toFixed(1)} كم • أقصى نطاق مسموح: ${radiusKm} كم). لا يمكن إتمام الطلب.`,
            });
            return;
          }
        }
      }
    }

    if (isScheduled) {
      if (!scheduledFor) {
        res.status(400).json({ error: "يرجى تحديد موعد الاستلام أو التوصيل للطلب المجدول" });
        return;
      }
      const scheduledDate = new Date(scheduledFor);
      if (isNaN(scheduledDate.getTime()) || scheduledDate.getTime() < currentTime.getTime() + 10 * 60 * 1000) {
        res.status(400).json({ error: "موعد الحجز المسبق غير صالح أو في وقت سابق، يرجى اختيار موعد مستقبلي قادم" });
        return;
      }
      if (!isBranchWithinWorkingHours(branch.openingTime, branch.closingTime, scheduledDate, branch.workingDays)) {
        res.status(400).json({
          error: `موعد الحجز المسبق المختار (${scheduledDate.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}) يقع خارج ساعات عمل المطعم (${branch.openingTime || "08:00"} - ${branch.closingTime || "22:00"}). يرجى اختيار موعد ضمن فترة العمل.`,
        });
        return;
      }
    }

    if (orderType === "DELIVERY" && !branch.allowDelivery) {
      res.status(400).json({ error: "هذا الفرع لا يوفر خدمة التوصيل حالياً، يمكنك اختيار الاستلام من الفرع" });
      return;
    }

    if (orderType === "PICKUP" && !branch.allowPickup) {
      res.status(400).json({ error: "هذا الفرع لا يوفر خيار الاستلام المباشر" });
      return;
    }

    const paymentConfig = branch.paymentConfig;
    if (paymentConfig) {
      if (paymentMethod === "VODAFONE_CASH" && !paymentConfig.vodafoneCashEnabled) {
        res.status(400).json({ error: "الدفع بمحفظة فودافون كاش غير متاح لهذا الفرع" });
        return;
      }
      if (paymentMethod === "INSTAPAY" && !paymentConfig.instapayEnabled) {
        res.status(400).json({ error: "الدفع عبر إنستاباي غير متاح لهذا الفرع" });
        return;
      }
      if (paymentMethod === "CARD" && !paymentConfig.cardEnabled) {
        res.status(400).json({ error: "الدفع بالبطاقة الإلكترونية غير متاح لهذا الفرع" });
        return;
      }
    }

    let subtotal = 0;
    const orderItemsData: any[] = [];
    let hasDealItem = false;

    for (const itemInput of items) {
      const itemKind = classifyIncomingOrderItem(itemInput);
      if (itemKind === "SKIP_CUSTOM_ADDON") {
        continue;
      }
      if (itemKind === "INVALID") {
        res.status(400).json({
          error: "يوجد صنف غير صالح أو إضافة خاصة مؤقتة في السلة لا يمكن إعادة طلبها مباشرة، يرجى إزالتها من السلة والمحاولة مرة أخرى",
        });
        return;
      }

      const dbItem = await prisma.menuItem.findUnique({
        where: { id: itemInput.menuItemId },
        include: { sizes: true, category: true },
      });

      if (!dbItem || dbItem.branchId !== branchId) {
        res.status(400).json({ error: `الصنف المطلوب غير موجود في هذا المطعم` });
        return;
      }

      if (dbItem.category && !dbItem.category.isAvailable) {
        if (dbItem.category.unavailableUntil && currentTime >= new Date(dbItem.category.unavailableUntil)) {
          await prisma.menuCategory.update({
            where: { id: dbItem.category.id },
            data: { isAvailable: true, unavailableUntil: null },
          });
        } else {
          res.status(400).json({ error: `عذراً، قسم "${dbItem.category.name}" موقوف حالياً ولا يستقبل طلبات جديدة` });
          return;
        }
      }

      if (!dbItem.isAvailable) {
        if (dbItem.unavailableUntil && currentTime >= new Date(dbItem.unavailableUntil)) {
          await prisma.menuItem.update({
            where: { id: dbItem.id },
            data: { isAvailable: true, unavailableUntil: null },
          });
        } else {
          res.status(400).json({ error: `عذراً، الصنف "${dbItem.name}" نفد للتو وغير متاح حالياً` });
          return;
        }
      }

      const activeItemDeal = await findActiveFlashDealForItem(dbItem.id, currentTime, prisma, branchId);

      let effectiveItemBasePrice = dbItem.basePrice;
      let dealDiscountDiff = 0;

      if (activeItemDeal && activeItemDeal.discountPrice != null && activeItemDeal.discountPrice > 0) {
        const stockInfo = getDealStockInfo(activeItemDeal);
        const reqQty = Math.max(1, Number(itemInput.quantity) || 1);

        if (!stockInfo.isUnlimited && stockInfo.remainingQuantity < reqQty) {
          res.status(400).json({
            error:
              stockInfo.remainingQuantity <= 0
                ? `عذراً، نفدت كمية عرض الفلاش للصنف "${dbItem.name}" بالكامل ⌛`
                : `الكمية المطلوبة من الصنف "${dbItem.name}" (${reqQty}) تتجاوز المتبقي من عرض الفلاش (المتاح حالياً: ${stockInfo.remainingQuantity} فقط)`,
          });
          return;
        }

        if (activeItemDeal.maxPerUser && activeItemDeal.maxPerUser > 0) {
          if (reqQty > activeItemDeal.maxPerUser) {
            res.status(400).json({
              error: `الحد الأقصى المسموح به لكل عميل من عرض "${activeItemDeal.title}" هو ${activeItemDeal.maxPerUser} فقط (طلبت: ${reqQty})`,
            });
            return;
          }

          if (userId) {
            const userHistory = await prisma.orderItem.aggregate({
              _sum: { quantity: true },
              where: {
                order: {
                  userId: userId,
                  status: { notIn: ["REJECTED", "CANCELLED"] },
                  createdAt: { gte: activeItemDeal.startsAt || new Date(Date.now() - 24 * 3600 * 1000) },
                },
                menuItemId: dbItem.id,
              },
            });
            const alreadyOrdered = userHistory._sum.quantity || 0;
            if (alreadyOrdered + reqQty > activeItemDeal.maxPerUser) {
              const remainingAllowed = Math.max(0, activeItemDeal.maxPerUser - alreadyOrdered);
              res.status(400).json({
                error: `لقد استنفدت الحد الأقصى المسموح به لحسابك من عرض "${activeItemDeal.title}" (${activeItemDeal.maxPerUser} لكل طالب). المتبقي لحسابك: ${remainingAllowed}`,
              });
              return;
            }
          }
        }

        const orig = activeItemDeal.originalPrice || dbItem.basePrice;
        effectiveItemBasePrice = activeItemDeal.discountPrice;
        dealDiscountDiff = Math.max(0, orig - activeItemDeal.discountPrice);
      }

      const isCurrentItemDeal = Boolean(
        dbItem.isDeal ||
          (dbItem.category && (dbItem.category.isDealsCategory || /عروض|عرض/i.test(dbItem.category.name))) ||
          activeItemDeal
      );
      if (isCurrentItemDeal) {
        hasDealItem = true;
      }

      let unitPrice = effectiveItemBasePrice;
      let resolvedSizeName: string | null = itemInput.sizeName || null;
      if (dbItem.sizes && dbItem.sizes.length > 0) {
        if (itemInput.sizeName) {
          const matchedSize = dbItem.sizes.find((s) => s.name === itemInput.sizeName);
          if (!matchedSize) {
            res.status(400).json({ error: `الحجم المختار للصنف "${dbItem.name}" غير صالح` });
            return;
          }
          unitPrice = Math.max(1, matchedSize.price - dealDiscountDiff);
        } else {
          unitPrice = Math.max(1, dbItem.sizes[0].price - dealDiscountDiff);
          resolvedSizeName = dbItem.sizes[0].name;
        }
      }

      let modifiersExtra = 0;
      let comboExtra = 0;
      const verifiedModifiers: any[] = [];
      if (itemInput.selectedModifiers && Array.isArray(itemInput.selectedModifiers)) {
        for (const mod of itemInput.selectedModifiers) {
          let realModPrice = 0;
          let isComboMod = false;
          let optionName = String(mod.optionName || mod.name || "").trim();
          if (mod.groupId === "combo" && dbItem.comboItems) {
            try {
              const combos = typeof dbItem.comboItems === "string" ? JSON.parse(dbItem.comboItems) : dbItem.comboItems;
              if (Array.isArray(combos)) {
                const foundCombo = combos.find(
                  (c: any) =>
                    c.id === mod.optionId || c.title === mod.optionName || mod.optionName?.startsWith(c.title)
                );
                if (foundCombo) {
                  const qty = Math.max(1, Number(mod.quantity) || 1);
                  realModPrice = Math.max(0, Number(foundCombo.price) || 0) * qty;
                  optionName = foundCombo.title + (qty > 1 ? ` (×${qty})` : "");
                  isComboMod = true;
                }
              }
            } catch (_e) {}
          } else if (typeof mod?.optionId === "string" && mod.optionId.trim()) {
            const dbOption = await prisma.modifierOption.findUnique({
              where: { id: mod.optionId.trim() },
              include: { group: { select: { branchId: true } } },
            });
            if (dbOption && dbOption.isAvailable && dbOption.group.branchId === branchId) {
              realModPrice = Math.max(0, dbOption.price);
              optionName = dbOption.name;
            } else {
              continue;
            }
          } else if (optionName) {
            const dbOption = await prisma.modifierOption.findFirst({
              where: {
                name: optionName,
                group: { branchId },
                isAvailable: true,
              },
            });
            if (dbOption) {
              realModPrice = Math.max(0, dbOption.price);
            }
          }
          if (isComboMod) {
            comboExtra += realModPrice;
          } else {
            modifiersExtra += realModPrice;
          }
          verifiedModifiers.push({
            optionId: mod.optionId,
            optionName: optionName || "إضافة",
            price: realModPrice,
          });
        }
      }

      const totalItemUnit = unitPrice + modifiersExtra;
      const quantity = Math.max(1, Math.min(100, parseInt(itemInput.quantity) || 1));
      const itemTotalPrice = totalItemUnit * quantity + comboExtra;

      subtotal += itemTotalPrice;

      orderItemsData.push({
        menuItemId: dbItem.id,
        itemName: dbItem.name,
        sizeName: resolvedSizeName,
        unitPrice: totalItemUnit,
        quantity,
        totalPrice: itemTotalPrice,
        notes: itemInput.notes ? String(itemInput.notes).trim() : null,
        selectedModifiers: verifiedModifiers.length > 0 ? JSON.stringify(verifiedModifiers) : null,
      });
    }

    if (orderItemsData.length === 0) {
      res.status(400).json({ error: "يرجى إضافة صنف واحد متاح على الأقل لإتمام الطلب" });
      return;
    }

    // التحقق من توفر الكمية المتاحة للأصناف المقيدة بمخزون (وضع السوبر ماركت)
    const requestedStockByItem = new Map<string, { qty: number; name: string; stockQuantity: number }>();
    for (const itemData of orderItemsData) {
      const dbItem = await prisma.menuItem.findUnique({
        where: { id: itemData.menuItemId },
        select: { id: true, name: true, stockQuantity: true },
      });
      if (dbItem && dbItem.stockQuantity !== null && dbItem.stockQuantity !== undefined) {
        const prev = requestedStockByItem.get(dbItem.id);
        const nextQty = (prev ? prev.qty : 0) + itemData.quantity;
        requestedStockByItem.set(dbItem.id, {
          qty: nextQty,
          name: dbItem.name,
          stockQuantity: dbItem.stockQuantity,
        });
      }
    }
    for (const entry of requestedStockByItem.values()) {
      if (entry.qty > entry.stockQuantity) {
        res.status(400).json({
          error:
            entry.stockQuantity <= 0
              ? `عذراً، نفدت الكمية المتاحة من "${entry.name}"`
              : `الكمية المطلوبة من "${entry.name}" (${entry.qty}) أكبر من المتاح حالياً (${entry.stockQuantity} فقط)`,
        });
        return;
      }
    }

    let calculatedDeliveryFee = 0;
    if (orderType === "DELIVERY") {
      if (isUsingCustomZone) {
        calculatedDeliveryFee = 0;
      } else if (branch.deliveryType === "ZONES" && branch.deliveryZones.length > 0) {
        const cleanZoneInput = sanitizeZoneNameForMatch(resolvedDeliveryZoneName);
        const matchedZone = cleanZoneInput
          ? branch.deliveryZones.find(
              (z) =>
                z.name.trim() === String(resolvedDeliveryZoneName || "").trim() ||
                sanitizeZoneNameForMatch(z.name) === cleanZoneInput
            )
          : null;
        if (matchedZone) {
          calculatedDeliveryFee = matchedZone.fee;
        } else {
          calculatedDeliveryFee = Math.max(branch.deliveryFee, branch.deliveryZones[0].fee);
        }
      } else {
        calculatedDeliveryFee = Math.max(0, branch.deliveryFee);
      }

      if (!isUsingCustomZone && branch.freeDeliveryEnabled) {
        const checkDate = isScheduled && scheduledFor ? new Date(scheduledFor) : currentTime;
        const isTimeValid = isFreeDeliveryTimeValid(
          branch.freeDeliveryDays,
          branch.freeDeliveryStartTime,
          branch.freeDeliveryEndTime,
          checkDate
        );
        const minAmount = typeof branch.freeDeliveryMinAmount === "number" ? branch.freeDeliveryMinAmount : 0;
        const meetsMinAmount = subtotal >= minAmount;
        const dealsAllowed = branch.freeDeliveryIncludesDeals || !hasDealItem;

        if (isTimeValid && meetsMinAmount && dealsAllowed) {
          calculatedDeliveryFee = 0;
        }
      }
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!currentUser || currentUser.isBlocked) {
      res.status(403).json({
        error: "عذراً، تم إيقاف هذا الحساب من إرسال طلبات جديدة. يرجى التواصل مع الإدارة.",
      });
      return;
    }

    let discount = 0;
    let verifiedPromoCode: string | null = null;
    let verifiedPromoId: string | null = null;

    const cleanOrderPromoCode = sanitizeIncomingPromoCode(promoCode);
    if (cleanOrderPromoCode) {
      const promo = await prisma.promoCode.findUnique({
        where: { code: cleanOrderPromoCode },
      });

      if (promo && isPromoBoundToSpecificCustomer(promo) && !doesCustomerMatchBoundPromo(promo, currentUser)) {
        res.status(403).json({
          error: "عذراً، كود الخصم هذا مخصص لعميل محدد ولا يمكن استخدامه من هذا الحساب",
        });
        return;
      }

      const isUnderLimit =
        promo?.maxUses === null || promo?.maxUses === undefined || (promo?.usedCount ?? 0) < promo.maxUses;
      let allowedForUser = true;
      if (promo?.oncePerUser) {
        const previousUses = await prisma.order.count({
          where: {
            userId,
            promoCode: { equals: promo.code, mode: "insensitive" },
            status: { notIn: ["REJECTED", "CANCELLED"] },
          },
        });
        if (previousUses > 0) allowedForUser = false;
      }

      const allowedForBranch = promo ? isPromoValidForBranch(promo, branchId) : false;

      if (
        promo &&
        promo.isActive &&
        (!promo.expiresAt || new Date() <= promo.expiresAt) &&
        subtotal >= promo.minOrder &&
        isUnderLimit &&
        allowedForUser &&
        allowedForBranch
      ) {
        verifiedPromoCode = promo.code;
        verifiedPromoId = promo.id;
        if (promo.discountType === "FREE_DELIVERY") {
          discount = calculatedDeliveryFee;
        } else if (promo.discountType === "PERCENT" || promo.discountType === "PERCENTAGE") {
          discount = Math.round((subtotal * promo.value) / 100);
        } else {
          discount = Math.min(subtotal, promo.value);
        }
      }
    }

    const preWalletTotal = Math.max(0, subtotal + calculatedDeliveryFee - discount);

    const branchCustomerBlock = await prisma.branchBlockedCustomer.findUnique({
      where: {
        branchId_userId: { branchId, userId },
      },
    });

    if (branchCustomerBlock && branchCustomerBlock.isBlocked) {
      res.status(403).json({
        error: "عذراً، تم إيقاف استقبال طلبات هذا الحساب لدى هذا المطعم تحديداً. يمكنك الطلب من مطاعم أخرى أو التواصل مع إدارة المطعم.",
      });
      return;
    }

    const finalPhone = customerPhone ? String(customerPhone).trim().replace(/\s+/g, "") : req.user!.phone;
    if (!/^01[0125][0-9]{8}$/.test(finalPhone) && currentUser.role !== "SUPERADMIN") {
      res.status(400).json({
        error: "يرجى إدخال رقم هاتف مصري صحيح مكون من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015",
      });
      return;
    }

    let walletDiscount = 0;
    if (useWallet && currentUser && currentUser.walletBalance > 0 && preWalletTotal > 0) {
      walletDiscount = Math.min(preWalletTotal, currentUser.walletBalance);
    }

    const total = Math.max(0, preWalletTotal - walletDiscount);

    let validatedPaymentSender = paymentSenderPhone ? String(paymentSenderPhone).trim() : null;
    const paymentProofMode = resolvePaymentProofMode(branch.paymentConfig as any);
    const requirePaymentProof = paymentProofMode === "BEFORE_ORDER";

    if (paymentProofUrl) {
      const cleanProof = String(paymentProofUrl).trim();
      const isValidUploadPath = /^\/uploads\/[a-zA-Z0-9._-]+\.(webp|png|jpe?g|gif)$/i.test(cleanProof);
      if (!isValidUploadPath) {
        res.status(400).json({ error: "رابط إيصال الدفع غير صالح أو غير معتمد" });
        return;
      }
    }

    if (total > 0) {
      if (paymentMethod === "VODAFONE_CASH") {
        let cleanSender = String(paymentSenderPhone || "")
          .trim()
          .replace(/\s+/g, "");
        if (cleanSender.startsWith("+20")) cleanSender = cleanSender.slice(3);
        else if (cleanSender.startsWith("0020")) cleanSender = cleanSender.slice(4);
        else if (cleanSender.startsWith("20") && cleanSender.length > 11) cleanSender = cleanSender.slice(2);

        if (requirePaymentProof) {
          if (!cleanSender) {
            res.status(400).json({ error: "يرجى إدخال رقم محفظة فودافون كاش التي قمت بالتحويل منها" });
            return;
          }
          if (!/^01[0125][0-9]{8}$/.test(cleanSender)) {
            res.status(400).json({
              error: "يرجى إدخال رقم محفظة مصري صحيح مكون من 11 رقماً ويبدأ بـ (010, 011, 012, 015)",
            });
            return;
          }
          if (!paymentProofUrl || !String(paymentProofUrl).trim()) {
            res.status(400).json({
              error: "يرجى رفع صورة إيصال أو لقطة شاشة التحويل (Screenshot) لتأكيد دفع المحفظة",
            });
            return;
          }
          validatedPaymentSender = cleanSender;
        } else {
          if (cleanSender && !/^01[0125][0-9]{8}$/.test(cleanSender)) {
            res.status(400).json({
              error: "يرجى إدخال رقم محفظة مصري صحيح مكون من 11 رقماً ويبدأ بـ (010, 011, 012, 015)",
            });
            return;
          }
          validatedPaymentSender = cleanSender || null;
        }
      } else if (paymentMethod === "INSTAPAY") {
        const cleanSender = String(paymentSenderPhone || "").trim();
        if (requirePaymentProof) {
          if (!cleanSender) {
            res.status(400).json({
              error: "يرجى كتابة اسم الحساب أو رقم الهاتف المحول منه عبر إنستاباي",
            });
            return;
          }
          if (!paymentProofUrl || !String(paymentProofUrl).trim()) {
            res.status(400).json({
              error: "يرجى رفع صورة إيصال أو لقطة شاشة التحويل (Screenshot) لتأكيد دفع إنستاباي",
            });
            return;
          }
          validatedPaymentSender = cleanSender;
        } else {
          validatedPaymentSender = cleanSender || null;
        }
      }
    }

    const targetBranch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { cashbackEnabled: true, cashbackPercentage: true },
    });

    const loyaltySettings = await getLoyaltySettings();
    let pointsEarned = 0;
    if (loyaltySettings.enabled) {
      if (targetBranch && targetBranch.cashbackEnabled && targetBranch.cashbackPercentage > 0) {
        pointsEarned = Math.max(0, Math.floor(subtotal * (targetBranch.cashbackPercentage / 100)));
      } else if (!targetBranch || (targetBranch.cashbackEnabled === undefined && targetBranch.cashbackEnabled === null)) {
        pointsEarned = Math.max(0, Math.floor(subtotal * loyaltySettings.pointsPerPound));
      }
    }

    const pickupPin = crypto.randomInt(1000, 10000).toString();

    const { order, updatedUser, depletedItemIds } = await prisma.$transaction(async (tx) => {
      const duplicateOrder = await tx.order.findFirst({
        where: {
          userId,
          branchId,
          subtotal,
          status: "PENDING",
          createdAt: { gte: new Date(Date.now() - 5000) },
        },
        select: { id: true },
      });
      if (duplicateOrder) {
        throw new Error("DUPLICATE_ORDER_SUBMISSION");
      }

      const localDepletedIds: string[] = [];
      for (const [stockItemId, stockEntry] of requestedStockByItem.entries()) {
        const dec = await tx.menuItem.updateMany({
          where: { id: stockItemId, stockQuantity: { gte: stockEntry.qty } },
          data: { stockQuantity: { decrement: stockEntry.qty } },
        });
        if (dec.count === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${stockEntry.name}`);
        }
        const afterStock = await tx.menuItem.findUnique({
          where: { id: stockItemId },
          select: { id: true, stockQuantity: true, isAvailable: true },
        });
        if (afterStock && afterStock.stockQuantity !== null && afterStock.stockQuantity <= 0 && afterStock.isAvailable) {
          await tx.menuItem.update({
            where: { id: stockItemId },
            data: { isAvailable: false },
          });
          localDepletedIds.push(stockItemId);
        }
      }

      if (verifiedPromoId && verifiedPromoCode) {
        const freshPromo = await tx.promoCode.findUnique({
          where: { id: verifiedPromoId },
        });
        if (!freshPromo || !freshPromo.isActive) {
          throw new Error("PROMO_INVALID");
        }
        if (isPromoBoundToSpecificCustomer(freshPromo) && !doesCustomerMatchBoundPromo(freshPromo, currentUser)) {
          throw new Error("PROMO_NOT_ASSIGNED_TO_USER");
        }
        if (freshPromo.maxUses !== null && freshPromo.maxUses !== undefined && freshPromo.usedCount >= freshPromo.maxUses) {
          throw new Error("PROMO_EXHAUSTED");
        }
        if (freshPromo.oncePerUser) {
          const usedByUser = await tx.order.count({
            where: {
              userId,
              promoCode: { equals: verifiedPromoCode, mode: "insensitive" },
              status: { notIn: ["REJECTED", "CANCELLED"] },
            },
          });
          if (usedByUser > 0) {
            throw new Error("PROMO_ALREADY_USED_BY_USER");
          }
        }
        if (freshPromo.maxUses !== null && freshPromo.maxUses !== undefined) {
          const promoUpdated = await tx.promoCode.updateMany({
            where: { id: verifiedPromoId, usedCount: { lt: freshPromo.maxUses } },
            data: { usedCount: { increment: 1 } },
          });
          if (promoUpdated.count === 0) {
            throw new Error("PROMO_EXHAUSTED");
          }
        } else {
          await tx.promoCode.update({
            where: { id: verifiedPromoId },
            data: { usedCount: { increment: 1 } },
          });
        }
      }

      try {
        await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(424242);`);
      } catch {}

      const lastOrder = await tx.order.findFirst({
        orderBy: { orderNumber: "desc" },
        select: { orderNumber: true },
      });
      const orderNumber = lastOrder && lastOrder.orderNumber >= 1000 ? lastOrder.orderNumber + 1 : 1001;

      let userAfterWallet = null;
      if (walletDiscount > 0) {
        const walletClaim = await tx.user.updateMany({
          where: { id: userId, walletBalance: { gte: walletDiscount } },
          data: { walletBalance: { decrement: walletDiscount } },
        });
        if (walletClaim.count === 0) {
          throw new Error("INSUFFICIENT_WALLET_BALANCE");
        }
      }

      userAfterWallet = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          loyaltyPoints: true,
          walletBalance: true,
        },
      });

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          branchId,
          userId,
          orderType,
          paymentMethod,
          addressText: orderType === "DELIVERY" ? addressText?.trim() : "استلام من الفرع",
          deliveryZoneName: orderType === "DELIVERY" ? resolvedDeliveryZoneName : null,
          paymentProofUrl: paymentProofUrl ? String(paymentProofUrl).trim() : null,
          paymentSenderPhone: validatedPaymentSender,
          promoCode: verifiedPromoCode,
          discount,
          walletDiscount,
          pointsEarned,
          pointsAwarded: false,
          customerPhone: finalPhone,
          customerName: customerName ? customerName.trim() : "طالب",
          notes: notes ? notes.trim() : null,
          status: "PENDING",
          subtotal,
          deliveryFee: calculatedDeliveryFee,
          total,
          isScheduled: !!isScheduled,
          scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
          pickupPin,
          groupCartDetails: groupCartDetails
            ? typeof groupCartDetails === "object"
              ? JSON.stringify(groupCartDetails)
              : String(groupCartDetails)
            : null,
          items: {
            create: orderItemsData,
          },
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
          branch: {
            select: {
              id: true,
              name: true,
              phone: true,
              address: true,
              logoUrl: true,
              paymentConfig: true,
              spinWheelEnabled: true,
              spinWheelCouponDays: true,
              spinWheelPrizes: true,
              cashbackEnabled: true,
              cashbackPercentage: true,
            },
          },
          driver: {
            select: { id: true, name: true, phone: true },
          },
        },
      });

      await recordFlashDealsConsumption(orderItemsData, verifiedPromoCode, branchId, tx);

      return { order: createdOrder, updatedUser: userAfterWallet, depletedItemIds: localDepletedIds };
    });

    notifyBranchNewOrder(branchId, order);
    for (const depletedItemId of depletedItemIds) {
      notifyMenuItemAvailabilityChanged(branchId, {
        type: "ITEM",
        id: depletedItemId,
        isAvailable: false,
        unavailableUntil: null,
      });
    }

    const sanitizedCustomerOrder = {
      ...order,
      user: order.user
        ? {
            id: order.user.id,
            name: order.user.name,
            phone: order.user.phone,
            _count: order.user._count,
          }
        : undefined,
    };

    res.status(201).json({
      success: true,
      order: sanitizedCustomerOrder,
      user: updatedUser,
    });
  } catch (error: any) {
    if (error?.message === "DUPLICATE_ORDER_SUBMISSION") {
      res.status(409).json({ error: "تم استلام طلبك بالفعل، يرجى الانتظار لحظات" });
      return;
    }
    if (error?.message === "FLASH_DEAL_EXHAUSTED") {
      res.status(400).json({ error: "عذراً، نفدت كمية عرض الفلاش المتاحة أثناء معالجة طلبك ⌛" });
      return;
    }
    if (typeof error?.message === "string" && error.message.startsWith("INSUFFICIENT_STOCK:")) {
      const itemName = error.message.slice("INSUFFICIENT_STOCK:".length);
      res.status(400).json({ error: `عذراً، نفدت أو لا تكفي الكمية المتاحة من "${itemName}"` });
      return;
    }
    if (error?.message === "INSUFFICIENT_WALLET_BALANCE") {
      res.status(400).json({ error: "رصيد المحفظة الحالي غير كافٍ لإتمام عملية الخصم" });
      return;
    }
    if (error?.message === "PROMO_EXHAUSTED" || error?.message === "PROMO_INVALID") {
      res.status(400).json({ error: "عذراً، كود الخصم غير متاح أو وصل للحد الأقصى للاستخدام" });
      return;
    }
    if (error?.message === "PROMO_ALREADY_USED_BY_USER") {
      res.status(400).json({ error: "لقد قمت باستخدام كود الخصم هذا مسبقاً" });
      return;
    }
    if (error?.message === "PROMO_NOT_ASSIGNED_TO_USER") {
      res.status(403).json({ error: "عذراً، كود الخصم هذا مخصص لعميل محدد ولا يمكن استخدامه من هذا الحساب" });
      return;
    }
    console.error("Create order error:", error);
    res.status(500).json({ error: "فشل تسجيل الطلب" });
  }
});

// 4. تتبع حالة الطلب بالرقم التعريفي (محمي لملكية صاحب الطلب فقط)
router.get("/orders/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        branch: {
          select: {
            id: true,
            name: true,
            phone: true,
            address: true,
            logoUrl: true,
            paymentConfig: true,
            spinWheelEnabled: true,
            spinWheelCouponDays: true,
            spinWheelPrizes: true,
            cashbackEnabled: true,
            cashbackPercentage: true,
          },
        },
        driver: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    if (!order || (order.userId !== req.user!.userId && req.user!.role !== "SUPERADMIN")) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    const isDriverAccepted =
      Boolean(order.driverPickedUpAt) || (order.driverId ? await isOrderAcceptedByDriver(order.id) : false);

    res.json({
      ...order,
      isDriverAccepted,
    });
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع بيانات الطلب" });
  }
});

// 4.5 رفع وتحديث إيصال الدفع الإلكتروني بعد إنشاء الطلب (لوضع AFTER_ORDER)
router.put("/orders/:id/payment-proof", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    const { paymentProofUrl, paymentSenderPhone } = req.body;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { branch: { select: { id: true, name: true } } },
    });

    if (!order || order.userId !== userId) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    if (order.status === "REJECTED" || order.status === "CANCELLED") {
      res.status(400).json({ error: "لا يمكن رفع إيصال دفع لطلب ملغي" });
      return;
    }

    if (order.paymentMethod !== "VODAFONE_CASH" && order.paymentMethod !== "INSTAPAY") {
      res.status(400).json({ error: "طريقة الدفع لهذا الطلب لا تتطلب رفع إيصال تحويل إلكتروني" });
      return;
    }

    const cleanProof = String(paymentProofUrl || "").trim();
    const isValidUploadPath = /^\/uploads\/[a-zA-Z0-9._-]+\.(webp|png|jpe?g|gif)$/i.test(cleanProof);
    if (!cleanProof || !isValidUploadPath) {
      res.status(400).json({ error: "يرجى رفع صورة إيصال التحويل بشكل صحيح" });
      return;
    }

    let cleanSender = String(paymentSenderPhone || "").trim();
    if (order.paymentMethod === "VODAFONE_CASH") {
      cleanSender = cleanSender.replace(/\s+/g, "");
      if (cleanSender.startsWith("+20")) cleanSender = cleanSender.slice(3);
      else if (cleanSender.startsWith("0020")) cleanSender = cleanSender.slice(4);
      else if (cleanSender.startsWith("20") && cleanSender.length > 11) cleanSender = cleanSender.slice(2);
      if (!/^01[0125][0-9]{8}$/.test(cleanSender)) {
        res.status(400).json({
          error: "يرجى إدخال رقم محفظة مصري صحيح مكون من 11 رقماً ويبدأ بـ (010, 011, 012, 015)",
        });
        return;
      }
    } else if (!cleanSender) {
      res.status(400).json({ error: "يرجى كتابة اسم الحساب أو الرقم المحول منه عبر إنستاباي" });
      return;
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        paymentProofUrl: cleanProof,
        paymentSenderPhone: cleanSender,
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
            paymentConfig: true,
            spinWheelEnabled: true,
            spinWheelCouponDays: true,
            spinWheelPrizes: true,
            cashbackEnabled: true,
            cashbackPercentage: true,
          },
        },
        driver: { select: { id: true, name: true, phone: true } },
      },
    });

    notifyOrderStatusChanged(
      id,
      order.branchId,
      updatedOrder,
      updatedOrder.driverId || undefined
    );

    res.json({ success: true, order: updatedOrder });
  } catch (error) {
    console.error("Submit order payment proof error:", error);
    res.status(500).json({ error: "فشل حفظ إيصال التحويل، يرجى المحاولة مرة أخرى" });
  }
});

// 5. سجل طلبات العميل (معزول لكل فرع)
router.get("/my-orders", async (req: AuthRequest, res: Response) => {
  try {
    const requestedBranchId = typeof req.query.branchId === "string" ? req.query.branchId.trim() : "";
    const effectiveBranchId = req.user!.branchId || requestedBranchId || undefined;

    const orders = await prisma.order.findMany({
      where: {
        userId: req.user!.userId,
        ...(effectiveBranchId && req.user!.role !== "SUPERADMIN" ? { branchId: effectiveBranchId } : {}),
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            phone: true,
            address: true,
            logoUrl: true,
            paymentConfig: true,
            spinWheelEnabled: true,
            spinWheelCouponDays: true,
            spinWheelPrizes: true,
            cashbackEnabled: true,
            cashbackPercentage: true,
          },
        },
        driver: {
          select: { id: true, name: true, phone: true },
        },
        items: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const enriched = await Promise.all(
      orders.map(async (o) => ({
        ...o,
        isDriverAccepted: Boolean(o.driverPickedUpAt) || (o.driverId ? await isOrderAcceptedByDriver(o.id) : false),
      }))
    );

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع سجل الطلبات" });
  }
});

const SAFE_ORDER_BRANCH_SELECT = {
  id: true,
  name: true,
  phone: true,
  address: true,
  logoUrl: true,
  paymentConfig: true,
  spinWheelEnabled: true,
  spinWheelCouponDays: true,
  spinWheelPrizes: true,
  cashbackEnabled: true,
  cashbackPercentage: true,
} as const;

// 6. إلغاء الطلب من جهة الطالب (فقط إذا كان ما زال جديداً PENDING)
router.put("/orders/:id/cancel", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { branch: { select: SAFE_ORDER_BRANCH_SELECT } },
    });

    if (!order || order.userId !== userId) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    if (order.status !== "PENDING") {
      res.status(400).json({ error: "عذراً، لا يمكن إلغاء الطلب بعد أن بدأ المطعم في تحضيره" });
      return;
    }

    const { updated, updatedUser, restoredStockItemIds } = await prisma.$transaction(async (tx) => {
      const claim = await tx.order.updateMany({
        where: { id, userId, status: "PENDING" },
        data: {
          status: "REJECTED",
          cancelledAt: new Date(),
          notes: `${order.notes ? order.notes + " | " : ""}تم إلغاء الطلب من قِبل الطالب (العميل)`,
        },
      });
      if (claim.count === 0) {
        throw new Error("ORDER_NOT_PENDING");
      }

      const updatedOrder = await tx.order.findUniqueOrThrow({
        where: { id },
        include: { items: true, branch: { select: SAFE_ORDER_BRANCH_SELECT } },
      });

      await restoreFlashDealsForOrder(id, tx);
      const reEnabledIds = await restoreOrderStock(id, tx);

      let refundedUser = null;
      const currentUser = await tx.user.findUnique({ where: { id: userId } });
      if (currentUser) {
        const refundedWallet = Number(((currentUser.walletBalance || 0) + (order.walletDiscount || 0)).toFixed(2));
        const revertedPoints = order.pointsAwarded
          ? Math.max(0, (currentUser.loyaltyPoints || 0) - (order.pointsEarned || 0))
          : currentUser.loyaltyPoints || 0;

        refundedUser = await tx.user.update({
          where: { id: userId },
          data: {
            walletBalance: refundedWallet,
            loyaltyPoints: revertedPoints,
          },
          select: {
            id: true,
            name: true,
            phone: true,
            role: true,
            loyaltyPoints: true,
            walletBalance: true,
          },
        });
      }

      if (order.promoCode) {
        const promo = await tx.promoCode.findUnique({ where: { code: order.promoCode } });
        if (promo && promo.usedCount > 0) {
          await tx.promoCode
            .update({
              where: { id: promo.id },
              data: { usedCount: { decrement: 1 } },
            })
            .catch(() => {});
        }
      }

      return { updated: updatedOrder, updatedUser: refundedUser, restoredStockItemIds: reEnabledIds };
    });

    notifyOrderStatusChanged(id, order.branchId, updated);
    for (const reEnabledId of restoredStockItemIds) {
      notifyMenuItemAvailabilityChanged(order.branchId, {
        type: "ITEM",
        id: reEnabledId,
        isAvailable: true,
        unavailableUntil: null,
      });
    }

    res.json({ success: true, order: updated, user: updatedUser });
  } catch (error: any) {
    if (error?.message === "ORDER_NOT_PENDING") {
      res.status(400).json({ error: "لا يمكن إلغاء هذا الطلب حالياً" });
      return;
    }
    console.error("Cancel order error:", error);
    res.status(500).json({ error: "فشل إلغاء الطلب" });
  }
});

// 7. تقييم الطلب بعد اكتماله
router.post("/orders/:id/rate", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { rating, review } = req.body;
    const userId = req.user!.userId;

    const order = await prisma.order.findUnique({
      where: { id },
    });

    if (!order || order.userId !== userId) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    if (order.status !== "COMPLETED") {
      res.status(400).json({ error: "يمكن تقييم الطلب بعد استلامه واكتماله فقط" });
      return;
    }

    const numRating = Math.max(1, Math.min(5, parseInt(rating) || 5));

    const updated = await prisma.order.update({
      where: { id },
      data: {
        rating: numRating,
        review: review ? String(review).trim() : null,
      },
      include: { items: true, branch: { select: SAFE_ORDER_BRANCH_SELECT } },
    });

    // بث تحديث التقييم فورياً للعملاء وبوابة الفرع
    try {
      const stats = await prisma.order.aggregate({
        where: { branchId: order.branchId, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      });
      const avgRating = stats._avg.rating ? Number(stats._avg.rating.toFixed(1)) : 0;
      const ratingsCount = stats._count.rating || 0;
      notifyBranchReviewSubmitted(order.branchId, {
        avgRating,
        ratingsCount,
        review: {
          id: updated.id,
          customerName: updated.customerName || "عميل",
          rating: updated.rating,
          review: updated.review || "",
          createdAt: updated.createdAt,
        },
      });
    } catch (_e) {}

    res.json({ success: true, order: updated });
  } catch (error) {
    console.error("Rate order error:", error);
    res.status(500).json({ error: "فشل حفظ التقييم" });
  }
});

// 6.2 استجابة العميل لاقتراح إضافة خاصة من المطعم (قبول أو رفض وتحديث الفاتورة فوراً)
router.post("/orders/:id/respond-addon", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    const { accept } = req.body;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        branch: {
          select: {
            id: true,
            name: true,
            phone: true,
            address: true,
            logoUrl: true,
            paymentConfig: true,
            spinWheelEnabled: true,
            spinWheelCouponDays: true,
            spinWheelPrizes: true,
            cashbackEnabled: true,
            cashbackPercentage: true,
          },
        },
        driver: { select: { id: true, name: true, phone: true } },
      },
    });

    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    const isOwner = order.userId === userId || req.user!.role === "SUPERADMIN";

    if (!isOwner) {
      res.status(403).json({ error: "لا تملك صلاحية الوصول لهذا الطلب" });
      return;
    }

    if (!order.customAddonProposal) {
      res.status(400).json({ error: "لا يوجد اقتراح إضافة معلق لهذا الطلب" });
      return;
    }

    let proposal: any = null;
    try {
      proposal = JSON.parse(order.customAddonProposal);
    } catch (_e) {
      res.status(400).json({ error: "بيانات اقتراح الإضافة غير صالحة" });
      return;
    }

    if (proposal.status !== "PENDING") {
      res.status(400).json({ error: "تمت الاستجابة لهذا الاقتراح مسبقاً" });
      return;
    }

    const nowIso = new Date().toISOString();

    if (Boolean(accept)) {
      proposal.status = "ACCEPTED";
      proposal.respondedAt = nowIso;

      const addPrice = Number(proposal.price) || 0;
      const newSubtotal = Number((order.subtotal + addPrice).toFixed(2));
      const newTotal = Number((order.total + addPrice).toFixed(2));

      const updatedOrder = await prisma.$transaction(async (tx) => {
        const claim = await tx.order.updateMany({
          where: { id, customAddonProposal: order.customAddonProposal },
          data: {
            subtotal: newSubtotal,
            total: newTotal,
            customAddonProposal: JSON.stringify(proposal),
          },
        });
        if (claim.count === 0) {
          throw new Error("ADDON_ALREADY_RESPONDED");
        }

        await tx.orderItem.create({
          data: {
            orderId: order.id,
            itemName: proposal.name,
            unitPrice: addPrice,
            quantity: 1,
            totalPrice: addPrice,
            notes: proposal.note ? `إضافة خاصة معتمدة من العميل (${proposal.note})` : "إضافة خاصة معتمدة من العميل",
          },
        });

        return await tx.order.findUniqueOrThrow({
          where: { id },
          include: {
            items: true,
            branch: { select: SAFE_ORDER_BRANCH_SELECT },
            driver: { select: { id: true, name: true, phone: true } },
          },
        });
      });

      notifyOrderStatusChanged(id, order.branchId, updatedOrder, updatedOrder.driverId || undefined);
      res.json({ success: true, accepted: true, order: updatedOrder });
    } else {
      proposal.status = "REJECTED";
      proposal.respondedAt = nowIso;

      const updatedOrder = await prisma.$transaction(async (tx) => {
        const claim = await tx.order.updateMany({
          where: { id, customAddonProposal: order.customAddonProposal },
          data: {
            customAddonProposal: JSON.stringify(proposal),
          },
        });
        if (claim.count === 0) {
          throw new Error("ADDON_ALREADY_RESPONDED");
        }

        return await tx.order.findUniqueOrThrow({
          where: { id },
          include: {
            items: true,
            branch: { select: SAFE_ORDER_BRANCH_SELECT },
            driver: { select: { id: true, name: true, phone: true } },
          },
        });
      });

      notifyOrderStatusChanged(id, order.branchId, updatedOrder, updatedOrder.driverId || undefined);
      res.json({ success: true, accepted: false, order: updatedOrder });
    }
  } catch (error: any) {
    if (error?.message === "ADDON_ALREADY_RESPONDED") {
      res.status(409).json({ error: "تمت الاستجابة لهذا الاقتراح مسبقاً" });
      return;
    }
    console.error("Respond addon error:", error);
    res.status(500).json({ error: "فشل تحديث استجابة الإضافة" });
  }
});

// 6.5 تدوير عجلة الحظ وكسب مكافأة بعد إتمام الطلب (Spin The Wheel Gamification)
router.post("/orders/:id/spin-wheel", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;

    const order = await prisma.order.findFirst({
      where: { id, userId },
      include: { branch: true },
    });

    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود أو لا يتبع هذا الحساب" });
      return;
    }

    if (order.status === "CANCELLED" || order.status === "REJECTED") {
      res.status(400).json({ error: "لا يمكن تدوير عجلة الحظ لطلب ملغي" });
      return;
    }

    if (order.branch.spinWheelEnabled === false) {
      res.status(400).json({ error: "عجلة الحظ غير مفعّلة لهذا الفرع حالياً" });
      return;
    }

    if (order.wheelSpun) {
      res.status(400).json({ error: "لقد قمت بتدوير عجلة الحظ لهذا الطلب بالفعل! 🎡" });
      return;
    }

    const DEFAULT_PRIZES = [
      { id: "1", type: "COUPON", percent: 10, value: 10, label: "خصم 10%", icon: "🏷️", color: "#f59e0b", weight: 25 },
      { id: "2", type: "POINTS", amount: 10, value: 10, label: "10 نقاط ولاء", icon: "🌟", color: "#6366f1", weight: 25 },
      { id: "3", type: "FREE_DELIVERY", percent: 100, value: 0, label: "توصيل مجاني", icon: "🚚", color: "#06b6d4", weight: 10 },
      { id: "4", type: "COUPON", percent: 15, value: 15, label: "خصم 15%", icon: "🔥", color: "#10b981", weight: 15 },
      { id: "5", type: "FREE_ITEM", percent: 100, value: 0, label: "وجبة هدية", icon: "🍔", color: "#ec4899", weight: 10 },
      { id: "6", type: "BETTER_LUCK", value: 0, label: "حظ أوفر في المرة القادمة", icon: "🍀", color: "#8b5cf6", weight: 15 },
    ];

    let PRIZES: any[] = DEFAULT_PRIZES;
    if (order.branch.spinWheelPrizes) {
      try {
        const parsed =
          typeof order.branch.spinWheelPrizes === "string"
            ? JSON.parse(order.branch.spinWheelPrizes)
            : order.branch.spinWheelPrizes;
        if (Array.isArray(parsed) && parsed.length >= 2) {
          PRIZES = parsed;
        }
      } catch (_e) {}
    }

    const totalWeight = PRIZES.reduce((sum, p) => sum + Math.max(1, Math.round(Number(p.weight) || 10)), 0);
    let rand = crypto.randomInt(0, totalWeight);
    let selectedPrize: any = PRIZES[0];
    for (const p of PRIZES) {
      const w = Math.max(1, Math.round(Number(p.weight) || 10));
      if (rand < w) {
        selectedPrize = p;
        break;
      }
      rand -= w;
    }

    let couponCode: string | null = null;
    const couponDays = Math.max(1, order.branch.spinWheelCouponDays || 7);
    const expiresAt = new Date(Date.now() + couponDays * 24 * 60 * 60 * 1000);

    const prizeType = selectedPrize.type || "COUPON";
    const isPendingDelivery = order.status !== "COMPLETED";
    const isBetterLuck = prizeType === "BETTER_LUCK";

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const claim = await tx.order.updateMany({
        where: {
          id: order.id,
          userId,
          wheelSpun: false,
          status: { notIn: ["REJECTED", "CANCELLED"] },
        },
        data: { wheelSpun: true },
      });
      if (claim.count === 0) {
        throw new Error("WHEEL_ALREADY_SPUN");
      }

      if (prizeType === "POINTS") {
        if (!isPendingDelivery) {
          const pts = Math.max(1, Number(selectedPrize.value || selectedPrize.amount) || 10);
          await tx.user.update({
            where: { id: userId },
            data: { loyaltyPoints: { increment: pts } },
          });
        }
      } else if (prizeType === "COUPON") {
        const randSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        couponCode = `LUCKY-${randSuffix}`;
        const discountType = selectedPrize.discountType === "FIXED" ? "FIXED" : "PERCENT";
        const val = Math.max(1, Number(selectedPrize.value || selectedPrize.percent || selectedPrize.amount) || 10);
        const minOrder = Math.max(0, Number(selectedPrize.minOrder) || 0);

        await tx.promoCode.create({
          data: {
            code: couponCode,
            discountType,
            value: val,
            minOrder,
            maxUses: 1,
            oncePerUser: true,
            showInDeals: false,
            assignedUserId: userId,
            assignedUserPhone: order.customerPhone,
            assignedUserName: order.customerName,
            applicableBranchIds: JSON.stringify([order.branchId]),
            expiresAt,
            isActive: !isPendingDelivery,
          },
        });
      } else if (prizeType === "FREE_DELIVERY") {
        const randSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        couponCode = `LUCKY-${randSuffix}`;
        const deliveryVal = Math.max(0, Number(selectedPrize.value) || Number(order.branch.deliveryFee) || 0);

        await tx.promoCode.create({
          data: {
            code: couponCode,
            discountType: "FREE_DELIVERY",
            value: deliveryVal,
            minOrder: Math.max(0, Number(selectedPrize.minOrder) || 0),
            maxUses: 1,
            oncePerUser: true,
            showInDeals: false,
            assignedUserId: userId,
            assignedUserPhone: order.customerPhone,
            assignedUserName: order.customerName,
            applicableBranchIds: JSON.stringify([order.branchId]),
            expiresAt,
            isActive: !isPendingDelivery,
          },
        });
      } else if (prizeType === "FREE_ITEM") {
        const randSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
        couponCode = `GIFT-${randSuffix}`;
        const explicitVal = Number(selectedPrize.value || selectedPrize.amount || 0);
        const giftDiscountType = explicitVal > 0 ? "FIXED" : "PERCENT";
        const giftValue = explicitVal > 0 ? explicitVal : Math.min(100, Math.max(10, Number(selectedPrize.percent) || 50));

        await tx.promoCode.create({
          data: {
            code: couponCode,
            discountType: giftDiscountType,
            value: giftValue,
            minOrder: Math.max(0, Number(selectedPrize.minOrder) || 0),
            maxUses: 1,
            oncePerUser: true,
            showInDeals: false,
            assignedUserId: userId,
            assignedUserPhone: order.customerPhone,
            assignedUserName: order.customerName,
            applicableBranchIds: JSON.stringify([order.branchId]),
            expiresAt,
            isActive: !isPendingDelivery,
          },
        });
      } else if (prizeType === "BETTER_LUCK") {
        couponCode = null;
      }

      const prizeDataPayload = {
        ...selectedPrize,
        couponCode,
        expiresAt:
          prizeType === "COUPON" || prizeType === "FREE_DELIVERY" || prizeType === "FREE_ITEM"
            ? expiresAt.toISOString()
            : undefined,
        isPendingDelivery: isBetterLuck ? false : isPendingDelivery,
        status: isBetterLuck ? "AWARDED" : isPendingDelivery ? "PENDING_DELIVERY" : "AWARDED",
      };

      return {
        prizeData: prizeDataPayload,
        orderRecord: await tx.order.update({
          where: { id: order.id },
          data: {
            wheelSpun: true,
            wheelReward: JSON.stringify(prizeDataPayload),
          },
          include: {
            items: true,
            branch: { select: SAFE_ORDER_BRANCH_SELECT },
            driver: { select: { id: true, name: true, phone: true } },
          },
        }),
      };
    });

    const prizeData = updatedOrder.prizeData;
    const finalOrder = updatedOrder.orderRecord;

    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { loyaltyPoints: true, walletBalance: true },
    });

    res.json({
      success: true,
      prize: prizeData,
      order: finalOrder,
      user: updatedUser,
      message: isBetterLuck
        ? `حظ أوفر في المرات القادمة! نتمنى لك يوماً سعيداً 🍀`
        : isPendingDelivery
        ? `مبروك! فزت بـ ${selectedPrize.label} 🎉 (سيتم تفعيلها وإضافتها لحسابك فور استلام واكتمال الطلب بنجاح)`
        : `مبروك! فزت بـ ${selectedPrize.label} 🎉 وتمت إضافتها لحسابك`,
    });
  } catch (error: any) {
    if (error?.message === "WHEEL_ALREADY_SPUN") {
      res.status(400).json({ error: "لقد قمت بتدوير عجلة الحظ لهذا الطلب بالفعل! 🎡" });
      return;
    }
    console.error("Spin wheel error:", error);
    res.status(500).json({ error: "فشل تدوير عجلة الحظ" });
  }
});

export default router;
