import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../../prisma.js";
import { authenticateBranch, authenticateBranchManager, AuthRequest, revokeTokensForPrincipal } from "../../middleware/auth.js";
import { 
  latestDriverLocations,
  isDriverOnline,
  notifySupportTicketUpdated
} from "../../sockets/socketManager.js";
import { getRestaurantLocationSettings } from "../../services/settings.service.js";
import { getDriverBranchConfig, canDriverServeBranch, setDriverBranchConfig, deleteDriverBranchConfig } from "../../services/driver.service.js";
import { parsePaginationParams, setPaginationHeaders } from "../../utils/pagination.helpers.js";

const router = Router();

router.use(authenticateBranch);

function parseBranchCoordsFromAddress(address?: string | null, fallback?: { lat: number; lng: number }): { lat: number; lng: number } {
  if (address) {
    const match = address.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (match) {
      const lat = parseFloat(match[1]);
      const lng = parseFloat(match[2]);
      if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
    }
  }
  return fallback || { lat: 30.0277, lng: 31.2105 };
}

function calcHaversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinLng * sinLng;
  return R * (2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

// 16.5 تحديث ملاحظة العميل أو إيقاف/تفعيل حسابه على مستوى هذا الفرع فقط
router.put("/customers/:userId/crm", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params.userId as string;
    const branchId = req.branch!.branchId;
    const { restaurantNotes, isBlocked } = req.body;

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, phone: true, role: true, branchId: true, restaurantNotes: true },
    });

    if (!targetUser) {
      res.status(404).json({ error: "حساب العميل غير موجود" });
      return;
    }

    if (targetUser.role === "SUPERADMIN") {
      res.status(403).json({ error: "غير مصرح بتعديل أو حظر حساب الإدارة العليا" });
      return;
    }

    const branchOrderCount = await prisma.order.count({
      where: { userId, branchId },
    });

    const existingCrm = await prisma.branchBlockedCustomer.findUnique({
      where: { branchId_userId: { branchId, userId } },
    });

    if (branchOrderCount === 0 && !existingCrm && targetUser.branchId !== branchId) {
      res.status(403).json({ error: "لا يمكن تعديل بيانات عميل لم يقم بالتسجيل أو الطلب من هذا الفرع" });
      return;
    }

    const newIsBlocked = isBlocked !== undefined ? Boolean(isBlocked) : (existingCrm ? existingCrm.isBlocked : false);
    const newNotes = restaurantNotes !== undefined
      ? (restaurantNotes ? String(restaurantNotes).trim() : null)
      : (existingCrm?.notes || null);

    const savedCrm = await prisma.branchBlockedCustomer.upsert({
      where: { branchId_userId: { branchId, userId } },
      update: {
        isBlocked: newIsBlocked,
        notes: newNotes,
      },
      create: {
        branchId,
        userId,
        isBlocked: newIsBlocked,
        notes: newNotes,
      },
    });

    res.json({
      success: true,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        phone: targetUser.phone,
        isBlocked: savedCrm.isBlocked,
        restaurantNotes: savedCrm.notes,
        _count: { orders: branchOrderCount },
      },
    });
  } catch (error) {
    console.error("Update customer CRM error:", error);
    res.status(500).json({ error: "فشل تحديث بيانات وملاحظات العميل" });
  }
});

// 16.6 استرجاع قائمة جميع العملاء المحظورين لهذا الفرع
router.get("/customers/blocked", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;

    const blockedRecords = await prisma.branchBlockedCustomer.findMany({
      where: {
        branchId,
        isBlocked: true,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            createdAt: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const userIds = blockedRecords.map((b) => b.userId);

    const orderCounts = await prisma.order.groupBy({
      by: ["userId"],
      where: {
        branchId,
        userId: { in: userIds },
      },
      _count: {
        id: true,
      },
    });

    const countMap = new Map<string, number>();
    for (const oc of orderCounts) {
      countMap.set(oc.userId, oc._count.id);
    }

    const blockedCustomers = blockedRecords.map((rec) => ({
      id: rec.id,
      userId: rec.userId,
      name: rec.user.name,
      phone: rec.user.phone,
      notes: rec.notes,
      blockedAt: rec.updatedAt,
      orderCount: countMap.get(rec.userId) || 0,
    }));

    res.json({ success: true, blockedCustomers });
  } catch (error) {
    console.error("Get branch blocked customers error:", error);
    res.status(500).json({ error: "فشل استرجاع قائمة العملاء المحظورين" });
  }
});

// 16.7 فك الحظر عن عميل لهذا الفرع
router.post("/customers/:userId/unblock", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params.userId as string;
    const branchId = req.branch!.branchId;

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, phone: true },
    });

    if (!targetUser) {
      res.status(404).json({ error: "حساب العميل غير موجود" });
      return;
    }

    const existingBlock = await prisma.branchBlockedCustomer.findUnique({
      where: { branchId_userId: { branchId, userId } },
    });

    if (!existingBlock || !existingBlock.isBlocked) {
      res.status(400).json({ error: "هذا العميل غير محظور في هذا الفرع" });
      return;
    }

    const updated = await prisma.branchBlockedCustomer.update({
      where: { branchId_userId: { branchId, userId } },
      data: { isBlocked: false },
    });

    res.json({
      success: true,
      message: `تم إلغاء الحظر عن العميل "${targetUser.name}" بنجاح`,
      customer: {
        id: targetUser.id,
        name: targetUser.name,
        phone: targetUser.phone,
        isBlocked: updated.isBlocked,
        notes: updated.notes,
      },
    });
  } catch (error) {
    console.error("Unblock branch customer error:", error);
    res.status(500).json({ error: "فشل إلغاء حظر العميل" });
  }
});

// 18. جلب قائمة كباتن التوصيل (الطيارين) المتاحين للفرع
router.get("/drivers", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;

    const [allDrivers, branch, defaultLoc, activeDriverOrders] = await Promise.all([
      prisma.deliveryDriver.findMany({
        where: { isActive: true },
        select: {
          id: true,
          branchId: true,
          name: true,
          phone: true,
          username: true,
          isActive: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.branch.findUnique({
        where: { id: branchId },
        select: { id: true, address: true },
      }),
      getRestaurantLocationSettings().catch(() => ({ lat: 30.0277, lng: 31.2105 })),
      prisma.order.groupBy({
        by: ["driverId"],
        where: {
          driverId: { not: null },
          status: { in: ["ACCEPTED", "PREPARING", "READY"] },
        },
        _count: { _all: true },
      }),
    ]);

    const activeCountMap = new Map<string, number>();
    for (const row of activeDriverOrders) {
      if (row.driverId) activeCountMap.set(row.driverId, row._count._all);
    }

    const branchCoords = parseBranchCoordsFromAddress(branch?.address, defaultLoc);
    const nowMs = Date.now();

    const eligibleDrivers = [];
    for (const d of allDrivers) {
      const allowed = await canDriverServeBranch(d.id, d.branchId, branchId);
      if (allowed) {
        const config = await getDriverBranchConfig(d.id, d.branchId);
        const liveLoc = latestDriverLocations.get(d.id);
        const hasRecentGps = Boolean(liveLoc && nowMs - liveLoc.timestamp < 30 * 60 * 1000);
        const distanceKm = hasRecentGps && liveLoc
          ? Number(calcHaversineKm(branchCoords, { lat: liveLoc.lat, lng: liveLoc.lng }).toFixed(2))
          : null;

        eligibleDrivers.push({
          id: d.id,
          name: d.name,
          phone: d.phone,
          username: d.username,
          isActive: d.isActive,
          isOnline: isDriverOnline(d.id),
          createdAt: d.createdAt,
          isAllBranches: config.isAllBranches,
          isGeneralDriver: config.isAllBranches || d.branchId !== branchId,
          activeOrdersCount: activeCountMap.get(d.id) || 0,
          distanceKm,
          hasLiveGps: hasRecentGps,
          _count: d._count,
        });
      }
    }

    res.json(eligibleDrivers);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع قائمة الطيارين" });
  }
});

// 19. إضافة كابتن توصيل (طيار) جديد للفرع
router.post("/drivers", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { name, phone, username, password } = req.body;

    if (!name || !phone || !username || !password) {
      res.status(400).json({ error: "جميع بيانات الطيار مطلوبة (الاسم، الهاتف، اسم المستخدم، كلمة المرور)" });
      return;
    }

    const existing = await prisma.deliveryDriver.findUnique({
      where: { username: username.trim() },
    });
    if (existing) {
      res.status(400).json({ error: "اسم المستخدم الخاص بالطيار مسجل بالفعل، يرجى اختيار اسم آخر" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const driver = await prisma.deliveryDriver.create({
      data: {
        branchId,
        name: name.trim(),
        phone: phone.trim(),
        username: username.trim(),
        password: hashedPassword,
        isActive: true,
      },
    });

    await setDriverBranchConfig(driver.id, { isAllBranches: false, branchIds: [branchId] });

    res.status(201).json({
      success: true,
      driver: {
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        username: driver.username,
        isActive: driver.isActive,
      },
    });
  } catch (error) {
    console.error("Create driver error:", error);
    res.status(500).json({ error: "فشل إضافة كابتن التوصيل" });
  }
});

// 20. تعديل بيانات أو تفعيل/إيقاف طيار
router.put("/drivers/:id", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;
    const { name, phone, password, isActive } = req.body;

    const driver = await prisma.deliveryDriver.findFirst({
      where: { id, branchId },
    });
    if (!driver) {
      res.status(404).json({ error: "كابتن التوصيل غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    const updateData: any = {};
    if (name) updateData.name = name.trim();
    if (phone) updateData.phone = phone.trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    const hasPasswordChange = Boolean(password && password.trim());
    if (hasPasswordChange) {
      updateData.password = await bcrypt.hash(password.trim(), 10);
    }

    const updated = await prisma.deliveryDriver.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        phone: true,
        username: true,
        isActive: true,
      },
    });

    if (hasPasswordChange || updateData.isActive === false) {
      await revokeTokensForPrincipal(`driver_${id}`);
    }

    res.json({ success: true, driver: updated });
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل بيانات الطيار" });
  }
});

// 21. حذف طيار
router.delete("/drivers/:id", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const driver = await prisma.deliveryDriver.findFirst({
      where: { id, branchId },
    });
    if (!driver) {
      res.status(404).json({ error: "كابتن التوصيل غير موجود أو لا يتبع هذا الفرع (الطيار العام تتم إدارته عبر لوحة الإدارة العامة)" });
      return;
    }

    await prisma.order.updateMany({
      where: { driverId: id },
      data: { driverId: null },
    });

    await deleteDriverBranchConfig(id);

    await prisma.deliveryDriver.delete({
      where: { id },
    });

    res.json({ success: true, message: "تم حذف الطيار بنجاح" });
  } catch (error) {
    console.error("Delete driver error:", error);
    res.status(500).json({ error: "فشل حذف الطيار" });
  }
});

// 30. استعلام شكاوى وبلاغات العملاء الخاصة بهذا الفرع (من جدول SupportTicket المستقل)
router.get("/support-tickets", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;

    const branchOrders = await prisma.order.findMany({
      where: { branchId },
      select: {
        id: true,
        orderNumber: true,
        total: true,
        status: true,
        createdAt: true,
        items: { select: { itemName: true, quantity: true, totalPrice: true } },
      },
    });

    const branchOrderNumbers = new Map<string, any>();
    const branchOrderIds = new Map<string, any>();
    for (const ord of branchOrders) {
      branchOrderNumbers.set(String(ord.orderNumber), ord);
      branchOrderIds.set(ord.id, ord);
    }

    const candidateOrderRefs = Array.from(new Set([
      ...Array.from(branchOrderNumbers.keys()),
      ...Array.from(branchOrderNumbers.keys()).map((n) => `#${n}`),
      ...Array.from(branchOrderIds.keys()),
    ]));

    const tickets = await prisma.supportTicket.findMany({
      where: {
        OR: [
          { branchId },
          ...(candidateOrderRefs.length > 0 ? [{ orderNumber: { in: candidateOrderRefs } }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
    });

    const branchTickets = tickets.map((ticket) => {
      if (ticket.orderNumber) {
        const cleanNum = String(ticket.orderNumber).replace("#", "").trim();
        const ord = branchOrderNumbers.get(cleanNum) || branchOrderIds.get(cleanNum);
        if (ord) {
          return {
            ...ticket,
            branchId,
            orderTotal: ord.total,
            orderStatus: ord.status,
            orderCreatedAt: ord.createdAt,
            orderItemsSummary: ord.items?.map((it: any) => `${it.quantity}x ${it.itemName}`).join(", ") || undefined,
          };
        }
      }
      return ticket;
    });

    res.json({ success: true, tickets: branchTickets });
  } catch (error) {
    console.error("Branch get support-tickets error:", error);
    res.status(500).json({ error: "فشل جلب بلاغات الدعم الخاصة بالفرع" });
  }
});

// 31. تحديث حالة أو إضافة رد المطعم على الشكوى
router.put("/support-tickets/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const branchId = req.branch!.branchId;
    const { status, branchNotes } = req.body;

    const existingTicket = await prisma.supportTicket.findUnique({
      where: { id },
    });

    if (!existingTicket) {
      res.status(404).json({ error: "تذكرة الدعم غير موجودة" });
      return;
    }

    let belongsToBranch = existingTicket.branchId === branchId;
    if (!belongsToBranch && existingTicket.orderNumber) {
      const cleanNum = String(existingTicket.orderNumber).replace("#", "").trim();
      const order = await prisma.order.findFirst({
        where: {
          branchId,
          OR: [
            { orderNumber: parseInt(cleanNum, 10) || -1 },
            { id: cleanNum },
          ],
        },
      });
      if (order) belongsToBranch = true;
    }

    if (!belongsToBranch) {
      res.status(403).json({ error: "غير مصرح لك بتعديل هذه التذكرة لأنها لا تخص هذا الفرع" });
      return;
    }

    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...(status ? { status: String(status) } : {}),
        ...(branchNotes !== undefined ? { branchNotes: branchNotes !== null ? String(branchNotes) : null } : {}),
        branchId,
      },
    });

    notifySupportTicketUpdated(ticket);

    res.json({ success: true, ticket });
  } catch (error) {
    console.error("Branch update support-ticket error:", error);
    res.status(500).json({ error: "فشل تحديث تذكرة الدعم" });
  }
});

// إحصائيات ومبيعات وتقارير الفرع
router.get("/stats", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - 7);
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      todayOrders,
      completedOrders,
      todayCompletedOrders,
      monthCompletedOrders,
      cancelledOrdersCount,
      activeOrdersCount,
      itemsCount,
      categoriesCount,
      activeDriversCount,
      paymentBreakdown,
      allRatings,
    ] = await Promise.all([
      prisma.order.count({ where: { branchId } }),
      prisma.order.count({ where: { branchId, createdAt: { gte: startOfToday } } }),
      prisma.order.findMany({
        where: { branchId, status: "COMPLETED" },
        select: { total: true, subtotal: true, paymentMethod: true, createdAt: true },
      }),
      prisma.order.findMany({
        where: { branchId, status: "COMPLETED", createdAt: { gte: startOfToday } },
        select: { total: true, subtotal: true, paymentMethod: true },
      }),
      prisma.order.findMany({
        where: { branchId, status: "COMPLETED", createdAt: { gte: startOfMonth } },
        select: { total: true },
      }),
      prisma.order.count({ where: { branchId, status: { in: ["REJECTED", "CANCELLED"] } } }),
      prisma.order.count({ where: { branchId, status: { in: ["PENDING", "ACCEPTED", "PREPARING", "READY"] } } }),
      prisma.menuItem.count({ where: { branchId } }),
      prisma.menuCategory.count({ where: { branchId } }),
      prisma.deliveryDriver.count({ where: { branchId, isActive: true } }),
      prisma.order.groupBy({
        by: ["paymentMethod"],
        where: { branchId, status: "COMPLETED" },
        _sum: { total: true },
        _count: { id: true },
      }),
      prisma.order.findMany({
        where: { branchId, rating: { not: null } },
        select: { rating: true },
      }),
    ]);

    const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const todayRevenue = todayCompletedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const monthRevenue = monthCompletedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const averageOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;
    const cancellationRate = totalOrders > 0 ? Math.round((cancelledOrdersCount / totalOrders) * 100) : 0;
    const avgRating = allRatings.length > 0 
      ? Math.round((allRatings.reduce((acc, r) => acc + (r.rating || 0), 0) / allRatings.length) * 10) / 10 
      : 5.0;

    res.json({
      success: true,
      stats: {
        totalOrders,
        todayOrders,
        completedOrdersCount: completedOrders.length,
        todayCompletedCount: todayCompletedOrders.length,
        cancelledOrdersCount,
        activeOrdersCount,
        cancellationRate,
        averageRating: avgRating,
        totalReviewsCount: allRatings.length,
        totalRevenue,
        todayRevenue,
        monthRevenue,
        averageOrderValue: Math.round(averageOrderValue * 10) / 10,
        itemsCount,
        categoriesCount,
        activeDriversCount,
        paymentBreakdown: paymentBreakdown.map(p => ({
          method: p.paymentMethod,
          total: p._sum.total || 0,
          count: p._count.id,
        })),
      },
    });
  } catch (error) {
    console.error("Branch stats error:", error);
    res.status(500).json({ error: "فشل استرجاع إحصائيات الفرع" });
  }
});

// 30. إدارة عروض الفلاش الخاصة بالفرع
router.get("/flash-deals", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const deals = await prisma.flashDeal.findMany({
      where: { branchId },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });
    res.json({ success: true, deals });
  } catch (error) {
    console.error("Get branch flash deals error:", error);
    res.status(500).json({ error: "فشل استرجاع عروض المطعم" });
  }
});

router.post("/flash-deals", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const {
      title,
      subtitle,
      dealType,
      menuItemId,
      originalPrice,
      discountPrice,
      discountPercent,
      promoCode,
      badgeText,
      imageUrl,
      maxQuantity,
      isUnlimited,
      maxPerUser,
      isRecurring,
      recurringDays,
      dailyStartTime,
      dailyEndTime,
      expiresAt,
      isActive,
      displayOrder,
    } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: "عنوان العرض مطلوب" });
      return;
    }

    const resolvedExpiresAt = expiresAt ? new Date(expiresAt) : new Date(Date.now() + 365 * 24 * 3600 * 1000);
    const origPrice = originalPrice !== undefined && originalPrice !== "" && !isNaN(Number(originalPrice)) ? Number(originalPrice) : null;
    const discPrice = discountPrice !== undefined && discountPrice !== "" && !isNaN(Number(discountPrice)) ? Number(discountPrice) : null;
    let discPercent = discountPercent !== undefined && discountPercent !== "" && !isNaN(Number(discountPercent)) ? parseInt(discountPercent) : null;
    if (!discPercent && origPrice && discPrice && origPrice > discPrice) {
      discPercent = Math.round(((origPrice - discPrice) / origPrice) * 100);
    }

    const cleanMenuItemId = menuItemId && String(menuItemId).trim() ? String(menuItemId).trim() : null;
    if (cleanMenuItemId) {
      const ownedItem = await prisma.menuItem.findFirst({
        where: { id: cleanMenuItemId, branchId },
        select: { id: true },
      });
      if (!ownedItem) {
        res.status(403).json({ error: "الصنف المحدد غير موجود أو لا يتبع هذا المطعم" });
        return;
      }
    }

    const deal = await prisma.flashDeal.create({
      data: {
        title: title.trim(),
        subtitle: subtitle ? subtitle.trim() : null,
        dealType: dealType || "COMBO",
        branchId,
        menuItemId: cleanMenuItemId,
        originalPrice: origPrice,
        discountPrice: discPrice,
        discountPercent: discPercent,
        promoCode: promoCode && String(promoCode).trim() ? String(promoCode).trim().toUpperCase() : null,
        badgeText: badgeText ? badgeText.trim() : "عرض خاص 🔥",
        imageUrl: imageUrl ? imageUrl.trim() : null,
        maxQuantity: isUnlimited ? null : (maxQuantity !== undefined && maxQuantity !== "" && !isNaN(Number(maxQuantity)) ? Math.max(1, parseInt(maxQuantity)) : null),
        isUnlimited: Boolean(isUnlimited),
        maxPerUser: maxPerUser !== undefined && maxPerUser !== "" && !isNaN(Number(maxPerUser)) ? Math.max(1, parseInt(maxPerUser)) : null,
        isRecurring: Boolean(isRecurring),
        recurringDays: recurringDays ? String(recurringDays).trim() : null,
        dailyStartTime: dailyStartTime ? String(dailyStartTime).trim() : null,
        dailyEndTime: dailyEndTime ? String(dailyEndTime).trim() : null,
        expiresAt: resolvedExpiresAt,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) || 0 : 0,
      },
    });

    res.status(201).json({ success: true, deal });
  } catch (error) {
    console.error("Create branch flash deal error:", error);
    res.status(500).json({ error: "فشل إنشاء العرض" });
  }
});

router.put("/flash-deals/:id", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.flashDeal.findFirst({ where: { id, branchId } });
    if (!existing) {
      res.status(404).json({ error: "العرض غير موجود أو غير تابع لمطعمك" });
      return;
    }

    const {
      title,
      subtitle,
      dealType,
      menuItemId,
      originalPrice,
      discountPrice,
      discountPercent,
      promoCode,
      badgeText,
      imageUrl,
      maxQuantity,
      isUnlimited,
      maxPerUser,
      isRecurring,
      recurringDays,
      dailyStartTime,
      dailyEndTime,
      expiresAt,
      isActive,
      displayOrder,
    } = req.body;

    const cleanMenuItemId =
      menuItemId !== undefined ? (menuItemId ? String(menuItemId).trim() : null) : existing.menuItemId;
    if (menuItemId !== undefined && cleanMenuItemId) {
      const ownedItem = await prisma.menuItem.findFirst({
        where: { id: cleanMenuItemId, branchId },
        select: { id: true },
      });
      if (!ownedItem) {
        res.status(403).json({ error: "الصنف المحدد غير موجود أو لا يتبع هذا المطعم" });
        return;
      }
    }

    const origPrice = originalPrice !== undefined && originalPrice !== "" && !isNaN(Number(originalPrice)) ? Number(originalPrice) : null;
    const discPrice = discountPrice !== undefined && discountPrice !== "" && !isNaN(Number(discountPrice)) ? Number(discountPrice) : null;
    let discPercent = discountPercent !== undefined && discountPercent !== "" && !isNaN(Number(discountPercent)) ? parseInt(discountPercent) : null;
    if (!discPercent && origPrice && discPrice && origPrice > discPrice) {
      discPercent = Math.round(((origPrice - discPrice) / origPrice) * 100);
    }

    const updated = await prisma.flashDeal.update({
      where: { id },
      data: {
        title: title ? title.trim() : existing.title,
        subtitle: subtitle !== undefined ? (subtitle ? subtitle.trim() : null) : existing.subtitle,
        dealType: dealType || existing.dealType,
        menuItemId: cleanMenuItemId,
        originalPrice: origPrice !== null ? origPrice : existing.originalPrice,
        discountPrice: discPrice !== null ? discPrice : existing.discountPrice,
        discountPercent: discPercent !== null ? discPercent : existing.discountPercent,
        promoCode: promoCode !== undefined ? (promoCode ? String(promoCode).trim().toUpperCase() : null) : existing.promoCode,
        badgeText: badgeText !== undefined ? (badgeText ? badgeText.trim() : null) : existing.badgeText,
        imageUrl: imageUrl !== undefined ? (imageUrl ? imageUrl.trim() : null) : existing.imageUrl,
        maxQuantity: isUnlimited ? null : (maxQuantity !== undefined && maxQuantity !== "" && !isNaN(Number(maxQuantity)) ? Math.max(1, parseInt(maxQuantity)) : existing.maxQuantity),
        isUnlimited: isUnlimited !== undefined ? Boolean(isUnlimited) : existing.isUnlimited,
        maxPerUser: maxPerUser !== undefined && maxPerUser !== "" && !isNaN(Number(maxPerUser)) ? Math.max(1, parseInt(maxPerUser)) : existing.maxPerUser,
        isRecurring: isRecurring !== undefined ? Boolean(isRecurring) : existing.isRecurring,
        recurringDays: recurringDays !== undefined ? (recurringDays ? String(recurringDays).trim() : null) : existing.recurringDays,
        dailyStartTime: dailyStartTime !== undefined ? (dailyStartTime ? String(dailyStartTime).trim() : null) : existing.dailyStartTime,
        dailyEndTime: dailyEndTime !== undefined ? (dailyEndTime ? String(dailyEndTime).trim() : null) : existing.dailyEndTime,
        expiresAt: expiresAt ? new Date(expiresAt) : existing.expiresAt,
        isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) || 0 : existing.displayOrder,
      },
    });

    res.json({ success: true, deal: updated });
  } catch (error) {
    console.error("Update branch flash deal error:", error);
    res.status(500).json({ error: "فشل تحديث العرض" });
  }
});

router.delete("/flash-deals/:id", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.flashDeal.findFirst({ where: { id, branchId } });
    if (!existing) {
      res.status(404).json({ error: "العرض غير موجود" });
      return;
    }

    await prisma.flashDeal.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Delete branch flash deal error:", error);
    res.status(500).json({ error: "فشل حذف العرض" });
  }
});

router.patch("/flash-deals/:id/toggle", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.flashDeal.findFirst({ where: { id, branchId } });
    if (!existing) {
      res.status(404).json({ error: "العرض غير موجود" });
      return;
    }

    const updated = await prisma.flashDeal.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    res.json({ success: true, deal: updated });
  } catch (error) {
    console.error("Toggle branch flash deal error:", error);
    res.status(500).json({ error: "فشل تغيير حالة العرض" });
  }
});

// 31. جلب عملاء الفرع والعملاء المحظورين وسجل مشترياتهم
router.get("/customers", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;

    const [branchOrders, blockedRecords, registeredUsers] = await Promise.all([
      prisma.order.findMany({
        where: { branchId },
        select: {
          id: true,
          userId: true,
          customerName: true,
          customerPhone: true,
          total: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.branchBlockedCustomer.findMany({
        where: { branchId },
      }),
      prisma.user.findMany({
        where: { branchId, role: "CUSTOMER" },
        select: {
          id: true,
          name: true,
          phone: true,
          isBlocked: true,
          restaurantNotes: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const blockedMap = new Map<string, { isBlocked: boolean; notes: string | null }>();
    for (const b of blockedRecords) {
      blockedMap.set(b.userId, { isBlocked: b.isBlocked, notes: b.notes });
    }

    const customerMap = new Map<string, any>();
    for (const u of registeredUsers) {
      const crmInfo = blockedMap.get(u.id);
      customerMap.set(u.id, {
        userId: u.id,
        name: u.name,
        phone: u.phone,
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalSpent: 0,
        lastOrderDate: u.createdAt,
        isBlocked: crmInfo ? crmInfo.isBlocked : Boolean(u.isBlocked),
        notes: crmInfo ? crmInfo.notes : (u.restaurantNotes || null),
      });
    }

    for (const o of branchOrders) {
      const key = o.userId || o.customerPhone;
      if (!customerMap.has(key)) {
        const crmInfo = o.userId ? blockedMap.get(o.userId) : null;
        customerMap.set(key, {
          userId: o.userId,
          name: o.customerName,
          phone: o.customerPhone,
          totalOrders: 0,
          completedOrders: 0,
          cancelledOrders: 0,
          totalSpent: 0,
          lastOrderDate: o.createdAt,
          isBlocked: crmInfo ? crmInfo.isBlocked : false,
          notes: crmInfo ? crmInfo.notes : null,
        });
      }
      const c = customerMap.get(key);
      c.totalOrders += 1;
      if (o.status === "COMPLETED") {
        c.completedOrders += 1;
        c.totalSpent += (o.total || 0);
      } else if (o.status === "REJECTED" || o.status === "CANCELLED") {
        c.cancelledOrders += 1;
      }
      if (new Date(o.createdAt) > new Date(c.lastOrderDate)) {
        c.lastOrderDate = o.createdAt;
      }
    }

    let customers = Array.from(customerMap.values()).sort((a, b) => b.totalSpent - a.totalSpent);
    const { paginated, page, limit, skip, search } = parsePaginationParams(req.query as Record<string, any>);
    if (search) {
      const q = search.toLowerCase();
      customers = customers.filter(
        (c) =>
          String(c.name || "").toLowerCase().includes(q) ||
          String(c.phone || "").toLowerCase().includes(q)
      );
    }
    if (paginated) {
      setPaginationHeaders(res, customers.length, page, limit);
      customers = customers.slice(skip, skip + limit);
    }
    res.json({ success: true, customers });
  } catch (error) {
    console.error("Get branch customers error:", error);
    res.status(500).json({ error: "فشل استرجاع قائمة عملاء الفرع" });
  }
});

// 32. تقييمات وآراء العملاء الخاصة بالفرع
router.get("/reviews", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;

    const ratedOrders = await prisma.order.findMany({
      where: { branchId, rating: { not: null } },
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        rating: true,
        review: true,
        createdAt: true,
        total: true,
        items: {
          select: { itemName: true, quantity: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedReviews = ratedOrders.map((r) => ({
      ...r,
      items: r.items.map((it) => ({
        ...it,
        name: it.itemName,
      })),
    }));

    const totalReviews = formattedReviews.length;
    const sumRating = formattedReviews.reduce((sum, r) => sum + (r.rating || 0), 0);
    const averageRating = totalReviews > 0 ? Math.round((sumRating / totalReviews) * 10) / 10 : 5.0;

    const ratingDistribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of formattedReviews) {
      if (r.rating && r.rating >= 1 && r.rating <= 5) {
        ratingDistribution[r.rating] = (ratingDistribution[r.rating] || 0) + 1;
      }
    }

    res.json({
      success: true,
      reviews: formattedReviews,
      totalReviews,
      averageRating,
      ratingDistribution,
    });
  } catch (error) {
    console.error("Get branch reviews error:", error);
    res.status(500).json({ error: "فشل استرجاع تقييمات الفرع" });
  }
});

export default router;
