import { Router, Response } from "express";
import prisma from "../../prisma.js";
import { authenticateBranchManager, AuthRequest } from "../../middleware/auth.js";
import {
  parseBranchVerificationSetting,
  resolveEffectiveCustomerVerification,
} from "../../services/settings.service.js";

const router = Router();

const MAX_WHATSAPP_ACCOUNTS_PER_BRANCH = 3;

router.use(authenticateBranchManager);

/**
 * استرجاع إعدادات تفعيل العملاء بالمتجر وحسابات الواتساب المرتبطة بهذا المطعم فقط
 */
router.get("/verification-whatsapp", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const [policy, { whatsappService }] = await Promise.all([
      resolveEffectiveCustomerVerification(branchId),
      import("../../services/whatsapp.service.js"),
    ]);

    const allStatuses = await whatsappService.getAllAccountsStatus();
    const branchAccounts = allStatuses
      .filter((acc: any) => acc.branchId === branchId)
      .map((acc: any) => ({
        id: acc.id,
        name: acc.name,
        phoneNumber: acc.phoneNumber,
        isConnected: acc.isConnected,
        isInitializing: acc.isInitializing,
        qrCode: acc.qrCode,
        isActive: acc.isActive,
        sendOtp: acc.sendOtp,
        sendCustomerOrders: acc.sendCustomerOrders,
        sendAdminAlerts: acc.sendAdminAlerts,
        createdAt: acc.createdAt,
      }));

    const platformHasOtp = allStatuses.some(
      (acc: any) => !acc.branchId && acc.isConnected && acc.isActive && (acc.sendOtp || acc.isDefault)
    );

    res.json({
      branchSetting: policy.branchOverride,
      globalSetting: policy.globalEnabled,
      effectiveEnabled: policy.effectiveRequired,
      platformHasOtp,
      accounts: branchAccounts,
    });
  } catch (error) {
    console.error("Get branch verification-whatsapp error:", error);
    res.status(500).json({ error: "فشل جلب إعدادات الواتساب وتفعيل العملاء" });
  }
});

/**
 * تحديث إعداد تفعيل التحقق لعملاء هذا المتجر بشكل مستقل (مفعّل / معطّل / حسب المنصة)
 */
router.put("/verification-settings", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { requireCustomerVerification, mode } = req.body;
    const rawValue = mode !== undefined ? mode : requireCustomerVerification;
    const parsedValue = parseBranchVerificationSetting(rawValue);

    await prisma.branch.update({
      where: { id: branchId },
      data: { requireCustomerVerification: parsedValue },
    });

    const policy = await resolveEffectiveCustomerVerification(branchId);
    res.json({
      success: true,
      branchSetting: policy.branchOverride,
      globalSetting: policy.globalEnabled,
      effectiveEnabled: policy.effectiveRequired,
      message:
        parsedValue === true
          ? "تم تفعيل التحقق عبر الواتساب لعملاء هذا المتجر بشكل مستقل ✅"
          : parsedValue === false
          ? "تم تعطيل التحقق لعملاء هذا المتجر (تسجيل فوري بدون كود تفعيل) ⚡"
          : "تم ضبط المتجر ليتبع إعداد التحقق العام للمنصة 🌐",
    });
  } catch (error) {
    console.error("Update branch verification settings error:", error);
    res.status(500).json({ error: "فشل تحديث إعدادات تفعيل العملاء للمتجر" });
  }
});

/**
 * ربط حساب واتساب خاص بالمطعم لإرسال رسائل تفعيل العملاء وإشعارات الطلبات
 */
router.post("/whatsapp/accounts", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const existingCount = await prisma.whatsAppAccount.count({ where: { branchId } });
    if (existingCount >= MAX_WHATSAPP_ACCOUNTS_PER_BRANCH) {
      res.status(400).json({
        error: `الحد الأقصى لعدد أرقام الواتساب لكل مطعم هو ${MAX_WHATSAPP_ACCOUNTS_PER_BRANCH} حسابات. يرجى حذف أو فصل رقم غير مستخدم أولاً.`,
      });
      return;
    }

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { name: true },
    });

    const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const accountName = rawName || `واتساب ${branch?.name || "المطعم"}`;
    const sendOtp = req.body?.sendOtp !== undefined ? Boolean(req.body.sendOtp) : true;
    const sendCustomerOrders =
      req.body?.sendCustomerOrders !== undefined ? Boolean(req.body.sendCustomerOrders) : true;

    const { whatsappService } = await import("../../services/whatsapp.service.js");
    const created = await whatsappService.createAccount({
      name: accountName,
      sendOtp,
      sendCustomerOrders,
      sendAdminAlerts: false,
      branchId,
      isDefault: false,
    });

    res.status(201).json({ success: true, account: created });
  } catch (error: any) {
    console.error("Create branch WhatsApp account error:", error);
    res.status(500).json({ error: error?.message || "فشل إنشاء حساب واتساب المطعم" });
  }
});

/**
 * تعديل إعدادات حساب الواتساب المملوك لهذا المطعم فقط
 */
router.put("/whatsapp/accounts/:id", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.whatsAppAccount.findUnique({ where: { id } });
    if (!existing || existing.branchId !== branchId) {
      res.status(404).json({ error: "حساب الواتساب غير موجود أو غير مخصص لهذا المطعم" });
      return;
    }

    const { whatsappService } = await import("../../services/whatsapp.service.js");
    const updated = await whatsappService.updateAccount(id, {
      name: typeof req.body?.name === "string" ? req.body.name : undefined,
      sendOtp: req.body?.sendOtp !== undefined ? Boolean(req.body.sendOtp) : undefined,
      sendCustomerOrders:
        req.body?.sendCustomerOrders !== undefined ? Boolean(req.body.sendCustomerOrders) : undefined,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : undefined,
      branchId,
      isDefault: false,
    });

    res.json({ success: true, account: updated });
  } catch (error: any) {
    console.error("Update branch WhatsApp account error:", error);
    res.status(500).json({ error: error?.message || "فشل تحديث حساب واتساب المطعم" });
  }
});

/**
 * تحديث رمز QR لحساب واتساب المطعم
 */
router.post("/whatsapp/accounts/:id/refresh-qr", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.whatsAppAccount.findUnique({ where: { id } });
    if (!existing || existing.branchId !== branchId) {
      res.status(404).json({ error: "حساب الواتساب غير موجود أو غير مخصص لهذا المطعم" });
      return;
    }

    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.refreshQr(id);
    res.json({ success: true, message: "تم تحديث رمز QR لحساب مطعمك بنجاح" });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || "فشل تحديث رمز QR" });
  }
});

/**
 * فصل جلسة واتساب المطعم لإعادة ربط رقم آخر
 */
router.post("/whatsapp/accounts/:id/disconnect", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.whatsAppAccount.findUnique({ where: { id } });
    if (!existing || existing.branchId !== branchId) {
      res.status(404).json({ error: "حساب الواتساب غير موجود أو غير مخصص لهذا المطعم" });
      return;
    }

    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.disconnect(id);
    res.json({ success: true, message: "تم فصل الجلسة، جاري تجهيز رمز QR جديد" });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || "فشل فصل جلسة الواتساب" });
  }
});

/**
 * حذف حساب واتساب مملوك للمطعم نهائياً
 */
router.delete("/whatsapp/accounts/:id", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const id = req.params.id as string;

    const existing = await prisma.whatsAppAccount.findUnique({ where: { id } });
    if (!existing || existing.branchId !== branchId) {
      res.status(404).json({ error: "حساب الواتساب غير موجود أو غير مخصص لهذا المطعم" });
      return;
    }

    const { whatsappService } = await import("../../services/whatsapp.service.js");
    await whatsappService.deleteAccount(id);
    res.json({ success: true, message: "تم حذف حساب الواتساب من مطعمك بنجاح" });
  } catch (error: any) {
    res.status(500).json({ error: error?.message || "فشل حذف حساب الواتساب" });
  }
});

export default router;
