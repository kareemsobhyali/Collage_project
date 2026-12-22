import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../../prisma.js";
import { requireSuperAdmin, AuthRequest, revokeTokensForPrincipal } from "../../middleware/auth.js";
import { 
  awardLoyaltyPointsIfCompleted,
  sendOrderCancellationWhatsAppAlert
} from "../../services/settings.service.js";
import { notifyUserUpdated, notifyMenuItemAvailabilityChanged, notifyDriverForceLogout, sanitizeOrderForCustomer } from "../../sockets/socketManager.js";
import { stripSensitiveOrderFields } from "../../utils/security.helpers.js";
import { 
  getDriverBranchConfig, 
  setDriverBranchConfig, 
  deleteDriverBranchConfig 
} from "../../services/driver.service.js";
import { restoreFlashDealsForOrder } from "../../services/flashDeal.service.js";
import { restoreOrderStock } from "../../services/orderModify.helpers.js";
import { parsePaginationParams, setPaginationHeaders } from "../../utils/pagination.helpers.js";
import { computeCommissionAmount } from "../../services/subscription.helpers.js";

const router = Router();

router.use(requireSuperAdmin);

// إحصائيات عامة وتحليلات مفصلة
router.get("/stats", async (_req: AuthRequest, res: Response) => {
  try {
    const totalBranches = await prisma.branch.count();
    const activeBranches = await prisma.branch.count({ where: { isActive: true } });
    const totalOrders = await prisma.order.count();
    const completedOrders = await prisma.order.count({ where: { status: "COMPLETED" } });
    const pendingOrders = await prisma.order.count({ where: { status: "PENDING" } });
    const totalStudents = await prisma.user.count({ where: { role: "CUSTOMER" } });

    const totalSales = await prisma.order.aggregate({
      where: { status: "COMPLETED" },
      _sum: { total: true },
    });

    const paymentMethods = await prisma.order.groupBy({
      by: ["paymentMethod"],
      _count: { id: true },
      _sum: { total: true },
      where: { status: "COMPLETED" },
    });

    const branchPerformance = await prisma.branch.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { orders: true } },
      },
      take: 6,
    });

    const completedTimings = await prisma.order.findMany({
      where: { status: "COMPLETED" },
      select: {
        createdAt: true,
        acceptedAt: true,
        preparingAt: true,
        readyAt: true,
        completedAt: true,
      },
      take: 200,
    });

    let totalWaitMins = 0;
    let waitCount = 0;
    let totalPrepMins = 0;
    let prepCount = 0;
    let totalDeliveryMins = 0;
    let deliveryCount = 0;
    let totalOrderMins = 0;
    let orderCountTiming = 0;

    for (const o of completedTimings) {
      if (o.completedAt && o.createdAt) {
        totalOrderMins += (o.completedAt.getTime() - o.createdAt.getTime()) / (60 * 1000);
        orderCountTiming++;
      }
      if (o.acceptedAt && o.createdAt) {
        totalWaitMins += (o.acceptedAt.getTime() - o.createdAt.getTime()) / (60 * 1000);
        waitCount++;
      }
      if (o.readyAt && (o.preparingAt || o.acceptedAt)) {
        const prepStart = (o.preparingAt || o.acceptedAt)!.getTime();
        totalPrepMins += (o.readyAt.getTime() - prepStart) / (60 * 1000);
        prepCount++;
      }
      if (o.completedAt && o.readyAt) {
        totalDeliveryMins += (o.completedAt.getTime() - o.readyAt.getTime()) / (60 * 1000);
        deliveryCount++;
      }
    }

    const avgAcceptanceMins = waitCount > 0 ? Math.round((totalWaitMins / waitCount) * 10) / 10 : 0;
    const avgPrepMins = prepCount > 0 ? Math.round((totalPrepMins / prepCount) * 10) / 10 : 0;
    const avgDeliveryMins = deliveryCount > 0 ? Math.round((totalDeliveryMins / deliveryCount) * 10) / 10 : 0;
    const avgTotalMins = orderCountTiming > 0 ? Math.round((totalOrderMins / orderCountTiming) * 10) / 10 : 0;

    res.json({
      totalBranches,
      activeBranches,
      totalOrders,
      completedOrders,
      pendingOrders,
      totalStudents,
      totalSales: totalSales._sum.total || 0,
      paymentMethods,
      branchPerformance,
      timingStats: {
        avgAcceptanceMins,
        avgPrepMins,
        avgDeliveryMins,
        avgTotalMins,
      },
    });
  } catch (error) {
    console.error("Stats error:", error);
    res.status(500).json({ error: "فشل جلب الإحصائيات" });
  }
});

// جلب كافة طلبات الحرم الجامعي لحظياً للأدمن مع الفلترة والتصفح والبحث
router.get("/orders", async (req: AuthRequest, res: Response) => {
  try {
    const { branchId, status } = req.query;
    const { paginated, page, limit: pageLimit, skip, search } = parsePaginationParams(req.query as Record<string, any>);
    const legacyLimit = req.query.limit ? parseInt(String(req.query.limit), 10) : 100;

    const whereClause: any = {};
    if (branchId && branchId !== "ALL") whereClause.branchId = String(branchId);
    if (status && status !== "ALL") whereClause.status = String(status);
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
      setPaginationHeaders(res, totalCount, page, pageLimit);
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        branch: { select: { id: true, name: true, phone: true } },
        driver: { select: { id: true, name: true, phone: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      ...(paginated ? { skip, take: pageLimit } : { take: Math.min(500, Math.max(1, legacyLimit || 100)) }),
    });

    res.json(orders);
  } catch (error) {
    console.error("Get admin orders error:", error);
    res.status(500).json({ error: "فشل استرجاع قائمة الطلبات" });
  }
});

// استرجاع تقييمات وآراء العملاء
router.get("/reviews", async (req: AuthRequest, res: Response) => {
  try {
    const { branchId, rating, hasText, limit } = req.query;
    const whereClause: any = {
      rating: { not: null },
    };

    if (branchId && branchId !== "ALL") {
      whereClause.branchId = String(branchId);
    }

    if (rating && rating !== "ALL") {
      whereClause.rating = parseInt(String(rating));
    }

    if (hasText === "true") {
      whereClause.review = { not: null };
    }

    const reviews = await prisma.order.findMany({
      where: whereClause,
      include: {
        branch: { select: { id: true, name: true, phone: true, logoUrl: true } },
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            walletBalance: true,
            loyaltyPoints: true,
            isBlocked: true,
            restaurantNotes: true,
            createdAt: true,
          },
        },
        items: true,
      },
      orderBy: { updatedAt: "desc" },
      take: limit ? parseInt(String(limit)) : 150,
    });

    const allRated = await prisma.order.findMany({
      where: { rating: { not: null } },
      select: { rating: true, review: true, branchId: true },
    });

    const totalReviews = allRated.length;
    const withTextCount = allRated.filter((r) => r.review && r.review.trim().length > 0).length;
    const avgRating =
      totalReviews > 0
        ? allRated.reduce((acc, curr) => acc + (curr.rating || 0), 0) / totalReviews
        : 0;

    const distribution = {
      5: allRated.filter((r) => r.rating === 5).length,
      4: allRated.filter((r) => r.rating === 4).length,
      3: allRated.filter((r) => r.rating === 3).length,
      2: allRated.filter((r) => r.rating === 2).length,
      1: allRated.filter((r) => r.rating === 1).length,
    };

    res.json({
      reviews,
      stats: {
        totalReviews,
        withTextCount,
        averageRating: Number(avgRating.toFixed(1)),
        distribution,
      },
    });
  } catch (error) {
    console.error("Get admin reviews error:", error);
    res.status(500).json({ error: "فشل استرجاع التقييمات" });
  }
});

// حذف تقييم مسيء أو غير لائق بواسطة السوبر أدمن
router.delete("/reviews/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.order.update({
      where: { id },
      data: {
        rating: null,
        review: null,
      },
    });
    res.json({ success: true, message: "تم حذف التقييم بنجاح" });
  } catch (error) {
    console.error("Delete review error:", error);
    res.status(500).json({ error: "فشل حذف التقييم" });
  }
});

// تعديل أو إلغاء حالة طلب بواسطة السوبر أدمن
router.put("/orders/:id/status", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { status, reason } = req.body;

    const validStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "REJECTED"];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({ error: "حالة الطلب غير صالحة" });
      return;
    }

    const existingOrder = await prisma.order.findUnique({ where: { id } });
    if (!existingOrder) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

    if (existingOrder.status === "REJECTED" && status !== "REJECTED") {
      res.status(400).json({ error: "لا يمكن إعادة فتح طلب ملغي أو مرفوض حفاظاً على سلامة الأرصدة والحسابات المالية" });
      return;
    }

    if (existingOrder.status === "COMPLETED" && status !== "COMPLETED" && status !== "REJECTED") {
      res.status(400).json({ error: "الطلب مكتمل بالفعل ولا يمكن إرجاعه لحالة سابقة" });
      return;
    }

    const now = new Date();
    const updateData: any = { status };
    if (status === "ACCEPTED" || status === "PREPARING") {
      updateData.acceptedAt = now;
      updateData.preparingAt = now;
    } else if (status === "READY") {
      updateData.readyAt = now;
    } else if (status === "COMPLETED") {
      updateData.completedAt = now;
    } else if (status === "REJECTED") {
      updateData.cancelledAt = now;
      const rawReason = (reason || req.body.notes || "").trim();
      if (rawReason) {
        updateData.notes = existingOrder.notes
          ? `${existingOrder.notes} | سبب الإلغاء: ${rawReason}`
          : `سبب الإلغاء: ${rawReason}`;
      }
    }

    let updated;
    let restoredStockItemIds: string[] = [];
    if (status === "REJECTED" && existingOrder.status !== "REJECTED") {
      updated = await prisma.$transaction(async (tx) => {
        const claim = await tx.order.updateMany({
          where: { id, status: { not: "REJECTED" } },
          data: updateData,
        });

        const orderRes = await tx.order.findUnique({
          where: { id },
          include: {
            branch: { select: { id: true, name: true, phone: true, address: true, logoUrl: true } },
          },
        });

        if (claim.count === 1) {
          await restoreFlashDealsForOrder(id, tx);
          restoredStockItemIds = await restoreOrderStock(id, tx);
          if (existingOrder.walletDiscount > 0 || (existingOrder.pointsAwarded && existingOrder.pointsEarned > 0)) {
            const targetUser = await tx.user.findUnique({ where: { id: existingOrder.userId } });
            if (targetUser) {
              const refundedWallet = (targetUser.walletBalance || 0) + (existingOrder.walletDiscount || 0);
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
        }

        return orderRes!;
      });

      sendOrderCancellationWhatsAppAlert(id, (reason || "إلغاء بواسطة إدارة المنظومة").trim()).catch(() => {});
      for (const reEnabledItemId of restoredStockItemIds) {
        notifyMenuItemAvailabilityChanged(existingOrder.branchId, {
          type: "ITEM",
          id: reEnabledItemId,
          isAvailable: true,
          unavailableUntil: null,
        });
      }
    } else {
      updated = await prisma.order.update({
        where: { id },
        data: updateData,
        include: {
          branch: { select: { id: true, name: true, phone: true, address: true, logoUrl: true } },
        },
      });

      if (status === "COMPLETED") {
        await awardLoyaltyPointsIfCompleted(id);
      }
    }

    const { getIO } = await import("../../sockets/socketManager.js");
    const io = getIO();
    if (io) {
      io.to(`order_${id}`).emit("order_updated", sanitizeOrderForCustomer(updated));
      io.to(`branch_${updated.branchId}`).emit("order_status_changed", stripSensitiveOrderFields(updated));
    }

    res.json({ success: true, order: updated });
  } catch (error) {
    console.error("Update admin order status error:", error);
    res.status(500).json({ error: "فشل تحديث حالة الطلب" });
  }
});

// جلب قائمة الطلاب والمستخدمين المسجلين (مع دعم التصفح والبحث اختيارياً)
router.get("/users", async (req: AuthRequest, res: Response) => {
  try {
    const { paginated, page, limit, skip, search } = parsePaginationParams(req.query as Record<string, any>);
    const roleFilter = typeof req.query.role === "string" && req.query.role.trim() ? req.query.role.trim() : "CUSTOMER";

    const whereClause: any = { role: roleFilter };
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    if (paginated) {
      const totalCount = await prisma.user.count({ where: whereClause });
      setPaginationHeaders(res, totalCount, page, limit);
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        phone: true,
        branchId: true,
        scopeKey: true,
        branch: {
          select: { id: true, name: true, slug: true },
        },
        isVerified: true,
        loyaltyPoints: true,
        walletBalance: true,
        isBlocked: true,
        restaurantNotes: true,
        createdAt: true,
        _count: {
          select: { orders: true },
        },
      },
      orderBy: { createdAt: "desc" },
      ...(paginated ? { skip, take: limit } : {}),
    });

    res.json(users);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ error: "فشل استرجاع قائمة المستخدمين" });
  }
});

// تفعيل أو إلغاء تفعيل حساب طالب يدوياً من لوحة الإدارة
router.put("/users/:id/toggle-verify", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isVerified: !user.isVerified },
      select: {
        id: true,
        name: true,
        phone: true,
        isVerified: true,
        loyaltyPoints: true,
        walletBalance: true,
        isBlocked: true,
      },
    });

    notifyUserUpdated(id, updated);

    res.json({
      success: true,
      message: updated.isVerified ? "تم تفعيل وتأكيد حساب العميل بنجاح" : "تم إلغاء تفعيل حساب العميل",
      user: updated,
    });
  } catch (error) {
    console.error("Toggle user verify error:", error);
    res.status(500).json({ error: "فشل تعديل حالة تفعيل العميل" });
  }
});

// شحن أو تعديل رصيد المحفظة أو نقاط الولاء أو ملاحظات/حظر طالب من لوحة الإدارة
router.put("/users/:id/wallet", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { walletBalance, loyaltyPoints, isBlocked, restaurantNotes } = req.body;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        walletBalance: walletBalance !== undefined ? Math.max(0, parseFloat(walletBalance) || 0) : undefined,
        loyaltyPoints: loyaltyPoints !== undefined ? Math.max(0, parseInt(loyaltyPoints) || 0) : undefined,
        isBlocked: isBlocked !== undefined ? Boolean(isBlocked) : undefined,
        restaurantNotes: restaurantNotes !== undefined ? (restaurantNotes ? String(restaurantNotes).trim() : null) : undefined,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        loyaltyPoints: true,
        walletBalance: true,
        isBlocked: true,
        restaurantNotes: true,
      },
    });

    notifyUserUpdated(id, updated);

    res.json({ success: true, user: updated });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث بيانات ومحفظة العميل" });
  }
});

// 7. إعادة تعيين كلمة مرور طالب مباشرة من لوحة الأدمن
router.put("/users/:id/reset-password", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { newPassword } = req.body;

    if (!newPassword || String(newPassword).length < 6) {
      res.status(400).json({ error: "كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام" });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = await prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    await revokeTokensForPrincipal(`user_${id}`);

    res.json({ success: true, message: `تم تعيين كلمة المرور الجديدة للعميل (${user.name}) بنجاح` });
  } catch (error) {
    console.error("Admin reset user password error:", error);
    res.status(500).json({ error: "فشل تعيين كلمة المرور للعميل" });
  }
});

// 15.1 جلب جميع كباتن التوصيل مع نطاق المطاعم المعتمدة لكل منهم
router.get("/drivers", async (_req: AuthRequest, res: Response) => {
  try {
    const drivers = await prisma.deliveryDriver.findMany({
      include: {
        branch: { select: { id: true, name: true, logoUrl: true } },
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const branches = await prisma.branch.findMany({
      select: { id: true, name: true, logoUrl: true },
    });
    const branchMap = new Map(branches.map(b => [b.id, b]));

    const enrichedDrivers = await Promise.all(
      drivers.map(async (d) => {
        const config = await getDriverBranchConfig(d.id, d.branchId);
        const servedBranches = config.isAllBranches
          ? branches
          : config.branchIds.map(bId => branchMap.get(bId) || { id: bId, name: "فرع محذوف", logoUrl: null });

        return {
          id: d.id,
          name: d.name,
          phone: d.phone,
          username: d.username,
          isActive: d.isActive,
          createdAt: d.createdAt,
          primaryBranch: d.branch,
          isAllBranches: config.isAllBranches,
          branchIds: config.isAllBranches ? branches.map(b => b.id) : config.branchIds,
          servedBranches,
          _count: d._count,
        };
      })
    );

    res.json(enrichedDrivers);
  } catch (error) {
    console.error("Admin get drivers error:", error);
    res.status(500).json({ error: "فشل استرجاع قائمة كباتن التوصيل" });
  }
});

// 15.2 إضافة كابتن توصيل جديد
router.post("/drivers", async (req: AuthRequest, res: Response) => {
  try {
    const { name, phone, username, password, isAllBranches, branchIds, primaryBranchId } = req.body;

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

    let finalBranchId = primaryBranchId;
    if (!finalBranchId) {
      if (Array.isArray(branchIds) && branchIds.length > 0) {
        finalBranchId = branchIds[0];
      } else {
        const firstBranch = await prisma.branch.findFirst({ select: { id: true } });
        finalBranchId = firstBranch?.id;
      }
    }

    if (!finalBranchId) {
      res.status(400).json({ error: "يجب وجود فرع واحد على الأقل مسجل في المنظومة لربط الطيار به" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const driver = await prisma.deliveryDriver.create({
      data: {
        branchId: finalBranchId,
        name: name.trim(),
        phone: phone.trim(),
        username: username.trim(),
        password: hashedPassword,
        isActive: true,
      },
      include: {
        branch: { select: { id: true, name: true, logoUrl: true } },
      },
    });

    const isAll = Boolean(isAllBranches);
    const selectedBranchIds = isAll ? [] : (Array.isArray(branchIds) ? branchIds : [finalBranchId]);

    const config = await setDriverBranchConfig(driver.id, {
      isAllBranches: isAll,
      branchIds: selectedBranchIds,
    });

    const { password: _createdPwd, ...safeCreatedDriver } = driver;
    res.status(201).json({
      success: true,
      message: "تمت إضافة كابتن التوصيل بنجاح ✅",
      driver: {
        ...safeCreatedDriver,
        isAllBranches: config.isAllBranches,
        branchIds: config.branchIds,
      },
    });
  } catch (error) {
    console.error("Admin create driver error:", error);
    res.status(500).json({ error: "فشل إضافة كابتن التوصيل" });
  }
});

// 15.3 تعديل بيانات ونطاق عمل كابتن التوصيل
router.put("/drivers/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, phone, username, password, isActive, isAllBranches, branchIds } = req.body;

    const driver = await prisma.deliveryDriver.findUnique({ where: { id } });
    if (!driver) {
      res.status(404).json({ error: "كابتن التوصيل غير موجود" });
      return;
    }

    const updateData: any = {};
    if (name) updateData.name = name.trim();
    if (phone) updateData.phone = phone.trim();
    if (username && username.trim() !== driver.username) {
      const existing = await prisma.deliveryDriver.findUnique({ where: { username: username.trim() } });
      if (existing) {
        res.status(400).json({ error: "اسم المستخدم الجديد مسجل مسبقاً لطيار آخر" });
        return;
      }
      updateData.username = username.trim();
    }
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    const hasPasswordChange = Boolean(password && password.trim());
    if (hasPasswordChange) {
      updateData.password = await bcrypt.hash(password.trim(), 10);
    }

    const updated = await prisma.deliveryDriver.update({
      where: { id },
      data: updateData,
      include: {
        branch: { select: { id: true, name: true, logoUrl: true } },
        _count: { select: { orders: true } },
      },
    });

    if (hasPasswordChange || updateData.isActive === false) {
      await revokeTokensForPrincipal(`driver_${id}`);
    }

    let config = await getDriverBranchConfig(id, updated.branchId);
    if (isAllBranches !== undefined || branchIds !== undefined) {
      config = await setDriverBranchConfig(id, {
        isAllBranches: isAllBranches !== undefined ? Boolean(isAllBranches) : config.isAllBranches,
        branchIds: Array.isArray(branchIds) ? branchIds : config.branchIds,
      });
    }

    const { password: _updatedPwd, ...safeUpdatedDriver } = updated;
    res.json({
      success: true,
      message: "تم تعديل بيانات كابتن التوصيل بنجاح ✅",
      driver: {
        ...safeUpdatedDriver,
        isAllBranches: config.isAllBranches,
        branchIds: config.branchIds,
      },
    });
  } catch (error) {
    console.error("Admin update driver error:", error);
    res.status(500).json({ error: "فشل تعديل بيانات كابتن التوصيل" });
  }
});

// 15.4 تفعيل / إيقاف حساب كابتن توصيل سريعاً
router.patch("/drivers/:id/toggle-active", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const driver = await prisma.deliveryDriver.findUnique({ where: { id } });
    if (!driver) {
      res.status(404).json({ error: "كابتن التوصيل غير موجود" });
      return;
    }

    const updated = await prisma.deliveryDriver.update({
      where: { id },
      data: { isActive: !driver.isActive },
    });

    if (!updated.isActive) {
      await revokeTokensForPrincipal(`driver_${id}`);
      notifyDriverForceLogout(id, "تم إيقاف حسابك مؤقتاً من قبل الإدارة");
    }

    res.json({ success: true, isActive: updated.isActive });
  } catch (error) {
    res.status(500).json({ error: "فشل تغيير حالة الطيار" });
  }
});

// 15.5 حذف كابتن توصيل
router.delete("/drivers/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.deliveryDriver.delete({ where: { id } });
    await deleteDriverBranchConfig(id);
    await revokeTokensForPrincipal(`driver_${id}`);
    notifyDriverForceLogout(id, "تم حذف حساب كابتن التوصيل من المنصة");

    res.json({ success: true, message: "تم حذف كابتن التوصيل بنجاح ✅" });
  } catch (error) {
    console.error("Admin delete driver error:", error);
    res.status(500).json({ error: "فشل حذف كابتن التوصيل" });
  }
});

// 16. قسم الحسابات والمالية الشامل (Financial & Shifts Accounting)
router.get("/finance/report", async (req: AuthRequest, res: Response) => {
  try {
    const { branchId, startDate, endDate, shiftMode, shiftDate } = req.query;

    let start: Date;
    let end: Date;

    if (shiftMode === "SHIFT" && shiftDate) {
      let openH = 8, openM = 0;
      let closeH = 23, closeM = 59;
      if (branchId && branchId !== "ALL") {
        const b = await prisma.branch.findUnique({ where: { id: branchId as string } });
        if (b) {
          if (b.openingTime) {
            const [h, m] = b.openingTime.split(":").map(Number);
            if (!isNaN(h)) openH = h;
            if (!isNaN(m)) openM = m;
          }
          if (b.closingTime) {
            const [h, m] = b.closingTime.split(":").map(Number);
            if (!isNaN(h)) closeH = h;
            if (!isNaN(m)) closeM = m;
          }
        }
      }
      start = new Date(`${shiftDate}T${String(openH).padStart(2, "0")}:${String(openM).padStart(2, "0")}:00`);
      if (closeH < openH) {
        const nextDay = new Date(start);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = nextDay.toISOString().split("T")[0];
        end = new Date(`${nextDayStr}T${String(closeH).padStart(2, "0")}:${String(closeM).padStart(2, "0")}:59`);
      } else {
        end = new Date(`${shiftDate}T${String(closeH).padStart(2, "0")}:${String(closeM).padStart(2, "0")}:59`);
      }
    } else {
      if (startDate) {
        const sStr = String(startDate);
        start = sStr.includes("T") ? new Date(sStr) : new Date(`${sStr}T00:00:00`);
      } else {
        start = new Date(new Date().setHours(0, 0, 0, 0));
      }
      if (endDate) {
        const eStr = String(endDate);
        end = eStr.includes("T") ? new Date(eStr) : new Date(`${eStr}T23:59:59.999`);
      } else {
        end = new Date(new Date().setHours(23, 59, 59, 999));
      }
    }

    const whereClause: any = {
      createdAt: {
        gte: start,
        lte: end,
      },
    };

    if (branchId && branchId !== "ALL") {
      whereClause.branchId = branchId as string;
    }

    const [orders, allBranches, allDrivers] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        include: {
          branch: { select: { id: true, name: true, openingTime: true, closingTime: true, phone: true } },
          driver: { select: { id: true, name: true, phone: true, username: true } },
          items: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.branch.findMany({
        select: {
          id: true,
          name: true,
          openingTime: true,
          closingTime: true,
          phone: true,
          isActive: true,
          commissionRate: true,
          subscriptionPlan: true,
          subscriptionPrice: true,
        },
      }),
      prisma.deliveryDriver.findMany({
        select: { id: true, name: true, phone: true, username: true, isActive: true },
      }),
    ]);

    const completedOrders = orders.filter(o => o.status === "COMPLETED");
    const rejectedOrders = orders.filter(o => o.status === "REJECTED");
    const inProgressOrders = orders.filter(o => ["PENDING", "ACCEPTED", "PREPARING", "READY"].includes(o.status));

    const totalGrossSales = completedOrders.reduce((acc, o) => acc + (o.total || 0), 0);
    const totalFoodNet = completedOrders.reduce((acc, o) => acc + (o.subtotal || 0), 0);
    const totalDeliveryFees = completedOrders.reduce((acc, o) => acc + (o.deliveryFee || 0), 0);
    const totalDiscounts = completedOrders.reduce((acc, o) => acc + (o.discount || 0) + (o.walletDiscount || 0), 0);
    const rejectedLostSales = rejectedOrders.reduce((acc, o) => acc + (o.total || 0), 0);

    const paymentBreakdown = {
      CASH: {
        total: completedOrders.filter(o => o.paymentMethod === "CASH").reduce((acc, o) => acc + (o.total || 0), 0),
        count: completedOrders.filter(o => o.paymentMethod === "CASH").length,
        deliveryFees: completedOrders.filter(o => o.paymentMethod === "CASH").reduce((acc, o) => acc + (o.deliveryFee || 0), 0),
      },
      VODAFONE_CASH: {
        total: completedOrders.filter(o => o.paymentMethod === "VODAFONE_CASH").reduce((acc, o) => acc + (o.total || 0), 0),
        count: completedOrders.filter(o => o.paymentMethod === "VODAFONE_CASH").length,
        deliveryFees: completedOrders.filter(o => o.paymentMethod === "VODAFONE_CASH").reduce((acc, o) => acc + (o.deliveryFee || 0), 0),
      },
      INSTAPAY: {
        total: completedOrders.filter(o => o.paymentMethod === "INSTAPAY").reduce((acc, o) => acc + (o.total || 0), 0),
        count: completedOrders.filter(o => o.paymentMethod === "INSTAPAY").length,
        deliveryFees: completedOrders.filter(o => o.paymentMethod === "INSTAPAY").reduce((acc, o) => acc + (o.deliveryFee || 0), 0),
      },
      CARD: {
        total: completedOrders.filter(o => o.paymentMethod === "CARD").reduce((acc, o) => acc + (o.total || 0), 0),
        count: completedOrders.filter(o => o.paymentMethod === "CARD").length,
        deliveryFees: completedOrders.filter(o => o.paymentMethod === "CARD").reduce((acc, o) => acc + (o.deliveryFee || 0), 0),
      },
    };

    const branchBreakdown = allBranches.map(b => {
      const bOrders = orders.filter(o => o.branchId === b.id);
      const bCompleted = bOrders.filter(o => o.status === "COMPLETED");
      const bRejected = bOrders.filter(o => o.status === "REJECTED");
      const grossSales = bCompleted.reduce((acc, o) => acc + (o.total || 0), 0);
      const foodNet = bCompleted.reduce((acc, o) => acc + (o.subtotal || 0), 0);
      const deliveryFees = bCompleted.reduce((acc, o) => acc + (o.deliveryFee || 0), 0);
      const cashSales = bCompleted.filter(o => o.paymentMethod === "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
      const electronicSales = bCompleted.filter(o => o.paymentMethod !== "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
      const commissionRate = Number((b as any).commissionRate || 0);
      const platformCommission = computeCommissionAmount(foodNet, commissionRate);
      const netBranchRevenue = Number(Math.max(0, foodNet - platformCommission).toFixed(2));

      return {
        branchId: b.id,
        branchName: b.name,
        openingTime: b.openingTime,
        closingTime: b.closingTime,
        phone: b.phone,
        subscriptionPlan: (b as any).subscriptionPlan || "FREE",
        subscriptionPrice: Number((b as any).subscriptionPrice || 0),
        commissionRate,
        platformCommission,
        netBranchRevenue,
        totalOrders: bOrders.length,
        completedCount: bCompleted.length,
        rejectedCount: bRejected.length,
        grossSales,
        foodNet,
        deliveryFees,
        cashSales,
        electronicSales,
      };
    }).sort((a, b) => b.grossSales - a.grossSales);

    const totalPlatformCommission = Number(
      branchBreakdown.reduce((sum, b) => sum + (b.platformCommission || 0), 0).toFixed(2)
    );

    const driversBreakdown = allDrivers.map(d => {
      const dOrders = orders.filter(o => o.driverId === d.id);
      const dCompleted = dOrders.filter(o => o.status === "COMPLETED");
      const totalOrdersValue = dCompleted.reduce((acc, o) => acc + (o.total || 0), 0);
      const cashCollectedInHand = dCompleted.filter(o => o.paymentMethod === "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
      const electronicOrdersValue = dCompleted.filter(o => o.paymentMethod !== "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
      const totalDeliveryFeesEarned = dCompleted.reduce((acc, o) => acc + (o.deliveryFee || 0), 0);
      const netCashToDeliver = cashCollectedInHand - totalDeliveryFeesEarned;

      return {
        driverId: d.id,
        driverName: d.name,
        driverPhone: d.phone,
        driverUsername: d.username,
        isActive: d.isActive,
        totalAssignedOrders: dOrders.length,
        deliveredOrdersCount: dCompleted.length,
        totalOrdersValue,
        cashCollectedInHand,
        electronicOrdersValue,
        totalDeliveryFeesEarned,
        netCashToDeliver,
        orders: dOrders.map(o => ({
          id: o.id,
          orderNumber: o.orderNumber,
          branchName: o.branch?.name || "مطعم غير محدد",
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          addressText: o.addressText,
          deliveryZoneName: o.deliveryZoneName,
          paymentMethod: o.paymentMethod,
          total: o.total,
          deliveryFee: o.deliveryFee,
          status: o.status,
          createdAt: o.createdAt,
          completedAt: o.completedAt,
        })),
      };
    }).sort((a, b) => b.deliveredOrdersCount - a.deliveredOrdersCount);

    const itemCounts: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const o of completedOrders) {
      for (const item of o.items) {
        if (!itemCounts[item.itemName]) {
          itemCounts[item.itemName] = { name: item.itemName, qty: 0, revenue: 0 };
        }
        itemCounts[item.itemName].qty += item.quantity;
        itemCounts[item.itemName].revenue += item.totalPrice;
      }
    }
    const topItems = Object.values(itemCounts).sort((a, b) => b.qty - a.qty).slice(0, 10);

    res.json({
      success: true,
      timeframe: {
        start: start.toISOString(),
        end: end.toISOString(),
        shiftMode: shiftMode || "CUSTOM",
        shiftDate: shiftDate || null,
        branchId: branchId || "ALL",
      },
      summary: {
        totalOrdersCount: orders.length,
        completedOrdersCount: completedOrders.length,
        rejectedOrdersCount: rejectedOrders.length,
        inProgressOrdersCount: inProgressOrders.length,
        totalGrossSales,
        totalFoodNet,
        totalDeliveryFees,
        totalDiscounts,
        rejectedLostSales,
        totalPlatformCommission,
      },
      paymentBreakdown,
      branchBreakdown,
      driversBreakdown,
      topItems,
      orders: orders.map(o => ({
        id: o.id,
        orderNumber: o.orderNumber,
        branchId: o.branchId,
        branchName: o.branch?.name || "مطعم غير محدد",
        driverId: o.driverId,
        driverName: o.driver?.name || null,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        addressText: o.addressText,
        deliveryZoneName: o.deliveryZoneName,
        paymentMethod: o.paymentMethod,
        subtotal: o.subtotal,
        deliveryFee: o.deliveryFee,
        discount: o.discount + o.walletDiscount,
        total: o.total,
        status: o.status,
        createdAt: o.createdAt,
        completedAt: o.completedAt,
        itemsCount: o.items.reduce((acc, it) => acc + it.quantity, 0),
      })),
    });
  } catch (error) {
    console.error("Admin finance report error:", error);
    res.status(500).json({ error: "فشل توليد التقرير المالي وحسابات الشيفتات" });
  }
});

// تصدير التقارير المالية والشيفتات مباشرة كملف إكسل عبر السيرفر
router.get("/finance/export-excel", async (req: AuthRequest, res: Response) => {
  try {
    const { branchId, startDate, endDate, shiftMode, shiftDate, type = "shifts" } = req.query;

    let start: Date;
    let end: Date;

    if (shiftMode === "SHIFT" && shiftDate) {
      let openH = 8, openM = 0;
      let closeH = 23, closeM = 59;
      if (branchId && branchId !== "ALL") {
        const b = await prisma.branch.findUnique({ where: { id: branchId as string } });
        if (b) {
          if (b.openingTime) {
            const [h, m] = b.openingTime.split(":").map(Number);
            if (!isNaN(h)) openH = h;
            if (!isNaN(m)) openM = m;
          }
          if (b.closingTime) {
            const [h, m] = b.closingTime.split(":").map(Number);
            if (!isNaN(h)) closeH = h;
            if (!isNaN(m)) closeM = m;
          }
        }
      }
      start = new Date(`${shiftDate}T${String(openH).padStart(2, "0")}:${String(openM).padStart(2, "0")}:00`);
      if (closeH < openH) {
        const nextDay = new Date(start);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = nextDay.toISOString().split("T")[0];
        end = new Date(`${nextDayStr}T${String(closeH).padStart(2, "0")}:${String(closeM).padStart(2, "0")}:59`);
      } else {
        end = new Date(`${shiftDate}T${String(closeH).padStart(2, "0")}:${String(closeM).padStart(2, "0")}:59`);
      }
    } else {
      if (startDate) {
        const sStr = String(startDate);
        start = sStr.includes("T") ? new Date(sStr) : new Date(`${sStr}T00:00:00`);
      } else {
        start = new Date(new Date().setHours(0, 0, 0, 0));
      }
      if (endDate) {
        const eStr = String(endDate);
        end = eStr.includes("T") ? new Date(eStr) : new Date(`${eStr}T23:59:59.999`);
      } else {
        end = new Date(new Date().setHours(23, 59, 59, 999));
      }
    }

    const whereClause: any = {
      createdAt: {
        gte: start,
        lte: end,
      },
    };

    if (branchId && branchId !== "ALL") {
      whereClause.branchId = branchId as string;
    }

    const [orders, allBranches, allDrivers] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        include: {
          branch: { select: { id: true, name: true, openingTime: true, closingTime: true, phone: true } },
          driver: { select: { id: true, name: true, phone: true, username: true } },
          items: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.branch.findMany({
        select: {
          id: true,
          name: true,
          openingTime: true,
          closingTime: true,
          phone: true,
          isActive: true,
          commissionRate: true,
          subscriptionPlan: true,
          subscriptionPrice: true,
        },
      }),
      prisma.deliveryDriver.findMany({
        select: { id: true, name: true, phone: true, username: true, isActive: true },
      }),
    ]);

    const dateTag = new Date().toISOString().split("T")[0];
    let rows: (string | number)[][] = [];
    let filename = `تقرير_${dateTag}`;

    if (type === "shifts") {
      filename = `تقرير_شيفتات_ومبيعات_الفروع_${dateTag}`;
      rows = [
        ["تقرير مبيعات وشيفتات فروع UniFood"],
        ["الفترة من", start.toLocaleString("ar-EG"), "إلى", end.toLocaleString("ar-EG")],
        ["نظام الفلترة", shiftMode === "SHIFT" ? "شيفت يومي للفرع" : "فترة مخصصة بالوقت"],
        [],
        [
          "اسم المطعم / الفرع",
          "وقت الفتح",
          "وقت الإغلاق",
          "إجمالي المبيعات (ج.م)",
          "صافي مبيعات الوجبات (ج.م)",
          "رسوم التوصيل (ج.م)",
          "المحصل كاش (ج.م)",
          "المحصل إلكتروني / محافظ (ج.م)",
          "الطلبات المكتملة",
          "الطلبات الملغاة",
          "إجمالي الطلبات",
        ],
      ];

      allBranches.forEach(b => {
        const bOrders = orders.filter(o => o.branchId === b.id);
        const bCompleted = bOrders.filter(o => o.status === "COMPLETED");
        const bRejected = bOrders.filter(o => o.status === "REJECTED");
        const gross = bCompleted.reduce((acc, o) => acc + (o.total || 0), 0);
        const food = bCompleted.reduce((acc, o) => acc + (o.subtotal || 0), 0);
        const deliv = bCompleted.reduce((acc, o) => acc + (o.deliveryFee || 0), 0);
        const cash = bCompleted.filter(o => o.paymentMethod === "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
        const elec = bCompleted.filter(o => o.paymentMethod !== "CASH").reduce((acc, o) => acc + (o.total || 0), 0);

        rows.push([
          b.name,
          b.openingTime || "08:00",
          b.closingTime || "22:00",
          gross.toFixed(2),
          food.toFixed(2),
          deliv.toFixed(2),
          cash.toFixed(2),
          elec.toFixed(2),
          bCompleted.length,
          bRejected.length,
          bOrders.length,
        ]);
      });
    } else if (type === "drivers") {
      filename = `كشف_حساب_الطيارين_والتوصيل_${dateTag}`;
      rows = [
        ["كشف حسابات وتصفية كباتن التوصيل (الطيارين) - UniFood"],
        ["الفترة من", start.toLocaleString("ar-EG"), "إلى", end.toLocaleString("ar-EG")],
        [],
        [
          "اسم كابتن التوصيل",
          "رقم الهاتف",
          "اسم المستخدم",
          "عدد الطلبات المسلمة بنجاح",
          "إجمالي مبالغ الطلبات (ج.م)",
          "الكاش المحصل في يد الطيار (ج.م)",
          "مبالغ الدفع الإلكتروني (ج.م)",
          "إجمالي رسوم التوصيل المستحقة للطيار (أجرة التوصيل)",
          "صافي الحساب (الكاش المطلوب تسليمه للإدارة)",
        ],
      ];

      allDrivers.forEach(d => {
        const dOrders = orders.filter(o => o.driverId === d.id);
        const dCompleted = dOrders.filter(o => o.status === "COMPLETED");
        const totalVal = dCompleted.reduce((acc, o) => acc + (o.total || 0), 0);
        const cashInHand = dCompleted.filter(o => o.paymentMethod === "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
        const elecVal = dCompleted.filter(o => o.paymentMethod !== "CASH").reduce((acc, o) => acc + (o.total || 0), 0);
        const fees = dCompleted.reduce((acc, o) => acc + (o.deliveryFee || 0), 0);
        const net = cashInHand - fees;

        rows.push([
          d.name,
          d.phone,
          d.username,
          dCompleted.length,
          totalVal.toFixed(2),
          cashInHand.toFixed(2),
          elecVal.toFixed(2),
          fees.toFixed(2),
          net.toFixed(2),
        ]);
      });
    } else if (type === "orders") {
      filename = `سجل_طلبات_الفترة_${dateTag}`;
      const pmMap: Record<string, string> = {
        CASH: "كاش",
        VODAFONE_CASH: "فودافون كاش",
        INSTAPAY: "إنستاباي",
        CARD: "فيزا",
      };
      const stMap: Record<string, string> = {
        COMPLETED: "مكتمل",
        REJECTED: "ملغي",
        PENDING: "جديد",
        ACCEPTED: "مقبول",
        PREPARING: "قيد التجهيز",
        READY: "جاهز",
      };

      rows = [
        ["سجل كافة طلبات الفترة - UniFood"],
        ["الفترة من", start.toLocaleString("ar-EG"), "إلى", end.toLocaleString("ar-EG")],
        [],
        [
          "رقم الطلب",
          "المطعم / الفرع",
          "اسم العميل",
          "رقم الهاتف",
          "مكان ومبنى التسليم",
          "طريقة الدفع",
          "قيمة الوجبات (ج.م)",
          "رسوم التوصيل (ج.م)",
          "الخصم (ج.م)",
          "الإجمالي الكلي (ج.م)",
          "حالة الطلب",
          "كابتن التوصيل",
          "وقت إنشاء الطلب",
          "وقت التسليم",
        ],
      ];

      orders.forEach(o => {
        rows.push([
          `#${o.orderNumber}`,
          o.branch?.name || "",
          o.customerName,
          o.customerPhone,
          o.addressText || o.deliveryZoneName || "",
          pmMap[o.paymentMethod] || o.paymentMethod,
          (o.subtotal || 0).toFixed(2),
          (o.deliveryFee || 0).toFixed(2),
          ((o.discount || 0) + (o.walletDiscount || 0)).toFixed(2),
          (o.total || 0).toFixed(2),
          stMap[o.status] || o.status,
          o.driver?.name || "غير مسند",
          new Date(o.createdAt).toLocaleString("ar-EG"),
          o.completedAt ? new Date(o.completedAt).toLocaleString("ar-EG") : "-",
        ]);
      });
    }

    const sanitizeCsvCell = (val: string | number | null | undefined): string => {
      const str = String(val ?? "");
      if (!str || str === "-" || /^-?\d+(\.\d+)?$/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const csvContent = rows
      .map(r => r.map(c => sanitizeCsvCell(c)).join(","))
      .join("\r\n");

    const safeAsciiName = `${type}_${dateTag}.csv`;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${safeAsciiName}"; filename*=UTF-8''${encodeURIComponent(filename)}.csv`);
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    res.send("\uFEFF" + csvContent);
  } catch (error) {
    console.error("Admin finance export-excel error:", error);
    res.status(500).json({ error: "فشل تصدير ملف الإكسل" });
  }
});

export default router;
