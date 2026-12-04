import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../../prisma.js";
import { requireSuperAdmin, AuthRequest, revokeTokensForPrincipal } from "../../middleware/auth.js";
import { 
  getLoyaltySettings, 
  updateLoyaltySettings, 
  getWhatsAppAlertSettings,
  updateWhatsAppAlertSettings,
  sendBranchShiftWhatsAppReport,
  getNotificationSoundSettings,
  updateNotificationSoundSettings,
  DEFAULT_SOUND_SETTINGS,
  getRestaurantLocationSettings,
  updateRestaurantLocationSettings,
  getContactChannelsSettings,
  updateContactChannelsSettings,
  getCustomerVerificationSettings,
  updateCustomerVerificationSettings
} from "../../services/settings.service.js";
import { 
  notifyBranchesListChanged,
  notifyBannersUpdated,
  notifyPromosUpdated,
  notifySoundSettingsChanged,
  notifyRestaurantLocationChanged,
  notifySupportTicketUpdated,
  notifySupportTicketDeleted
} from "../../sockets/socketManager.js";
import { seedMockDatabase } from "../../services/mockData.service.js";

const router = Router();

router.use(requireSuperAdmin);

// 5. حالة بوت الواتساب التلقائي (QR Code و حالة الاتصال)
router.get("/whatsapp/status", async (_req: AuthRequest, res: Response) => {
  try {
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    res.json(whatsappService.getStatus());
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع حالة الواتساب" });
  }
});

// 5.1 استرجاع كافة حسابات الواتساب المرتبطة وحالتها وتخصيصاتها
router.get("/whatsapp/accounts", async (_req: AuthRequest, res: Response) => {
  try {
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    const accounts = await whatsappService.getAllAccountsStatus();
    res.json(accounts);
  } catch (error) {
    console.error("Get whatsapp accounts error:", error);
    res.status(500).json({ error: "فشل جلب قائمة حسابات الواتساب" });
  }
});

// 5.2 إضافة حساب واتساب جديد لتوليد رمز QR خاص به
router.post("/whatsapp/accounts", async (req: AuthRequest, res: Response) => {
  try {
    const { name, sendOtp, sendAdminAlerts, sendCustomerOrders, branchId, isDefault } = req.body;
    if (!name || !String(name).trim()) {
      res.status(400).json({ error: "يرجى كتابة اسم تعريفي لحساب الواتساب" });
      return;
    }
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    const newAcc = await whatsappService.createAccount({
      name,
      sendOtp,
      sendAdminAlerts,
      sendCustomerOrders,
      branchId,
      isDefault
    });
    res.json({ success: true, account: newAcc });
  } catch (error: any) {
    console.error("Create whatsapp account error:", error);
    res.status(500).json({ error: error?.message || "فشل إضافة حساب الواتساب" });
  }
});

// 5.3 تعديل إعدادات وأدوار حساب واتساب
router.put("/whatsapp/accounts/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    const updated = await whatsappService.updateAccount(id, req.body);
    res.json({ success: true, account: updated });
  } catch (error: any) {
    console.error("Update whatsapp account error:", error);
    res.status(500).json({ error: error?.message || "فشل تعديل حساب الواتساب" });
  }
});

// 5.4 فصل جلسة حساب معين لإعادة مسح الـ QR
router.post("/whatsapp/accounts/:id/disconnect", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.disconnect(id);
    res.json({ success: true, message: "تم فصل الجلسة، جاري تجهيز رمز QR جديد" });
  } catch (error: any) {
    console.error("Disconnect whatsapp account error:", error);
    res.status(500).json({ error: error?.message || "فشل فصل جلسة الواتساب" });
  }
});

// 5.5 إعادة توليد رمز QR لحساب معين
router.post("/whatsapp/accounts/:id/refresh-qr", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.refreshQr(id);
    res.json({ success: true, message: "تم تحديث رمز الـ QR بنجاح" });
  } catch (error: any) {
    console.error("Refresh whatsapp account QR error:", error);
    res.status(500).json({ error: error?.message || "فشل تحديث رمز QR" });
  }
});

// 5.6 حذف حساب واتساب نهائياً
router.delete("/whatsapp/accounts/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.deleteAccount(id);
    res.json({ success: true, message: "تم حذف حساب الواتساب بنجاح" });
  } catch (error: any) {
    console.error("Delete whatsapp account error:", error);
    res.status(500).json({ error: error?.message || "فشل حذف حساب الواتساب" });
  }
});

// 6. فصل جلسة الواتساب الافتراضية لإعادة الربط برقم آخر
router.post("/whatsapp/disconnect", async (_req: AuthRequest, res: Response) => {
  try {
    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.disconnect();
    res.json({ success: true, message: "تم فصل الجلسة، جاري تجهيز رمز QR جديد" });
  } catch (error) {
    res.status(500).json({ error: "فشل فصل جلسة الواتساب" });
  }
});

// 8. تغيير كلمة مرور السوبر أدمن
router.put("/change-password", async (req: AuthRequest, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: "يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة" });
      return;
    }

    if (String(newPassword).length < 6) {
      res.status(400).json({ error: "كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام" });
      return;
    }

    const admin = await prisma.user.findUnique({
      where: { id: adminId },
    });

    if (!admin || admin.role !== "SUPERADMIN") {
      res.status(403).json({ error: "غير مصرح لك بتغيير كلمة مرور الإدارة" });
      return;
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      res.status(400).json({ error: "كلمة المرور الحالية غير صحيحة" });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: adminId },
      data: { password: hashedPassword },
    });

    await revokeTokensForPrincipal(`user_${adminId}`);

    res.json({ success: true, message: "تم تغيير كلمة مرور لوحة الإدارة بنجاح 🔒" });
  } catch (error) {
    console.error("Change admin password error:", error);
    res.status(500).json({ error: "فشل تغيير كلمة المرور" });
  }
});

// 9. استرجاع إعدادات تفعيل حسابات العملاء لأول مرة (المنصة بشكل عام)
router.get("/settings/verification", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getCustomerVerificationSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل جلب إعدادات تفعيل الحسابات" });
  }
});

// 9.1 تحديث تفعيل/تعطيل طلب التحقق عند إنشاء حساب عميل جديد على المنصة
router.put("/settings/verification", async (req: AuthRequest, res: Response) => {
  try {
    const { requireVerificationOnSignup } = req.body;
    const updated = await updateCustomerVerificationSettings({
      requireVerificationOnSignup: Boolean(requireVerificationOnSignup),
    });
    res.json({
      success: true,
      message: updated.requireVerificationOnSignup
        ? "تم تفعيل طلب التحقق عبر الواتساب عند إنشاء الحسابات الجديدة على المنصة ✅"
        : "تم إيقاف التحقق عند التسجيل على المنصة (يُفعل الحساب تلقائياً ما لم يُخصص المتجر غير ذلك) ⚡",
      settings: updated,
    });
  } catch (error) {
    console.error("Update verification settings error:", error);
    res.status(500).json({ error: "فشل تحديث إعدادات تفعيل الحسابات" });
  }
});

// 9.2 استرجاع إعدادات نظام نقاط الولاء والمكافآت
router.get("/settings/loyalty", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getLoyaltySettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل جلب إعدادات نقاط الولاء" });
  }
});

// 10. تحديث وتفعيل/تعطيل نظام نقاط الولاء والمكافآت
router.put("/settings/loyalty", async (req: AuthRequest, res: Response) => {
  try {
    const { enabled, pointsPerPound, pointsRedemptionRate, minPointsToRedeem, welcomePoints } = req.body;
    const updated = await updateLoyaltySettings({
      enabled,
      pointsPerPound,
      pointsRedemptionRate,
      minPointsToRedeem,
      welcomePoints,
    });
    res.json({
      success: true,
      message: "تم حفظ وتحديث إعدادات نقاط الولاء بنجاح ✅",
      settings: updated,
    });
  } catch (error) {
    console.error("Update loyalty settings error:", error);
    res.status(500).json({ error: "فشل تحديث إعدادات نقاط الولاء" });
  }
});

// 10.1 استرجاع إعدادات قنوات التواصل (قسم انضم كشريك)
router.get("/settings/contact-channels", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getContactChannelsSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل جلب إعدادات قنوات التواصل" });
  }
});

// 10.2 تحديث إعدادات قنوات التواصل (قسم انضم كشريك)
router.put("/settings/contact-channels", async (req: AuthRequest, res: Response) => {
  try {
    const updated = await updateContactChannelsSettings(req.body);
    res.json({
      success: true,
      message: "تم حفظ وتحديث إعدادات قنوات التواصل بنجاح ✅",
      settings: updated,
    });
  } catch (error) {
    console.error("Update contact channels error:", error);
    res.status(500).json({ error: "فشل تحديث إعدادات قنوات التواصل" });
  }
});

// 11. استرجاع إعدادات تنبيهات وإشعارات الواتساب
router.get("/settings/whatsapp-alerts", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getWhatsAppAlertSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل جلب إعدادات تنبيهات الواتساب" });
  }
});

// 12. تحديث إعدادات تنبيهات وإشعارات الواتساب
router.put("/settings/whatsapp-alerts", async (req: AuthRequest, res: Response) => {
  try {
    const {
      cancellationAlertPhones,
      cancellationAlertEnabled,
      unacceptedAlertPhones,
      unacceptedAlertEnabled,
      unacceptedDelayMinutes,
      dailyReportPhones,
      dailyReportEnabled,
      driverUnacceptedAlertEnabled,
      driverUnacceptedDelayMinutes,
    } = req.body;

    const updated = await updateWhatsAppAlertSettings({
      cancellationAlertPhones,
      cancellationAlertEnabled,
      unacceptedAlertPhones,
      unacceptedAlertEnabled,
      unacceptedDelayMinutes,
      dailyReportPhones,
      dailyReportEnabled,
      driverUnacceptedAlertEnabled,
      driverUnacceptedDelayMinutes,
    });

    res.json({
      success: true,
      message: "تم حفظ وتحديث إعدادات تنبيهات الواتساب بنجاح ✅",
      settings: updated,
    });
  } catch (error) {
    console.error("Update whatsapp alert settings error:", error);
    res.status(500).json({ error: "فشل حفظ إعدادات تنبيهات الواتساب" });
  }
});

// 12.2. جلب إعدادات صوت التنبيهات والإشعارات المخصصة
router.get("/settings/sound", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getNotificationSoundSettings();
    res.json(settings);
  } catch (error) {
    console.error("Get sound settings error:", error);
    res.status(500).json({ error: "فشل جلب إعدادات صوت الإشعارات" });
  }
});

// 12.3. تحديث وحفظ إعدادات صوت الإشعارات
router.put("/settings/sound", async (req: AuthRequest, res: Response) => {
  try {
    const { enabled, soundUrl, soundName, volume } = req.body;
    const updated = await updateNotificationSoundSettings({
      enabled,
      soundUrl,
      soundName,
      volume,
    });

    notifySoundSettingsChanged(updated);

    res.json({
      success: true,
      message: "تم حفظ وتحديث نغمة الإشعارات بنجاح ✅",
      settings: updated,
    });
  } catch (error) {
    console.error("Update sound settings error:", error);
    res.status(500).json({ error: "فشل حفظ إعدادات صوت الإشعارات" });
  }
});

// 12.4. استعادة نغمة النظام الافتراضية
router.post("/settings/sound/reset", async (_req: AuthRequest, res: Response) => {
  try {
    const reset = await updateNotificationSoundSettings(DEFAULT_SOUND_SETTINGS);
    notifySoundSettingsChanged(reset);

    res.json({
      success: true,
      message: "تمت استعادة نغمة الإشعارات الافتراضية بنجاح ✅",
      settings: reset,
    });
  } catch (error) {
    console.error("Reset sound settings error:", error);
    res.status(500).json({ error: "فشل استعادة نغمة الإشعارات الافتراضية" });
  }
});

// 12.5. استرجاع إعدادات موقع المطعم الرئيسي والخرائط
router.get("/settings/restaurant-location", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getRestaurantLocationSettings();
    res.json(settings);
  } catch (error) {
    console.error("Get restaurant location error:", error);
    res.status(500).json({ error: "فشل استرجاع إعدادات موقع المطعم" });
  }
});

// 12.6. تحديث وحفظ إعدادات موقع المطعم الرئيسي والخرائط
router.put("/settings/restaurant-location", async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, lat, lng } = req.body;
    if (lat === undefined || lng === undefined) {
      res.status(400).json({ error: "إحداثيات خط العرض والطول مطلوبة" });
      return;
    }
    const updated = await updateRestaurantLocationSettings({
      name,
      address,
      lat: Number(lat),
      lng: Number(lng),
    });

    notifyRestaurantLocationChanged(updated);

    res.json({
      success: true,
      message: "تم حفظ وتحديث موقع المطعم الجغرافي بنجاح ✅",
      settings: updated,
    });
  } catch (error) {
    console.error("Update restaurant location error:", error);
    res.status(500).json({ error: "فشل حفظ إعدادات موقع المطعم" });
  }
});

// 13. إرسال التقرير المالي للشيفت الآن لأي فرع أو لجميع الفروع عبر الواتساب
router.post("/reports/send-shift-report/:branchId", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.params.branchId as string;
    const { customPhone } = req.body;

    const result = await sendBranchShiftWhatsAppReport(branchId, customPhone);
    if (!result.success) {
      res.status(400).json({ error: result.message || "فشل إرسال التقرير المالي" });
      return;
    }

    res.json({ success: true, message: result.message, sentCount: result.sentCount });
  } catch (error: any) {
    console.error("Send shift report error:", error);
    res.status(500).json({ error: error?.message || "فشل إرسال التقرير المالي" });
  }
});

// 14. إعادة ضبط المصنع وتصفير بيانات المنظومة بالكامل
router.post("/system/factory-reset", async (req: AuthRequest, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { adminPassword } = req.body;

    if (!adminPassword) {
      res.status(400).json({ error: "يرجى إدخال كلمة مرور الإدارة لتأكيد عملية التصفير" });
      return;
    }

    const admin = await prisma.user.findUnique({
      where: { id: adminId },
    });

    if (!admin || admin.role !== "SUPERADMIN") {
      res.status(403).json({ error: "غير مصرح لك بإجراء عملية إعادة ضبط المصنع" });
      return;
    }

    const isMatch = await bcrypt.compare(adminPassword, admin.password);
    if (!isMatch) {
      res.status(401).json({ error: "كلمة المرور غير صحيحة، تم إلغاء عملية التصفير للحماية" });
      return;
    }

    const [ordersCount, customersCount, groupCartsCount] = await Promise.all([
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.groupCart.count(),
    ]);

    await prisma.$transaction([
      prisma.orderItem.deleteMany({}),
      prisma.order.deleteMany({}),
      prisma.groupCartItem.deleteMany({}),
      prisma.groupCart.deleteMany({}),
      prisma.passwordResetToken.deleteMany({}),
      prisma.phoneVerificationToken.deleteMany({}),
      prisma.userAddress.deleteMany({}),
      prisma.user.deleteMany({ where: { role: "CUSTOMER" } }),
      prisma.promoCode.updateMany({
        data: { usedCount: 0 },
      }),
    ]);

    res.json({
      success: true,
      message: "تم تصفير المشروع وإعادته إلى حالة الصفر بنجاح ✅",
      details: {
        deletedOrders: ordersCount,
        deletedCustomers: customersCount,
        deletedGroupCarts: groupCartsCount,
        timestamp: new Date(),
      },
    });
  } catch (error: any) {
    console.error("Factory reset error:", error);
    res.status(500).json({ error: "فشل تنفيذ عملية إعادة ضبط المصنع: " + (error?.message || "") });
  }
});

// حقن البيانات التجريبية الشاملة بضغطة زر من لوحة الأدمن
router.post("/seed-mock-data", async (req: AuthRequest, res: Response) => {
  try {
    if (process.env.NODE_ENV === "production") {
      res.status(403).json({ error: "مسار حقن البيانات الوهمية معطل تماماً في بيئة الإنتاج السحابية (Production)" });
      return;
    }

    const { confirmation } = req.body || {};
    if (confirmation !== "CONFIRM_SEED_MOCK_DATA") {
      res.status(400).json({ error: "لتأكيد زرع البيانات الوهمية، يرجى إرسال confirmation: 'CONFIRM_SEED_MOCK_DATA'" });
      return;
    }

    const result = await seedMockDatabase();
    notifyBranchesListChanged();
    notifyBannersUpdated();
    notifyPromosUpdated();
    res.json(result);
  } catch (error: any) {
    console.error("Admin seed-mock-data error:", error);
    res.status(500).json({ error: error?.message || "فشل حقن البيانات التجريبية" });
  }
});

// حقن وتحديث منيو مطعم ديفادو بالكامل في قاعدة البيانات بضغطة زر
router.post("/seed-divado", async (_req: AuthRequest, res: Response) => {
  try {
    const { seedDivadoBranchAndMenu } = await import("../../services/divadoSeed.service.js");
    const result = await seedDivadoBranchAndMenu();
    notifyBranchesListChanged();
    res.json(result);
  } catch (error: any) {
    console.error("Admin seed-divado error:", error);
    res.status(500).json({ error: error?.message || "فشل حقن وتحديث منيو ديفادو في قاعدة البيانات" });
  }
});

// جلب جميع بلاغات وتذاكر الدعم الفني الواردة من الطلاب (من جدول SupportTicket المستقل)
router.get("/support-tickets", async (req: AuthRequest, res: Response) => {
  try {
    const branchIdFilter = typeof req.query.branchId === "string" && req.query.branchId.trim() ? req.query.branchId.trim() : undefined;
    const statusFilter = typeof req.query.status === "string" && req.query.status.trim() ? req.query.status.trim() : undefined;

    const tickets = await prisma.supportTicket.findMany({
      where: {
        ...(branchIdFilter ? { branchId: branchIdFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, tickets });
  } catch (error) {
    console.error("Admin get support-tickets error:", error);
    res.status(500).json({ error: "فشل جلب تذاكر الدعم الفني" });
  }
});

// تحديث حالة تذكرة دعم فني أو تسجيل ملاحظات إدارية
router.put("/support-tickets/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status, adminNotes } = req.body;

    const existing = await prisma.supportTicket.findUnique({
      where: { id },
    });

    if (!existing) {
      res.status(404).json({ error: "تذكرة الدعم غير موجودة" });
      return;
    }

    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...(status ? { status: String(status) } : {}),
        ...(adminNotes !== undefined ? { adminNotes: adminNotes !== null ? String(adminNotes) : null } : {}),
      },
    });

    notifySupportTicketUpdated(ticket);

    res.json({ success: true, ticket });
  } catch (error) {
    console.error("Admin update support-ticket error:", error);
    res.status(500).json({ error: "فشل تحديث تذكرة الدعم" });
  }
});

// حذف تذكرة دعم فني
router.delete("/support-tickets/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.supportTicket.deleteMany({
      where: { id },
    });

    notifySupportTicketDeleted(id);

    res.json({ success: true, message: "تم حذف التذكرة بنجاح" });
  } catch (error) {
    console.error("Admin delete support-ticket error:", error);
    res.status(500).json({ error: "فشل حذف التذكرة" });
  }
});

// جلب إعدادات الدعم الفني ورقم الواتساب
router.get("/support-settings", async (_req: AuthRequest, res: Response) => {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "support_whatsapp_phone" },
    });
    res.json({
      success: true,
      whatsappPhone: setting?.value?.trim() || "01016629986",
    });
  } catch (error) {
    console.error("Admin get support-settings error:", error);
    res.status(500).json({ error: "فشل استرجاع إعدادات الدعم" });
  }
});

// تحديث رقم واتساب استقبال البلاغات والدعم الفني
router.put("/support-settings", async (req: AuthRequest, res: Response) => {
  try {
    const { whatsappPhone } = req.body;
    if (!whatsappPhone || !String(whatsappPhone).trim()) {
      res.status(400).json({ error: "يرجى إدخال رقم هاتف الواتساب" });
      return;
    }

    const clean = String(whatsappPhone).trim();
    await prisma.systemSetting.upsert({
      where: { key: "support_whatsapp_phone" },
      update: { value: clean },
      create: { key: "support_whatsapp_phone", value: clean },
    });

    res.json({
      success: true,
      message: "تم تحديث رقم واتساب الدعم الفني بنجاح",
      whatsappPhone: clean,
    });
  } catch (error) {
    console.error("Admin update support-settings error:", error);
    res.status(500).json({ error: "فشل حفظ رقم الواتساب" });
  }
});

export default router;
