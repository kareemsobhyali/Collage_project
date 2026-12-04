import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { exec } from "child_process";
import prisma from "../../prisma.js";
import { generateToken, authenticateBranch, authenticateBranchManager, AuthRequest, revokeTokensForPrincipal } from "../../middleware/auth.js";
import { notifyBranchStatusChanged } from "../../sockets/socketManager.js";
import { normalizeStoreDisplayMode } from "../../services/menuHierarchy.helpers.js";
import { normalizePaymentProofMode } from "../../services/paymentMode.helpers.js";
import { computeSubscriptionStatus } from "../../services/subscription.helpers.js";
import {
  hashSettingsPassword,
  verifySettingsPassword,
  sanitizeBranchForResponse,
  sanitizeSafeHttpUrl,
} from "../../utils/security.helpers.js";

const router = Router();

// 1. تسجيل دخول تطبيق الديسكتوب الخاص بالفرع أو لوحة مدير المطعم
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { username, password, portal } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "اسم المستخدم وكلمة المرور مطلوبان" });
      return;
    }

    const branchUser = await prisma.branchUser.findUnique({
      where: { username: username.trim() },
      include: { branch: true },
    });

    if (!branchUser) {
      res.status(401).json({ error: "بيانات تسجيل الدخول غير صحيحة" });
      return;
    }

    if (!branchUser.branch.isActive) {
      res.status(403).json({ error: "هذا الفرع موقوف حالياً من قِبل إدارة المنظومة" });
      return;
    }

    // التحقق من الفصل بين لوحة مدير المطعم وشاشة استقبال الطلبات
    if (portal === "MANAGER" && branchUser.role === "STAFF") {
      res.status(403).json({ 
        error: "هذا الحساب مخصص فقط لشاشة استقبال الطلبات والكاشير. يرجى استخدام اسم مستخدم وكلمة مرور مدير المطعم للوصول للوحة الإدارة." 
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, branchUser.password);
    if (!isMatch) {
      res.status(401).json({ error: "بيانات تسجيل الدخول غير صحيحة" });
      return;
    }

    const userRole = branchUser.role === "MANAGER" ? "BRANCH_MANAGER" : "BRANCH_STAFF";

    const token = generateToken({
      branchUserId: branchUser.id,
      branchId: branchUser.branchId,
      username: branchUser.username,
      role: branchUser.role || "STAFF",
    }, "365d");

    res.json({
      success: true,
      token,
      user: {
        id: branchUser.id,
        name: branchUser.role === "MANAGER" ? `مدير مطعم ${branchUser.branch.name}` : `استقبال طلبات ${branchUser.branch.name}`,
        phone: branchUser.username,
        role: userRole,
        branchUserRole: branchUser.role || "STAFF",
        branchId: branchUser.branchId,
        branchName: branchUser.branch.name,
        branchLogo: branchUser.branch.logoUrl,
      },
      branch: sanitizeBranchForResponse(branchUser.branch),
    });
  } catch (error) {
    console.error("Branch login error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء تسجيل دخول الفرع" });
  }
});

// المسارات التالية خاصة بالفرع فقط
router.use(authenticateBranch);

// استعلام طابعات الويندوز المتصلة بالجهاز
router.get("/system-printers", async (_req: AuthRequest, res: Response) => {
  if (process.platform !== "win32") {
    return res.json({ success: true, platform: process.platform, printers: [] });
  }

  exec('powershell -NoProfile -Command "Get-CimInstance Win32_Printer | Select-Object Name, Default, PortName | ConvertTo-Json"', { timeout: 4000 }, (err, stdout) => {
    if (err || !stdout || !stdout.trim()) {
      return res.json({ success: true, platform: "win32", printers: [] });
    }
    try {
      let parsed = JSON.parse(stdout);
      if (!Array.isArray(parsed)) parsed = [parsed];
      const printers = parsed.map((p: any) => ({
        name: p.Name,
        isDefault: Boolean(p.Default),
        portName: p.PortName,
      }));
      return res.json({ success: true, platform: "win32", printers });
    } catch (_e) {
      return res.json({ success: true, platform: "win32", printers: [] });
    }
  });
});

// 2. الملف الشخصي للفرع وإعداداته
router.get("/profile", async (req: AuthRequest, res: Response) => {
  try {
    let branch = await prisma.branch.findUnique({
      where: { id: req.branch!.branchId },
      include: { paymentConfig: true, deliveryZones: true },
    });
    if (!branch) {
      res.status(404).json({ error: "الفرع غير موجود" });
      return;
    }

    // إذا انتهت مدة الإغلاق المؤقت، نعيد الفتح تلقائياً
    if (branch.operationalStatus === "BUSY" && branch.closedUntil && new Date() >= branch.closedUntil) {
      branch = await prisma.branch.update({
        where: { id: branch.id },
        data: {
          operationalStatus: "OPEN",
          closedUntil: null,
          closingReason: null,
        },
        include: { paymentConfig: true, deliveryZones: true },
      });
      notifyBranchStatusChanged(branch.id, {
        operationalStatus: "OPEN",
        closedUntil: null,
        closingReason: null,
      });
    }

    const { settingsPassword: _sp, ...safeBranch } = branch as any;
    res.json({
      ...safeBranch,
      hasSettingsPassword: Boolean(branch.settingsPassword),
      subscriptionStatus: computeSubscriptionStatus(branch),
    });
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع بيانات الفرع" });
  }
});

// التحقق من كلمة مرور قفل شاشة إعدادات الفرع
router.post("/verify-settings-password", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { password } = req.body;
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { settingsPassword: true },
    });

    if (!branch?.settingsPassword) {
      return res.json({ success: true, verified: true });
    }

    const check = await verifySettingsPassword(String(password || ""), branch.settingsPassword);
    if (check.valid) {
      if (check.needsUpgrade) {
        const upgradedHash = await hashSettingsPassword(String(password || ""));
        await prisma.branch.update({
          where: { id: branchId },
          data: { settingsPassword: upgradedHash },
        }).catch(() => {});
      }
      return res.json({ success: true, verified: true });
    }

    return res.status(401).json({ error: "كلمة مرور إعدادات الفرع غير صحيحة" });
  } catch (error) {
    console.error("Verify settings password error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء التحقق من كلمة المرور" });
  }
});

// تحديث أو تعيين أو إزالة كلمة مرور قفل إعدادات وتحكمات الفرع
router.put("/settings-password", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { currentPassword, newPassword } = req.body;

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { settingsPassword: true },
    });

    if (branch?.settingsPassword) {
      const check = await verifySettingsPassword(String(currentPassword || ""), branch.settingsPassword);
      if (!currentPassword || !check.valid) {
        res.status(401).json({ error: "كلمة المرور الحالية غير صحيحة" });
        return;
      }
    }

    const trimmedNew = newPassword ? String(newPassword).trim() : null;
    const hashedNew = trimmedNew ? await hashSettingsPassword(trimmedNew) : null;
    const updated = await prisma.branch.update({
      where: { id: branchId },
      data: { settingsPassword: hashedNew },
    });

    res.json({
      success: true,
      hasSettingsPassword: Boolean(updated.settingsPassword),
      message: trimmedNew ? "تم تعيين كلمة مرور قفل الإعدادات بنجاح 🔒" : "تم إلغاء كلمة المرور، أصبحت الإعدادات مفتوحة دون قفل",
    });
  } catch (error) {
    console.error("Update settings password error:", error);
    res.status(500).json({ error: "فشل تحديث كلمة مرور الإعدادات" });
  }
});

// 2.5 تحديث حالة عمل الفرع (مفتوح / مغلق مؤقتاً / مغلق)
router.put("/operational-status", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { status, durationMinutes, reason } = req.body;

    if (!status || !["OPEN", "BUSY", "CLOSED"].includes(status)) {
      res.status(400).json({ error: "حالة العمل غير صحيحة، يجب أن تكون OPEN أو BUSY أو CLOSED" });
      return;
    }

    let closedUntil: Date | null = null;
    let closingReason: string | null = reason || null;

    if (status === "BUSY") {
      const mins = durationMinutes && Number(durationMinutes) > 0 ? Number(durationMinutes) : 30;
      closedUntil = new Date(Date.now() + mins * 60 * 1000);
      closingReason = reason || `ضغط طلبات - فترة راحة وتجهيز لمدة ${mins} دقيقة`;
    } else if (status === "CLOSED") {
      closingReason = reason || "المطعم مغلق حالياً";
    }

    const updated = await prisma.branch.update({
      where: { id: branchId },
      data: {
        operationalStatus: status,
        closedUntil,
        closingReason,
      },
      include: { paymentConfig: true, deliveryZones: true },
    });

    // إشعار كافة العملاء والديسكتوب عبر Socket.io لحظياً
    notifyBranchStatusChanged(branchId, {
      operationalStatus: status,
      closedUntil,
      closingReason,
    });

    const { settingsPassword: _sp, ...safeUpdated } = updated as any;
    res.json({
      success: true,
      branch: {
        ...safeUpdated,
        hasSettingsPassword: Boolean(updated.settingsPassword),
      },
    });
  } catch (error) {
    console.error("Update operational status error:", error);
    res.status(500).json({ error: "فشل تحديث حالة عمل الفرع" });
  }
});

// 2.6 تعديل بيانات الفرع التشغيلية (الاسم، الهاتف، الموقع، رسوم التوصيل، التوصيل والاستلام، عروض التوصيل المجاني)
router.put("/details", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { 
      name, 
      phone, 
      address, 
      deliveryFee, 
      allowDelivery, 
      allowPickup, 
      pickupEnabled,
      logoUrl, 
      deliveryType,
      freeDeliveryEnabled,
      freeDeliveryMinAmount,
      freeDeliveryMinOrder,
      freeDeliveryDays,
      freeDeliveryStartTime,
      freeDeliveryEndTime,
      freeDeliveryIncludesDeals,
      googleMapsUrl,
      deliveryZoneMode,
      spinWheelEnabled,
      spinWheelCouponDays,
      spinWheelPrizes,
      recommenderEnabled,
      receiptHeader,
      receiptFooter,
      supportPhone,
      cashbackEnabled,
      cashbackPercentage,
      storeDisplayMode,
    } = req.body;

    if (!name || !name.trim()) {
      res.status(400).json({ error: "اسم المطعم مطلوب" });
      return;
    }

    let parsedDeliveryFee: number | undefined = undefined;
    if (deliveryFee !== undefined && deliveryFee !== null) {
      parsedDeliveryFee = parseFloat(deliveryFee);
      if (!Number.isFinite(parsedDeliveryFee) || parsedDeliveryFee < 0) {
        res.status(400).json({ error: "رسوم التوصيل يجب أن تكون قيمة رقمية موجبة صحيحة" });
        return;
      }
    }

    const effectiveAllowPickup =
      allowPickup !== undefined
        ? Boolean(allowPickup)
        : pickupEnabled !== undefined
        ? Boolean(pickupEnabled)
        : undefined;
    const rawFreeDeliveryMin =
      freeDeliveryMinAmount !== undefined ? freeDeliveryMinAmount : freeDeliveryMinOrder;

    const cleanGoogleMapsUrl =
      googleMapsUrl !== undefined && googleMapsUrl && String(googleMapsUrl).trim()
        ? sanitizeSafeHttpUrl(googleMapsUrl)
        : undefined;
    if (googleMapsUrl !== undefined && googleMapsUrl && String(googleMapsUrl).trim() && !cleanGoogleMapsUrl) {
      res.status(400).json({ error: "رابط خرائط جوجل غير صالح، يجب أن يبدأ بـ https:// أو http://" });
      return;
    }

    const updated = await prisma.branch.update({
      where: { id: branchId },
      data: {
        name: name.trim(),
        phone: phone !== undefined ? (phone ? phone.trim() : null) : undefined,
        address: address !== undefined ? (address ? address.trim() : null) : undefined,
        logoUrl: logoUrl !== undefined ? (logoUrl ? logoUrl.trim() : null) : undefined,
        deliveryFee: parsedDeliveryFee,
        deliveryType: deliveryType !== undefined ? String(deliveryType) : undefined,
        allowDelivery: allowDelivery !== undefined ? Boolean(allowDelivery) : undefined,
        allowPickup: effectiveAllowPickup,
        freeDeliveryEnabled: freeDeliveryEnabled !== undefined ? Boolean(freeDeliveryEnabled) : undefined,
        freeDeliveryMinAmount: rawFreeDeliveryMin !== undefined ? (parseFloat(rawFreeDeliveryMin) || 0) : undefined,
        freeDeliveryDays: freeDeliveryDays !== undefined ? String(freeDeliveryDays) : undefined,
        freeDeliveryStartTime: freeDeliveryStartTime !== undefined ? (freeDeliveryStartTime ? String(freeDeliveryStartTime).trim() : null) : undefined,
        freeDeliveryEndTime: freeDeliveryEndTime !== undefined ? (freeDeliveryEndTime ? String(freeDeliveryEndTime).trim() : null) : undefined,
        freeDeliveryIncludesDeals: freeDeliveryIncludesDeals !== undefined ? Boolean(freeDeliveryIncludesDeals) : undefined,
        googleMapsUrl: googleMapsUrl !== undefined ? (cleanGoogleMapsUrl ?? null) : undefined,
        deliveryZoneMode: deliveryZoneMode !== undefined ? String(deliveryZoneMode) : undefined,
        spinWheelEnabled: spinWheelEnabled !== undefined ? Boolean(spinWheelEnabled) : undefined,
        spinWheelCouponDays: spinWheelCouponDays !== undefined ? (parseInt(spinWheelCouponDays, 10) || 7) : undefined,
        spinWheelPrizes: spinWheelPrizes !== undefined ? (typeof spinWheelPrizes === 'string' ? spinWheelPrizes : JSON.stringify(spinWheelPrizes)) : undefined,
        recommenderEnabled: recommenderEnabled !== undefined ? Boolean(recommenderEnabled) : undefined,
        receiptHeader: receiptHeader !== undefined ? (receiptHeader ? String(receiptHeader).trim() : null) : undefined,
        receiptFooter: receiptFooter !== undefined ? (receiptFooter ? String(receiptFooter).trim() : null) : undefined,
        supportPhone: supportPhone !== undefined ? (supportPhone ? String(supportPhone).trim() : null) : undefined,
        cashbackEnabled: cashbackEnabled !== undefined ? Boolean(cashbackEnabled) : undefined,
        cashbackPercentage: cashbackPercentage !== undefined ? Math.max(0, Math.min(100, parseFloat(cashbackPercentage) || 0)) : undefined,
        storeDisplayMode: storeDisplayMode !== undefined ? normalizeStoreDisplayMode(storeDisplayMode) : undefined,
      },
      include: { paymentConfig: true, deliveryZones: true },
    });

    notifyBranchStatusChanged(branchId, updated);

    const { settingsPassword: _sp, ...safeUpdated } = updated as any;
    res.json({
      success: true,
      branch: {
        ...safeUpdated,
        hasSettingsPassword: Boolean(updated.settingsPassword),
      },
    });
  } catch (error) {
    console.error("Update branch details error:", error);
    res.status(500).json({ error: "فشل تحديث بيانات الفرع" });
  }
});

// 2.7 تغيير كلمة المرور لحساب الفرع المسجل حالياً (مدير المطعم أو الكاشير)
router.post("/change-password", async (req: AuthRequest, res: Response) => {
  try {
    const branchUserId = req.branch!.branchUserId;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).trim().length < 4) {
      res.status(400).json({ error: "كلمة المرور الجديدة يجب ألا تقل عن 4 خانات" });
      return;
    }

    const user = await prisma.branchUser.findUnique({ where: { id: branchUserId } });
    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      res.status(400).json({ error: "كلمة المرور الحالية غير صحيحة" });
      return;
    }

    const newHashed = await bcrypt.hash(String(newPassword).trim(), 10);
    await prisma.branchUser.update({
      where: { id: branchUserId },
      data: { password: newHashed }
    });

    await revokeTokensForPrincipal(`branch_user_${branchUserId}`);

    res.json({ success: true, message: "تم تغيير كلمة المرور بنجاح" });
  } catch (err: any) {
    res.status(500).json({ error: "فشل تغيير كلمة المرور" });
  }
});

// 2.65 جلب مناطق التوصيل المخصصة للفرع
router.get("/delivery-zones", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const zones = await prisma.branchDeliveryZone.findMany({
      where: { branchId },
      orderBy: { createdAt: "asc" },
    });
    res.json(zones);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع مناطق التوصيل" });
  }
});

// 2.66 إضافة منطقة توصيل جديدة للفرع
router.post("/delivery-zones", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { name, fee } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ error: "اسم المنطقة أو الكلية مطلوب" });
      return;
    }

    const parsedFee = fee !== undefined ? parseFloat(fee) : 10.0;
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      res.status(400).json({ error: "رسوم التوصيل للمنطقة يجب أن تكون قيمة رقمية موجبة" });
      return;
    }

    const zone = await prisma.branchDeliveryZone.create({
      data: {
        branchId,
        name: name.trim(),
        fee: parsedFee,
      },
    });

    res.status(201).json({ success: true, zone, id: zone.id, name: zone.name, fee: zone.fee, branchId: zone.branchId });
  } catch (error) {
    res.status(500).json({ error: "فشل إضافة منطقة التوصيل" });
  }
});

// 2.665 إضافة مناطق توصيل مجمعة (استيراد من Excel / CSV)
router.post("/delivery-zones/bulk", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { zones, replaceExisting } = req.body;

    if (!Array.isArray(zones) || zones.length === 0) {
      res.status(400).json({ error: "قائمة مناطق التوصيل فارغة" });
      return;
    }

    if (replaceExisting) {
      await prisma.branchDeliveryZone.deleteMany({ where: { branchId } });
    }

    const createdZones: any[] = [];
    for (const z of zones) {
      const cleanName = String(z.name || "").trim();
      if (!cleanName) continue;
      const fee = typeof z.fee === "number" && !isNaN(z.fee) ? Math.max(0, z.fee) : parseFloat(z.fee) || 10.0;
      const newZone = await prisma.branchDeliveryZone.create({
        data: {
          branchId,
          name: cleanName,
          fee,
        },
      });
      createdZones.push(newZone);
    }

    const allZones = await prisma.branchDeliveryZone.findMany({
      where: { branchId },
      orderBy: { name: "asc" },
    });

    res.json({ success: true, count: createdZones.length, zones: allZones });
  } catch (error) {
    console.error("Bulk add delivery zones error:", error);
    res.status(500).json({ error: "فشل استيراد مناطق التوصيل" });
  }
});

// 2.67 حذف منطقة توصيل
router.delete("/delivery-zones/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    await prisma.branchDeliveryZone.deleteMany({
      where: { id, branchId },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف منطقة التوصيل" });
  }
});

// 2.7 تعديل طرق الدفع الخاصة بالفرع
router.put("/payment-methods", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const isManager = req.branch!.role !== "STAFF";
    const {
      cashEnabled,
      vodafoneCashEnabled,
      vodafoneCashNumber,
      instapayEnabled,
      instapayHandle,
      instapayUsername,
      cardEnabled,
      requirePaymentProof,
      paymentProofMode,
    } = req.body;

    const existingConfig = await prisma.branchPaymentConfig.findUnique({
      where: { branchId },
    });

    const submittedVodafoneNum =
      isManager && vodafoneCashNumber !== undefined
        ? String(vodafoneCashNumber || "").trim() || null
        : undefined;
    const submittedInstapayRaw =
      instapayHandle !== undefined ? instapayHandle : instapayUsername;
    const submittedInstapay =
      isManager && submittedInstapayRaw !== undefined
        ? String(submittedInstapayRaw || "").trim() || null
        : undefined;

    const effectiveVodafoneNum =
      submittedVodafoneNum !== undefined ? submittedVodafoneNum : existingConfig?.vodafoneCashNumber;
    const effectiveInstapayHandle =
      submittedInstapay !== undefined ? submittedInstapay : existingConfig?.instapayHandle;

    const allowVodafone = Boolean(
      existingConfig?.adminVodafoneAllowed !== false &&
        effectiveVodafoneNum &&
        effectiveVodafoneNum.trim()
    );
    const allowInstapay = Boolean(
      existingConfig?.adminInstapayAllowed !== false &&
        effectiveInstapayHandle &&
        effectiveInstapayHandle.trim()
    );

    if (vodafoneCashEnabled && !allowVodafone) {
      res.status(400).json({
        error:
          existingConfig?.adminVodafoneAllowed === false
            ? "لا يمكن تفعيل فودافون كاش: تم إيقاف هذه الخدمة من لوحة التحكم الرئيسية"
            : "يرجى إدخال رقم محفظة فودافون كاش أولاً قبل تفعيلها",
      });
      return;
    }

    if (instapayEnabled && !allowInstapay) {
      res.status(400).json({
        error:
          existingConfig?.adminInstapayAllowed === false
            ? "لا يمكن تفعيل إنستاباي: تم إيقاف هذه الخدمة من لوحة التحكم الرئيسية"
            : "يرجى إدخال معرف إنستاباي أولاً قبل تفعيله",
      });
      return;
    }

    const hasModeUpdate = paymentProofMode !== undefined || requirePaymentProof !== undefined;
    const resolvedProofMode = hasModeUpdate
      ? normalizePaymentProofMode(paymentProofMode, requirePaymentProof)
      : undefined;
    const resolvedRequireProof =
      resolvedProofMode !== undefined ? resolvedProofMode === "BEFORE_ORDER" : undefined;

    const updatedConfig = await prisma.branchPaymentConfig.upsert({
      where: { branchId },
      update: {
        cashEnabled: cashEnabled !== undefined ? Boolean(cashEnabled) : undefined,
        vodafoneCashEnabled:
          vodafoneCashEnabled !== undefined ? (allowVodafone && Boolean(vodafoneCashEnabled)) : undefined,
        vodafoneCashNumber: submittedVodafoneNum !== undefined ? submittedVodafoneNum : undefined,
        instapayEnabled:
          instapayEnabled !== undefined ? (allowInstapay && Boolean(instapayEnabled)) : undefined,
        instapayHandle: submittedInstapay !== undefined ? submittedInstapay : undefined,
        cardEnabled: cardEnabled !== undefined ? Boolean(cardEnabled) : undefined,
        requirePaymentProof: resolvedRequireProof,
        paymentProofMode: resolvedProofMode,
      },
      create: {
        branchId,
        cashEnabled: cashEnabled !== undefined ? Boolean(cashEnabled) : true,
        vodafoneCashEnabled: allowVodafone && Boolean(vodafoneCashEnabled),
        vodafoneCashNumber: effectiveVodafoneNum || null,
        instapayEnabled: allowInstapay && Boolean(instapayEnabled),
        instapayHandle: effectiveInstapayHandle || null,
        cardEnabled: Boolean(cardEnabled),
        requirePaymentProof: resolvedRequireProof ?? true,
        paymentProofMode: resolvedProofMode ?? "BEFORE_ORDER",
      },
    });

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      include: { paymentConfig: true },
    });

    notifyBranchStatusChanged(branchId, { paymentConfig: updatedConfig });

    res.json({
      success: true,
      paymentConfig: updatedConfig,
      branch: branch ? sanitizeBranchForResponse(branch) : null,
    });
  } catch (error) {
    console.error("Update branch payment methods error:", error);
    res.status(500).json({ error: "فشل تحديث طرق الدفع الخاصة بالفرع" });
  }
});

// 23. تعديل وقت التنبيه المسبق للطلبات المحجوزة (Lead Time)
router.put("/settings/schedule-lead", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { scheduledLeadMins } = req.body;

    const mins = Math.max(5, parseInt(scheduledLeadMins) || 20);
    const updated = await prisma.branch.update({
      where: { id: branchId },
      data: { scheduledLeadMins: mins },
    });

    res.json({ success: true, scheduledLeadMins: updated.scheduledLeadMins });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث وقت الإشعار المسبق" });
  }
});

// 24. تعديل مواعيد العمل الرسمية للفرع
router.put("/settings/working-hours", authenticateBranchManager, async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { openingTime, closingTime, workingDays } = req.body;

    const updated = await prisma.branch.update({
      where: { id: branchId },
      data: {
        openingTime: openingTime ? String(openingTime).trim() : "08:00",
        closingTime: closingTime ? String(closingTime).trim() : "22:00",
        workingDays: workingDays ? String(workingDays).trim() : "SUN,MON,TUE,WED,THU,FRI,SAT",
      },
    });

    notifyBranchStatusChanged(branchId, {
      openingTime: updated.openingTime,
      closingTime: updated.closingTime,
      workingDays: updated.workingDays,
    });

    res.json({
      success: true,
      openingTime: updated.openingTime,
      closingTime: updated.closingTime,
      workingDays: updated.workingDays,
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث مواعيد العمل" });
  }
});

export default router;
