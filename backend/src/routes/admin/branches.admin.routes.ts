import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../../prisma.js";
import { generateToken, requireSuperAdmin, AuthRequest, revokeTokensForPrincipal } from "../../middleware/auth.js";
import { 
  notifyBranchStatusChanged,
  notifyBranchesListChanged,
  notifyBranchMenuChanged
} from "../../sockets/socketManager.js";
import { importBulkMenu } from "../../services/menuImport.service.js";
import { parseBranchVerificationSetting } from "../../services/settings.service.js";
import {
  normalizeStoreDisplayMode,
  validateCategoryParentAssignment,
} from "../../services/menuHierarchy.helpers.js";
import { normalizePaymentProofMode } from "../../services/paymentMode.helpers.js";
import { hashSettingsPassword, sanitizeBranchForResponse } from "../../utils/security.helpers.js";
import {
  normalizeSubscriptionPlan,
  normalizeCommissionRate,
  computeSubscriptionStatus,
  calculateRenewedExpiry,
} from "../../services/subscription.helpers.js";

const router = Router();

// تسجيل دخول السوبر أدمن
router.post("/login", async (req: Request, res: Response) => {
  try {
    const identifier = (req.body.phone || req.body.username || "").trim();
    const { password } = req.body;
    if (!identifier || !password) {
      res.status(400).json({ error: "الرجاء إدخال اسم المستخدم وكلمة المرور" });
      return;
    }

    const superAdminCount = await prisma.user.count({ where: { role: "SUPERADMIN" } });
    if (superAdminCount === 0) {
      const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "123456");
      if (initialAdminPassword) {
        const defaultHashedPassword = await bcrypt.hash(initialAdminPassword, 10);
        await prisma.user.create({
          data: {
            name: "المدير العام للنظام",
            phone: process.env.INITIAL_ADMIN_USERNAME || "admin",
            password: defaultHashedPassword,
            role: "SUPERADMIN",
          },
        });
      }
    }

    const admin = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: identifier },
          { phone: identifier.toLowerCase() },
        ],
        role: "SUPERADMIN",
      },
    });

    if (!admin) {
      const branchUser = await prisma.branchUser.findFirst({
        where: {
          username: { equals: identifier, mode: "insensitive" },
        },
        include: { branch: true },
      });

      if (branchUser) {
        if (!branchUser.branch.isActive) {
          res.status(403).json({ error: "هذا المطعم موقوف حالياً من قِبل إدارة المنظومة" });
          return;
        }

        if (branchUser.role === "STAFF") {
          res.status(403).json({ error: "هذا الحساب مخصص فقط لشاشة استقبال الطلبات والكاشير، يرجى تسجيل الدخول بحساب مدير المطعم للوصول للوحة الإدارة." });
          return;
        }

        const isMatch = await bcrypt.compare(password, branchUser.password);
        if (isMatch) {
          const token = generateToken({
            branchUserId: branchUser.id,
            branchId: branchUser.branchId,
            username: branchUser.username,
            role: branchUser.role || "MANAGER",
          }, "365d");

          res.json({
            success: true,
            token,
            user: {
              id: branchUser.id,
              name: `مدير مطعم ${branchUser.branch.name}`,
              phone: branchUser.username,
              role: "BRANCH_MANAGER",
              branchId: branchUser.branchId,
              branchName: branchUser.branch.name,
              branchLogo: branchUser.branch.logoUrl,
            },
            branch: sanitizeBranchForResponse(branchUser.branch),
          });
          return;
        }
      }

      res.status(401).json({ error: "بيانات تسجيل الدخول غير صحيحة" });
      return;
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      res.status(401).json({ error: "بيانات دخول الأدمن غير صحيحة" });
      return;
    }

    const token = generateToken({
      userId: admin.id,
      phone: admin.phone,
      role: admin.role,
    });

    res.json({
      success: true,
      token,
      user: {
        id: admin.id,
        name: admin.name,
        phone: admin.phone,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء تسجيل الدخول" });
  }
});

// جميع المسارات التالية تتطلب صلاحية السوبر أدمن
router.use(requireSuperAdmin);

// استرجاع كافة الفروع مع إعدادات الدفع وبيانات تسجيل الدخول
router.get("/branches", async (_req: AuthRequest, res: Response) => {
  try {
    const branches = await prisma.branch.findMany({
      include: {
        paymentConfig: true,
        deliveryZones: true,
        users: {
          select: { id: true, username: true, role: true, createdAt: true },
        },
        whatsAppAccounts: {
          select: { id: true, name: true, phoneNumber: true, sendOtp: true, sendCustomerOrders: true, isActive: true },
        },
        _count: {
          select: { orders: true, items: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(
      branches.map((b) => ({
        ...b,
        subscriptionStatus: computeSubscriptionStatus(b),
      }))
    );
  } catch (error) {
    console.error("Get branches error:", error);
    res.status(500).json({ error: "فشل استرجاع بيانات الفروع" });
  }
});

// إنشاء فرع جديد
router.post("/branches", async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      phone,
      logoUrl,
      address,
      deliveryFee,
      deliveryRadiusKm,
      latitude,
      longitude,
      deliveryType,
      deliveryZones,
      allowDelivery,
      allowPickup,
      slug,
      username,
      password,
      posUsername,
      posPassword,
      managerUsername,
      managerPassword,
      settingsPassword,
      requireCustomerVerification,
      storeDisplayMode,
      recommenderEnabled,
      supportPhone,
      subscriptionPlan,
      subscriptionPrice,
      commissionRate,
      subscriptionStartsAt,
      subscriptionExpiresAt,
      subscriptionDurationDays,
      subscriptionAutoSuspend,
      subscriptionNotes,
    } = req.body;

    if (!name) {
      res.status(400).json({ error: "اسم الفرع مطلوب" });
      return;
    }

    let formattedSlug: string | null = null;
    if (slug && typeof slug === 'string' && slug.trim()) {
      formattedSlug = slug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '');
      const existingSlug = await prisma.branch.findFirst({
        where: { slug: formattedSlug },
      });
      if (existingSlug) {
        res.status(400).json({ error: "معرف الرابط المباشر (Slug) مستخدم بالفعل لفرع آخر، يرجى اختيار اسم آخر" });
        return;
      }
    }

    const cleanPosUsername = (posUsername || username || "").trim();
    const cleanPosPassword = (posPassword || password || "").trim();
    const cleanManagerUsername = (managerUsername || "").trim();
    const cleanManagerPassword = (managerPassword || "").trim();

    if (cleanPosUsername) {
      const existingUser = await prisma.branchUser.findUnique({
        where: { username: cleanPosUsername },
      });
      if (existingUser) {
        res.status(400).json({ error: "اسم مستخدم الكاشير مسجل بالفعل، اختر اسماً آخر" });
        return;
      }
    }

    if (cleanManagerUsername && cleanManagerUsername.toLowerCase() !== cleanPosUsername.toLowerCase()) {
      const existingMgr = await prisma.branchUser.findUnique({
        where: { username: cleanManagerUsername },
      });
      if (existingMgr) {
        res.status(400).json({ error: "اسم مستخدم مدير المطعم مسجل بالفعل، اختر اسماً آخر" });
        return;
      }
    }

    const parsedExpiresAt =
      subscriptionExpiresAt !== undefined && subscriptionExpiresAt !== null && String(subscriptionExpiresAt).trim()
        ? new Date(subscriptionExpiresAt)
        : subscriptionDurationDays && Number(subscriptionDurationDays) > 0
          ? calculateRenewedExpiry(null, Number(subscriptionDurationDays))
          : null;

    const branch = await prisma.branch.create({
      data: {
        name: name.trim(),
        slug: formattedSlug,
        phone: phone ? phone.trim() : null,
        logoUrl: logoUrl || null,
        address: address ? address.trim() : null,
        deliveryFee: deliveryFee !== undefined ? parseFloat(deliveryFee) : 10.0,
        deliveryRadiusKm: deliveryRadiusKm !== undefined && deliveryRadiusKm !== "" ? parseFloat(deliveryRadiusKm) : 10.0,
        latitude: latitude !== undefined && latitude !== "" ? parseFloat(latitude) : null,
        longitude: longitude !== undefined && longitude !== "" ? parseFloat(longitude) : null,
        deliveryType: deliveryType !== undefined ? String(deliveryType) : 'FIXED',
        deliveryZones: Array.isArray(deliveryZones) && deliveryZones.length > 0 ? {
          create: deliveryZones.map((z: any) => ({
            name: typeof z === 'string' ? z.trim() : (z.name || '').trim(),
            fee: typeof z === 'object' && z.fee !== undefined ? parseFloat(z.fee) || 0 : (deliveryFee ? parseFloat(deliveryFee) : 10),
          })).filter((z: any) => Boolean(z.name)),
        } : undefined,
        allowDelivery: allowDelivery !== undefined ? Boolean(allowDelivery) : true,
        allowPickup: allowPickup !== undefined ? Boolean(allowPickup) : true,
        settingsPassword:
          settingsPassword && String(settingsPassword).trim()
            ? await hashSettingsPassword(String(settingsPassword))
            : null,
        requireCustomerVerification:
          requireCustomerVerification !== undefined
            ? parseBranchVerificationSetting(requireCustomerVerification)
            : null,
        storeDisplayMode: normalizeStoreDisplayMode(storeDisplayMode),
        recommenderEnabled: recommenderEnabled !== undefined ? Boolean(recommenderEnabled) : true,
        supportPhone: supportPhone ? String(supportPhone).trim() : null,
        subscriptionPlan: normalizeSubscriptionPlan(subscriptionPlan),
        subscriptionPrice: subscriptionPrice !== undefined && subscriptionPrice !== "" ? Math.max(0, parseFloat(subscriptionPrice) || 0) : 0,
        commissionRate: commissionRate !== undefined ? normalizeCommissionRate(commissionRate) : 0,
        subscriptionStartsAt:
          subscriptionStartsAt && String(subscriptionStartsAt).trim()
            ? new Date(subscriptionStartsAt)
            : parsedExpiresAt
              ? new Date()
              : null,
        subscriptionExpiresAt: parsedExpiresAt && !isNaN(parsedExpiresAt.getTime()) ? parsedExpiresAt : null,
        subscriptionAutoSuspend: subscriptionAutoSuspend !== undefined ? Boolean(subscriptionAutoSuspend) : true,
        subscriptionNotes: subscriptionNotes ? String(subscriptionNotes).trim() : null,
        isActive: true,
        paymentConfig: {
          create: {
            cashEnabled: true,
            vodafoneCashEnabled: false,
            instapayEnabled: false,
            cardEnabled: false,
          },
        },
      },
      include: {
        paymentConfig: true,
      },
    });

    const createdUsers: any[] = [];

    if (cleanManagerUsername && cleanManagerPassword) {
      const hashedMgrPassword = await bcrypt.hash(cleanManagerPassword, 10);
      const mgrUser = await prisma.branchUser.create({
        data: {
          username: cleanManagerUsername,
          password: hashedMgrPassword,
          branchId: branch.id,
          role: "MANAGER",
        },
        select: { id: true, username: true, role: true, createdAt: true },
      });
      createdUsers.push(mgrUser);
    }

    if (cleanPosUsername && cleanPosPassword && cleanPosUsername.toLowerCase() !== cleanManagerUsername.toLowerCase()) {
      const hashedPosPassword = await bcrypt.hash(cleanPosPassword, 10);
      const posUser = await prisma.branchUser.create({
        data: {
          username: cleanPosUsername,
          password: hashedPosPassword,
          branchId: branch.id,
          role: "STAFF",
        },
        select: { id: true, username: true, role: true, createdAt: true },
      });
      createdUsers.push(posUser);
    }

    res.status(201).json({
      success: true,
      branch: {
        ...branch,
        users: createdUsers,
      },
    });

    notifyBranchesListChanged();

    // إطلاق بناء APK تلقائي في الخلفية عبر GitHub Actions بدون تعطيل استجابة إنشاء الفرع
    import("../../services/apkBuilder.service.js")
      .then(({ triggerBranchApkBuild }) => triggerBranchApkBuild(branch.id))
      .catch(() => {});
  } catch (error) {
    console.error("Create branch error:", error);
    res.status(500).json({ error: "فشل إنشاء الفرع" });
  }
});

// تشغيل أو إعادة بناء ملف APK مخصص للفرع تلقائياً عبر GitHub Actions
router.post("/branches/:id/build-apk", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { triggerBranchApkBuild } = await import("../../services/apkBuilder.service.js");
    const result = await triggerBranchApkBuild(id);
    if (!result.triggered) {
      res.status(400).json({ error: result.reason || "تعذر تشغيل بناء ملف APK", triggered: false });
      return;
    }
    res.json({ success: true, triggered: true, message: "تم بدء بناء ملف APK تلقائياً عبر GitHub Actions (يستغرق 2–3 دقائق)" });
  } catch (error) {
    console.error("Build branch APK error:", error);
    res.status(500).json({ error: "فشل تشغيل بناء ملف APK" });
  }
});

// تفعيل أو إيقاف الفرع
router.put("/branches/:id/status", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { isActive } = req.body;

    if (isActive === undefined) {
      res.status(400).json({ error: "حالة التفعيل مطلوبة (isActive)" });
      return;
    }

    const updated = await prisma.branch.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
    });

    notifyBranchStatusChanged(id, { isActive: updated.isActive });
    notifyBranchesListChanged();

    res.json({ success: true, branch: sanitizeBranchForResponse(updated) });
  } catch (error) {
    console.error("Update branch status error:", error);
    res.status(500).json({ error: "فشل تحديث حالة الفرع" });
  }
});

// تعديل بيانات الفرع بالكامل
router.put("/branches/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { 
      name, 
      phone, 
      address, 
      deliveryFee, 
      deliveryRadiusKm,
      latitude,
      longitude,
      deliveryType,
      deliveryZones,
      allowDelivery, 
      allowPickup, 
      logoUrl, 
      slug,
      openingTime,
      closingTime,
      workingDays,
      operationalStatus,
      closedUntil,
      closingReason,
      settingsPassword,
      cashbackEnabled,
      cashbackPercentage,
      posUsername,
      posPassword,
      managerUsername,
      managerPassword,
      requireCustomerVerification,
      storeDisplayMode,
      recommenderEnabled,
      supportPhone,
      subscriptionPlan,
      subscriptionPrice,
      commissionRate,
      subscriptionStartsAt,
      subscriptionExpiresAt,
      subscriptionDurationDays,
      subscriptionAutoSuspend,
      subscriptionNotes,
    } = req.body;

    const cleanPosUsername = posUsername?.trim();
    const cleanPosPassword = posPassword?.trim();
    const cleanManagerUsername = managerUsername?.trim();
    const cleanManagerPassword = managerPassword?.trim();

    if (cleanPosUsername) {
      const existingPos = await prisma.branchUser.findFirst({
        where: {
          username: cleanPosUsername,
          NOT: { branchId: id },
        },
      });
      if (existingPos) {
        res.status(400).json({ error: "اسم مستخدم الكاشير مسجل بالفعل لفرع آخر، اختر اسماً مختلفاً" });
        return;
      }
    }

    if (cleanManagerUsername) {
      const existingManager = await prisma.branchUser.findFirst({
        where: {
          username: cleanManagerUsername,
          NOT: { branchId: id },
        },
      });
      if (existingManager) {
        res.status(400).json({ error: "اسم مستخدم مدير المطعم مسجل لفرع آخر، اختر اسماً مختلفاً" });
        return;
      }
    }

    let formattedSlug: string | null | undefined = undefined;
    if (slug !== undefined) {
      if (slug && typeof slug === 'string' && slug.trim()) {
        formattedSlug = slug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '');
        const existingSlug = await prisma.branch.findFirst({
          where: { slug: formattedSlug, id: { not: id } },
        });
        if (existingSlug) {
          res.status(400).json({ error: "معرف الرابط المباشر (Slug) مستخدم بالفعل لفرع آخر، اختر اسماً آخر" });
          return;
        }
      } else {
        formattedSlug = null;
      }
    }

    const updated = await prisma.branch.update({
      where: { id },
      data: {
        name: name ? name.trim() : undefined,
        slug: formattedSlug !== undefined ? formattedSlug : undefined,
        phone: phone !== undefined ? (phone ? phone.trim() : null) : undefined,
        address: address !== undefined ? (address ? address.trim() : null) : undefined,
        logoUrl: logoUrl !== undefined ? (logoUrl ? logoUrl.trim() : null) : undefined,
        deliveryFee: deliveryFee !== undefined ? parseFloat(deliveryFee) : undefined,
        deliveryRadiusKm: deliveryRadiusKm !== undefined && deliveryRadiusKm !== "" ? parseFloat(deliveryRadiusKm) : undefined,
        latitude: latitude !== undefined && latitude !== "" ? parseFloat(latitude) : undefined,
        longitude: longitude !== undefined && longitude !== "" ? parseFloat(longitude) : undefined,
        deliveryType: deliveryType !== undefined ? String(deliveryType) : undefined,
        allowDelivery: allowDelivery !== undefined ? Boolean(allowDelivery) : undefined,
        allowPickup: allowPickup !== undefined ? Boolean(allowPickup) : undefined,
        openingTime: openingTime !== undefined ? (openingTime ? String(openingTime).trim() : null) : undefined,
        closingTime: closingTime !== undefined ? (closingTime ? String(closingTime).trim() : null) : undefined,
        workingDays: workingDays !== undefined ? (workingDays ? String(workingDays).trim() : null) : undefined,
        operationalStatus: operationalStatus !== undefined ? String(operationalStatus).trim() : undefined,
        closedUntil: closedUntil !== undefined ? (closedUntil ? new Date(closedUntil) : null) : undefined,
        closingReason: closingReason !== undefined ? (closingReason ? String(closingReason).trim() : null) : undefined,
        settingsPassword:
          settingsPassword !== undefined
            ? settingsPassword && String(settingsPassword).trim()
              ? await hashSettingsPassword(String(settingsPassword))
              : null
            : undefined,
        cashbackEnabled: cashbackEnabled !== undefined ? Boolean(cashbackEnabled) : undefined,
        cashbackPercentage: cashbackPercentage !== undefined ? Math.max(0, Math.min(100, parseFloat(cashbackPercentage) || 0)) : undefined,
        requireCustomerVerification:
          requireCustomerVerification !== undefined
            ? parseBranchVerificationSetting(requireCustomerVerification)
            : undefined,
        storeDisplayMode:
          storeDisplayMode !== undefined ? normalizeStoreDisplayMode(storeDisplayMode) : undefined,
        recommenderEnabled:
          recommenderEnabled !== undefined ? Boolean(recommenderEnabled) : undefined,
        supportPhone:
          supportPhone !== undefined ? (supportPhone ? String(supportPhone).trim() : null) : undefined,
        subscriptionPlan:
          subscriptionPlan !== undefined ? normalizeSubscriptionPlan(subscriptionPlan) : undefined,
        subscriptionPrice:
          subscriptionPrice !== undefined && subscriptionPrice !== ""
            ? Math.max(0, parseFloat(subscriptionPrice) || 0)
            : undefined,
        commissionRate:
          commissionRate !== undefined ? normalizeCommissionRate(commissionRate) : undefined,
        subscriptionStartsAt:
          subscriptionStartsAt !== undefined
            ? (subscriptionStartsAt ? new Date(subscriptionStartsAt) : null)
            : undefined,
        subscriptionExpiresAt:
          subscriptionDurationDays && Number(subscriptionDurationDays) > 0
            ? calculateRenewedExpiry(null, Number(subscriptionDurationDays))
            : subscriptionExpiresAt !== undefined
              ? (subscriptionExpiresAt ? new Date(subscriptionExpiresAt) : null)
              : undefined,
        ...(subscriptionExpiresAt || (subscriptionDurationDays && Number(subscriptionDurationDays) > 0)
          ? { subscriptionReminderSentAt: null }
          : {}),
        subscriptionAutoSuspend:
          subscriptionAutoSuspend !== undefined ? Boolean(subscriptionAutoSuspend) : undefined,
        subscriptionNotes:
          subscriptionNotes !== undefined ? (subscriptionNotes ? String(subscriptionNotes).trim() : null) : undefined,
      },
      include: {
        deliveryZones: true,
      },
    });

    if (deliveryZones && Array.isArray(deliveryZones)) {
      await prisma.branchDeliveryZone.deleteMany({ where: { branchId: id } });
      if (deliveryZones.length > 0) {
        await prisma.branchDeliveryZone.createMany({
          data: deliveryZones.map((z: any) => ({
            branchId: id,
            name: typeof z === 'string' ? z.trim() : (z.name || '').trim(),
            fee: typeof z === 'object' && z.fee !== undefined ? parseFloat(z.fee) || 0 : (deliveryFee ? parseFloat(deliveryFee) : 10),
          })).filter(z => Boolean(z.name)),
        });
      }
    }

    if (cleanPosUsername) {
      const existingStaff = await prisma.branchUser.findFirst({
        where: { branchId: id, role: "STAFF" },
      });
      if (existingStaff) {
        const updateData: any = { username: cleanPosUsername, role: "STAFF" };
        if (cleanPosPassword) {
          updateData.password = await bcrypt.hash(cleanPosPassword, 10);
        }
        await prisma.branchUser.update({
          where: { id: existingStaff.id },
          data: updateData,
        });
        if (cleanPosPassword) {
          await revokeTokensForPrincipal(`branch_user_${existingStaff.id}`);
        }
      } else if (cleanPosPassword) {
        const hashed = await bcrypt.hash(cleanPosPassword, 10);
        await prisma.branchUser.create({
          data: {
            username: cleanPosUsername,
            password: hashed,
            branchId: id,
            role: "STAFF",
          },
        });
      }
    }

    if (cleanManagerUsername) {
      const managerUser = await prisma.branchUser.findFirst({
        where: { branchId: id, role: "MANAGER" },
      });
      if (managerUser) {
        const updateData: any = { username: cleanManagerUsername, role: "MANAGER" };
        if (cleanManagerPassword) {
          updateData.password = await bcrypt.hash(cleanManagerPassword, 10);
        }
        await prisma.branchUser.update({
          where: { id: managerUser.id },
          data: updateData,
        });
        if (cleanManagerPassword) {
          await revokeTokensForPrincipal(`branch_user_${managerUser.id}`);
        }
      } else if (cleanManagerPassword) {
        const hashed = await bcrypt.hash(cleanManagerPassword, 10);
        await prisma.branchUser.create({
          data: {
            username: cleanManagerUsername,
            password: hashed,
            branchId: id,
            role: "MANAGER",
          },
        });
      }
    }

    notifyBranchStatusChanged(id, updated);
    notifyBranchesListChanged();

    res.json({
      success: true,
      branch: {
        ...sanitizeBranchForResponse(updated),
        subscriptionStatus: computeSubscriptionStatus(updated),
      },
    });
  } catch (error) {
    console.error("Update branch details error:", error);
    res.status(500).json({ error: "فشل تحديث بيانات الفرع" });
  }
});

// تجديد أو تمديد اشتراك متجر من لوحة التحكم الرئيسية
router.post("/branches/:id/renew-subscription", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const {
      durationDays,
      expiresAt,
      subscriptionPlan,
      subscriptionPrice,
      commissionRate,
      reactivate = true,
      notes,
    } = req.body;

    const existing = await prisma.branch.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "المتجر غير موجود" });
      return;
    }

    let nextExpiresAt: Date | null = null;
    if (expiresAt === null || expiresAt === "UNLIMITED" || expiresAt === "") {
      if (durationDays && Number(durationDays) > 0) {
        nextExpiresAt = calculateRenewedExpiry(existing.subscriptionExpiresAt, Number(durationDays));
      } else {
        nextExpiresAt = null;
      }
    } else if (expiresAt) {
      const parsed = new Date(expiresAt);
      if (isNaN(parsed.getTime())) {
        res.status(400).json({ error: "تاريخ انتهاء الاشتراك غير صالح" });
        return;
      }
      nextExpiresAt = parsed;
    } else {
      nextExpiresAt = calculateRenewedExpiry(existing.subscriptionExpiresAt, Number(durationDays) || 30);
    }

    const updateData: any = {
      subscriptionStartsAt: existing.subscriptionStartsAt || new Date(),
      subscriptionExpiresAt: nextExpiresAt,
      subscriptionReminderSentAt: null,
      ...(subscriptionPlan !== undefined ? { subscriptionPlan: normalizeSubscriptionPlan(subscriptionPlan) } : {}),
      ...(subscriptionPrice !== undefined && subscriptionPrice !== "" ? { subscriptionPrice: Math.max(0, parseFloat(subscriptionPrice) || 0) } : {}),
      ...(commissionRate !== undefined ? { commissionRate: normalizeCommissionRate(commissionRate) } : {}),
      ...(notes !== undefined ? { subscriptionNotes: notes ? String(notes).trim() : null } : {}),
    };

    if (reactivate) {
      updateData.isActive = true;
      if (existing.operationalStatus === "CLOSED" && existing.closingReason?.includes("انتهى اشتراك")) {
        updateData.operationalStatus = "OPEN";
        updateData.closingReason = null;
      }
    }

    const updated = await prisma.branch.update({
      where: { id },
      data: updateData,
      include: {
        paymentConfig: true,
        deliveryZones: true,
      },
    });

    notifyBranchStatusChanged(id, updated);
    notifyBranchesListChanged();

    res.json({
      success: true,
      message: "تم تجديد وتحديث اشتراك المتجر بنجاح",
      branch: {
        ...sanitizeBranchForResponse(updated),
        subscriptionStatus: computeSubscriptionStatus(updated),
      },
    });
  } catch (error) {
    console.error("Renew branch subscription error:", error);
    res.status(500).json({ error: "فشل تجديد اشتراك المتجر" });
  }
});

// حذف الفرع
router.delete("/branches/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const activeOrders = await prisma.order.count({
      where: {
        branchId: id,
        status: { in: ["PENDING", "ACCEPTED", "PREPARING", "READY"] },
      },
    });

    if (activeOrders > 0) {
      res.status(400).json({ 
        error: "لا يمكن حذف الفرع لوجود طلبات قيد التحضير حالياً. يرجى إيقاف الفرع أولاً أو إنهاء الطلبات." 
      });
      return;
    }

    await prisma.$transaction([
      prisma.orderItem.deleteMany({
        where: { order: { branchId: id } },
      }),
      prisma.order.deleteMany({
        where: { branchId: id },
      }),
      prisma.user.deleteMany({
        where: { branchId: id, role: "CUSTOMER" },
      }),
      prisma.branch.delete({
        where: { id },
      }),
    ]);

    notifyBranchStatusChanged(id, { isDeleted: true, isActive: false });
    notifyBranchesListChanged();

    res.json({ success: true, message: "تم حذف الفرع بنجاح" });
  } catch (error) {
    console.error("Delete branch error:", error);
    res.status(500).json({ error: "فشل حذف الفرع" });
  }
});

// إنشاء أو تحديث حسابات الفرع
router.post("/branches/:id/credentials", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { 
      posUsername, 
      posPassword, 
      managerUsername, 
      managerPassword, 
      username, 
      password, 
      settingsPassword 
    } = req.body;

    if (settingsPassword !== undefined) {
      await prisma.branch.update({
        where: { id },
        data: {
          settingsPassword:
          settingsPassword && String(settingsPassword).trim()
            ? await hashSettingsPassword(String(settingsPassword))
            : null,
        },
      });
    }

    const finalPosUsername = (posUsername || username)?.trim();
    const finalPosPassword = (posPassword || password)?.trim();

    if (finalPosUsername) {
      const existingPos = await prisma.branchUser.findFirst({
        where: {
          username: finalPosUsername,
          NOT: { branchId: id },
        },
      });
      if (existingPos) {
        res.status(400).json({ error: "اسم مستخدم الكاشير مسجل بالفعل لفرع آخر، اختر اسماً مختلفاً" });
        return;
      }

      const existingStaff = await prisma.branchUser.findFirst({
        where: { branchId: id, role: "STAFF" },
      }) || await prisma.branchUser.findFirst({
        where: { branchId: id },
      });

      if (existingStaff) {
        const updateData: any = { username: finalPosUsername, role: "STAFF" };
        if (finalPosPassword) {
          updateData.password = await bcrypt.hash(finalPosPassword, 10);
        }
        await prisma.branchUser.update({
          where: { id: existingStaff.id },
          data: updateData,
        });
        if (finalPosPassword) {
          await revokeTokensForPrincipal(`branch_user_${existingStaff.id}`);
        }
      } else if (finalPosPassword) {
        const hashed = await bcrypt.hash(finalPosPassword, 10);
        await prisma.branchUser.create({
          data: {
            username: finalPosUsername,
            password: hashed,
            branchId: id,
            role: "STAFF",
          },
        });
      }
    }

    const cleanManagerUsername = managerUsername?.trim();
    const cleanManagerPassword = managerPassword?.trim();

    if (cleanManagerUsername) {
      const existingManager = await prisma.branchUser.findFirst({
        where: {
          username: cleanManagerUsername,
          NOT: { branchId: id },
        },
      });
      if (existingManager) {
        res.status(400).json({ error: "اسم مستخدم مدير المطعم مسجل لفرع آخر، اختر اسماً مختلفاً" });
        return;
      }

      const managerUser = await prisma.branchUser.findFirst({
        where: { branchId: id, role: "MANAGER" },
      });

      if (managerUser) {
        const updateData: any = { username: cleanManagerUsername, role: "MANAGER" };
        if (cleanManagerPassword) {
          updateData.password = await bcrypt.hash(cleanManagerPassword, 10);
        }
        await prisma.branchUser.update({
          where: { id: managerUser.id },
          data: updateData,
        });
        if (cleanManagerPassword) {
          await revokeTokensForPrincipal(`branch_user_${managerUser.id}`);
        }
      } else if (cleanManagerPassword) {
        const hashed = await bcrypt.hash(cleanManagerPassword, 10);
        await prisma.branchUser.create({
          data: {
            username: cleanManagerUsername,
            password: hashed,
            branchId: id,
            role: "MANAGER",
          },
        });
      }
    }

    const updatedUsers = await prisma.branchUser.findMany({
      where: { branchId: id },
      select: { id: true, username: true, role: true, createdAt: true },
    });

    res.json({ success: true, users: updatedUsers, message: "تم تحديث بيانات دخول الفرع بنجاح" });
  } catch (error) {
    console.error("Set credentials error:", error);
    res.status(500).json({ error: "فشل حفظ بيانات دخول الفرع" });
  }
});

// استيراد منيو كامل مجمع لفرع محدد من لوحة الإدارة
router.post("/branches/:id/menu/import-bulk", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.id as string;
    const { items, replaceExisting } = req.body;

    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) {
      res.status(404).json({ error: "المطعم غير موجود" });
      return;
    }

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "لا توجد أصناف صالحة للاستيراد في الملف" });
      return;
    }

    const result = await importBulkMenu(branchId, items, {
      replaceExisting: Boolean(replaceExisting),
    });

    res.json(result);
  } catch (error: any) {
    console.error("Admin bulk menu import error:", error);
    res.status(500).json({ error: error?.message || "فشل استيراد المنيو" });
  }
});

// جلب منيو فرع كامل لغرض الترتيب والإدارة من لوحة التحكم
router.get("/branches/:id/menu", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.id as string;
    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) {
      res.status(404).json({ error: "المطعم غير موجود" });
      return;
    }

    const categories = await prisma.menuCategory.findMany({
      where: { branchId },
      include: {
        items: {
          orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
          include: { sizes: true },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    });

    res.json({ branch, categories });
  } catch (error) {
    console.error("Admin get branch menu error:", error);
    res.status(500).json({ error: "فشل جلب منيو المطعم" });
  }
});

// إعادة ترتيب عرض الأقسام والأصناف لفرع محدد من لوحة الإدارة
router.put("/branches/:id/menu/reorder", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.id as string;
    const { categoryIds, itemsByCategory } = req.body as {
      categoryIds?: string[];
      itemsByCategory?: Record<string, string[]>;
    };

    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) {
      res.status(404).json({ error: "المطعم غير موجود" });
      return;
    }

    await prisma.$transaction(async (tx) => {
      if (Array.isArray(categoryIds) && categoryIds.length > 0) {
        for (let idx = 0; idx < categoryIds.length; idx++) {
          await tx.menuCategory.updateMany({
            where: { id: String(categoryIds[idx]), branchId },
            data: { displayOrder: idx },
          });
        }
      }

      if (itemsByCategory && typeof itemsByCategory === "object") {
        const validCategories = await tx.menuCategory.findMany({
          where: { branchId },
          select: { id: true },
        });
        const validCatSet = new Set(validCategories.map((c) => c.id));

        for (const [catId, itemIds] of Object.entries(itemsByCategory)) {
          if (!Array.isArray(itemIds)) continue;
          const isValidTargetCat = validCatSet.has(catId);
          for (let idx = 0; idx < itemIds.length; idx++) {
            await tx.menuItem.updateMany({
              where: { id: String(itemIds[idx]), branchId },
              data: {
                displayOrder: idx,
                ...(isValidTargetCat ? { categoryId: catId } : {}),
              },
            });
          }
        }
      }
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true });
  } catch (error) {
    console.error("Admin reorder branch menu error:", error);
    res.status(500).json({ error: "فشل حفظ ترتيب المنيو" });
  }
});

// تعديل قسم منيو محدد لفرع معين (الاسم، صورة الكارت، القسم الرئيسي، أو حالة العروض) من لوحة الإدارة
router.put("/branches/:id/categories/:categoryId", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.id as string;
    const categoryId = req.params.categoryId as string;
    const { name, parentId, imageUrl, isDealsCategory } = req.body;

    const existing = await prisma.menuCategory.findFirst({
      where: { id: categoryId, branchId },
    });
    if (!existing) {
      res.status(404).json({ error: "القسم غير موجود أو لا يتبع هذا المتجر" });
      return;
    }

    let normalizedParentId: string | null | undefined = undefined;
    if (parentId !== undefined) {
      const branchCategories = await prisma.menuCategory.findMany({
        where: { branchId },
        select: { id: true, parentId: true },
      });
      const check = validateCategoryParentAssignment(categoryId, parentId, branchCategories);
      if (!check.valid) {
        res.status(400).json({ error: check.error || "القسم الرئيسي غير صالح" });
        return;
      }
      normalizedParentId = check.normalizedParentId;
    }

    const trimmedName = typeof name === "string" && name.trim() ? name.trim() : undefined;
    const updated = await prisma.menuCategory.update({
      where: { id: categoryId },
      data: {
        ...(trimmedName !== undefined ? { name: trimmedName } : {}),
        ...(normalizedParentId !== undefined ? { parentId: normalizedParentId } : {}),
        ...(imageUrl !== undefined ? { imageUrl: imageUrl ? String(imageUrl).trim() : null } : {}),
        ...(isDealsCategory !== undefined ? { isDealsCategory: Boolean(isDealsCategory) } : {}),
      },
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true, category: updated });
  } catch (error) {
    console.error("Admin update branch category error:", error);
    res.status(500).json({ error: "فشل تحديث بيانات القسم" });
  }
});

// ضبط وتخصيص طرق الدفع المتاحة لكل فرع
router.put("/branches/:id/payment-methods", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const {
      vodafoneCashEnabled,
      vodafoneCashNumber,
      instapayEnabled,
      instapayHandle,
      cardEnabled,
      requirePaymentProof,
      paymentProofMode,
    } = req.body;

    const hasModeUpdate = paymentProofMode !== undefined || requirePaymentProof !== undefined;
    const resolvedProofMode = hasModeUpdate
      ? normalizePaymentProofMode(paymentProofMode, requirePaymentProof)
      : undefined;
    const resolvedRequireProof =
      resolvedProofMode !== undefined ? resolvedProofMode === "BEFORE_ORDER" : undefined;

    const updatedConfig = await prisma.branchPaymentConfig.upsert({
      where: { branchId: id },
      update: {
        cashEnabled: true,
        adminVodafoneAllowed: vodafoneCashEnabled !== undefined ? Boolean(vodafoneCashEnabled) : undefined,
        vodafoneCashEnabled: vodafoneCashEnabled !== undefined ? Boolean(vodafoneCashEnabled) : undefined,
        vodafoneCashNumber: vodafoneCashNumber !== undefined ? vodafoneCashNumber : undefined,
        adminInstapayAllowed: instapayEnabled !== undefined ? Boolean(instapayEnabled) : undefined,
        instapayEnabled: instapayEnabled !== undefined ? Boolean(instapayEnabled) : undefined,
        instapayHandle: instapayHandle !== undefined ? instapayHandle : undefined,
        cardEnabled: cardEnabled !== undefined ? Boolean(cardEnabled) : undefined,
        requirePaymentProof: resolvedRequireProof as any,
        paymentProofMode: resolvedProofMode as any,
      },
      create: {
        branchId: id,
        cashEnabled: true,
        adminVodafoneAllowed: vodafoneCashEnabled !== undefined ? Boolean(vodafoneCashEnabled) : false,
        vodafoneCashEnabled: vodafoneCashEnabled !== undefined ? Boolean(vodafoneCashEnabled) : false,
        vodafoneCashNumber: vodafoneCashNumber || null,
        adminInstapayAllowed: instapayEnabled !== undefined ? Boolean(instapayEnabled) : false,
        instapayEnabled: instapayEnabled !== undefined ? Boolean(instapayEnabled) : false,
        instapayHandle: instapayHandle || null,
        cardEnabled: cardEnabled !== undefined ? Boolean(cardEnabled) : false,
        requirePaymentProof: (resolvedRequireProof ?? true) as any,
        paymentProofMode: (resolvedProofMode ?? "BEFORE_ORDER") as any,
      },
    });

    notifyBranchStatusChanged(id, { paymentConfig: updatedConfig });

    res.json({ success: true, paymentConfig: updatedConfig });
  } catch (error) {
    console.error("Update payment methods error:", error);
    res.status(500).json({ error: "فشل تحديث طرق الدفع للفرع" });
  }
});

// استرجاع قائمة العملاء المحظورين لفرع معين
router.get("/branches/:id/blocked-customers", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.id as string;
    const blockedRecords = await prisma.branchBlockedCustomer.findMany({
      where: { branchId, isBlocked: true },
      include: {
        user: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const userIds = blockedRecords.map((b) => b.userId);
    const orderCounts = await prisma.order.groupBy({
      by: ["userId"],
      where: { branchId, userId: { in: userIds } },
      _count: { id: true },
    });

    const countMap = new Map<string, number>();
    for (const oc of orderCounts) {
      countMap.set(oc.userId, oc._count.id);
    }

    res.json({
      success: true,
      blockedCustomers: blockedRecords.map((rec) => ({
        id: rec.id,
        userId: rec.userId,
        name: rec.user.name,
        phone: rec.user.phone,
        notes: rec.notes,
        blockedAt: rec.updatedAt,
        orderCount: countMap.get(rec.userId) || 0,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع العملاء المحظورين للفرع" });
  }
});

// فك حظر عميل لفرع معين من لوحة الإدارة
router.post("/branches/:id/customers/:userId/unblock", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.id as string;
    const userId = req.params.userId as string;

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, phone: true },
    });

    await prisma.branchBlockedCustomer.upsert({
      where: { branchId_userId: { branchId, userId } },
      update: { isBlocked: false },
      create: { branchId, userId, isBlocked: false },
    });

    res.json({
      success: true,
      message: `تم إلغاء حظر العميل "${targetUser?.name || ''}" بنجاح`,
    });
  } catch (error) {
    res.status(500).json({ error: "فشل إلغاء الحظر عن العميل" });
  }
});

export default router;
