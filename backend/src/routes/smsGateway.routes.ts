import { Router, Request, Response } from "express";
import prisma from "../prisma.js";
import { smsGatewayService } from "../services/smsGateway.service.js";
import { requireSuperAdmin } from "../middleware/auth.js";

const router = Router();

/**
 * ميدلوير للتحقق من مفتاح الجهاز السري المرسل من تطبيق الأندرويد
 */
const authenticateGatewayDevice = async (req: Request, res: Response, next: Function) => {
  const deviceKey = (
    req.headers["x-gateway-key"] ||
    req.headers["x-device-key"] ||
    req.query.deviceKey ||
    req.body.deviceKey ||
    ""
  ).toString().trim();

  if (!deviceKey) {
    res.status(401).json({ error: "مفتاح الجهاز السري غير مزود (Unauthorized Gateway Device)" });
    return;
  }

  const device = await smsGatewayService.verifyDevice(deviceKey);
  if (!device || !device.isActive) {
    res.status(403).json({ error: "مفتاح الجهاز غير صالح أو تم إيقاف الجهاز من الإدارة" });
    return;
  }

  (req as any).gatewayDevice = device;
  next();
};

// 1. استرجاع إعدادات وقنوات التفعيل للعميل (بما في ذلك حالة تفعيل التحقق للمنصة أو المتجر المستقل)
router.get("/config", async (req: Request, res: Response) => {
  try {
    const rawBranch = (req.query.branchId || req.query.branch || req.query.slug || "").toString().trim();
    let targetBranchId: string | null = null;
    if (rawBranch && rawBranch.toUpperCase() !== "GLOBAL") {
      const b = await prisma.branch.findFirst({
        where: {
          OR: [
            { id: rawBranch },
            { slug: { equals: rawBranch, mode: "insensitive" } },
          ],
        },
        select: { id: true },
      });
      if (b) targetBranchId = b.id;
    }

    const [overview, { whatsappService }, { resolveEffectiveCustomerVerification }] = await Promise.all([
      smsGatewayService.getGatewayOverview(),
      import("../services/whatsapp.service.js"),
      import("../services/settings.service.js"),
    ]);

    const verificationPolicy = await resolveEffectiveCustomerVerification(targetBranchId);
    let isWhatsAppOnline = false;
    try {
      isWhatsAppOnline = whatsappService.hasConnectedOtpSession(targetBranchId);
    } catch {
      isWhatsAppOnline = false;
    }

    res.json({
      success: true,
      channelMode: overview.channelMode,
      isSmsGatewayOnline: overview.device.isOnline,
      isWhatsAppOnline,
      requireVerificationOnSignup: verificationPolicy.effectiveRequired,
      globalVerificationEnabled: verificationPolicy.globalEnabled,
      branchVerificationOverride: verificationPolicy.branchOverride,
    });
  } catch (error: any) {
    console.error("SMS gateway config error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء جلب إعدادات قنوات التفعيل" });
  }
});

// 2. استقبال نبضة واتصال تطبيق الأندرويد (Heartbeat)
router.post("/device/heartbeat", authenticateGatewayDevice, async (req: Request, res: Response) => {
  try {
    const device = (req as any).gatewayDevice;
    const { batteryLevel, isCharging, simOperator, phoneNumber, appVersion } = req.body;

    const updated = await smsGatewayService.updateHeartbeat(device.deviceKey, {
      batteryLevel: typeof batteryLevel === "number" ? batteryLevel : undefined,
      isCharging: typeof isCharging === "boolean" ? isCharging : undefined,
      simOperator: simOperator ? String(simOperator) : undefined,
      phoneNumber: phoneNumber ? String(phoneNumber) : undefined,
      appVersion: appVersion ? String(appVersion) : undefined,
    });

    const pending = await smsGatewayService.getPendingMessages(10);

    res.json({
      success: true,
      device: updated,
      pendingCount: pending.length,
      pendingMessages: pending,
    });
  } catch (error: any) {
    console.error("SMS gateway heartbeat error:", error);
    res.status(500).json({ error: "فشل تسجيل نبضة الجهاز" });
  }
});

// 3. جلب الرسائل المعلقة لتطبيق الأندرويد (Pending Queue)
router.get("/device/pending", authenticateGatewayDevice, async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const pending = await smsGatewayService.getPendingMessages(limit);
    res.json({
      success: true,
      count: pending.length,
      messages: pending,
    });
  } catch (error: any) {
    console.error("SMS gateway pending error:", error);
    res.status(500).json({ error: "فشل جلب الرسائل المعلقة" });
  }
});

// 4. تسجيل تقرير نجاح أو فشل إرسال رسالة من هاتف الأندرويد
router.post("/device/report", authenticateGatewayDevice, async (req: Request, res: Response) => {
  try {
    const { logId, status, errorReason } = req.body;
    if (!logId || !status || !["SENT", "FAILED"].includes(status)) {
      res.status(400).json({ error: "معرف الرسالة وحالة الإرسال مطلوبان بشكل صحيح" });
      return;
    }

    const updated = await smsGatewayService.reportStatus(logId, status, errorReason);
    if (!updated) {
      res.status(404).json({ error: "لم يتم العثور على سجل الرسالة" });
      return;
    }

    res.json({
      success: true,
      message: status === "SENT" ? "تم تأكيد إرسال الرسالة بنجاح" : "تم تسجيل فشل الإرسال",
      log: updated,
    });
  } catch (error: any) {
    console.error("SMS gateway report error:", error);
    res.status(500).json({ error: "فشل تسجيل تقرير الإرسال" });
  }
});

// 5. لوحة الإدارة المركزية: نظرة عامة وإحصائيات بوابة الرسائل (Admin Overview)
router.get("/admin/overview", requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    const data = await smsGatewayService.getGatewayOverview();
    res.json({
      success: true,
      ...data,
    });
  } catch (error: any) {
    console.error("SMS gateway overview error:", error);
    res.status(500).json({ error: "فشل جلب بيانات بوابة الرسائل" });
  }
});

// 6. لوحة الإدارة: تحديث قناة التفعيل المفضلة (Channel Mode)
router.post("/admin/settings", requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const { channelMode } = req.body;
    if (!channelMode || !["USER_CHOICE", "WHATSAPP_ONLY", "SMS_ONLY", "WHATSAPP_FALLBACK_SMS"].includes(channelMode)) {
      res.status(400).json({ error: "نمط قناة التفعيل غير صالح" });
      return;
    }

    await smsGatewayService.setVerificationChannelMode(channelMode);
    res.json({
      success: true,
      channelMode,
      message: "تم تحديث إعدادات قنوات التفعيل بنجاح",
    });
  } catch (error: any) {
    console.error("SMS gateway update settings error:", error);
    res.status(500).json({ error: "فشل تحديث الإعدادات" });
  }
});

// 7. لوحة الإدارة: تجديد مفتاح ربط الهاتف
router.post("/admin/regenerate-key", requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.body;
    const device = await smsGatewayService.getOrCreateDefaultDevice();
    const updated = await smsGatewayService.regenerateDeviceKey(deviceId || device.id);

    res.json({
      success: true,
      device: updated,
      message: "تم تجديد مفتاح ربط الهاتف بنجاح",
    });
  } catch (error: any) {
    console.error("SMS gateway regenerate key error:", error);
    res.status(500).json({ error: "فشل تجديد المفتاح" });
  }
});

// 8. لوحة الإدارة: إرسال رسالة SMS تجريبية
router.post("/admin/test-sms", requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const { phone, message } = req.body;
    if (!phone) {
      res.status(400).json({ error: "يرجى إدخال رقم الهاتف المراد إرسال الرسالة التجريبية إليه" });
      return;
    }

    const testMessage = message?.trim() || `رسالة تجريبية من منصة UniFood للتأكد من اتصال بوابة الرسائل SMS Gateway بنجاح! 🚀📱\nالوقت: ${new Date().toLocaleTimeString('ar-EG')}`;
    const result = await smsGatewayService.queueSms(phone, testMessage, "CUSTOM");

    res.json({
      message: "تم إدراج الرسالة التجريبية في طابور الإرسال وبثها لهاتفك المتصل!",
      ...result,
    });
  } catch (error: any) {
    console.error("SMS gateway test sms error:", error);
    res.status(500).json({ error: "فشل إرسال الرسالة التجريبية" });
  }
});

// 9. لوحة الإدارة: إطلاق حملة رسائل تسويقية جماعية
router.post("/admin/campaign", requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const { numbers, message, title } = req.body;
    if (!Array.isArray(numbers) || numbers.length === 0) {
      res.status(400).json({ error: "يرجى تحديد أرقام الهواتف المستهدفة للحملة التسويقية" });
      return;
    }

    if (!message || !message.trim()) {
      res.status(400).json({ error: "الرجاء كتابة نص الرسالة التسويقية" });
      return;
    }

    const result = await smsGatewayService.sendBulkMarketingSms(numbers, message, title);
    res.json({
      message: `تم إدراج الحملة التسويقية بنجاح بعدد ${result.totalQueued} رسالة في طابور الإرسال! 🚀`,
      ...result,
    });
  } catch (error: any) {
    console.error("SMS gateway campaign error:", error);
    res.status(400).json({ error: "فشل إطلاق الحملة التسويقية" });
  }
});

// 10. لوحة الإدارة: استيراد أرقام العملاء المسجلين
router.get("/admin/registered-customer-phones", requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    const { prisma } = await import("../prisma.js");
    const customers = await prisma.user.findMany({
      where: {
        role: "CUSTOMER",
        phone: { not: "" },
      },
      select: {
        phone: true,
        name: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const uniqueMap = new Map<string, string>();
    for (const c of customers) {
      const clean = c.phone.trim();
      if (/^01[0125][0-9]{8}$/.test(clean) && !uniqueMap.has(clean)) {
        uniqueMap.set(clean, c.name);
      }
    }

    const list = Array.from(uniqueMap.entries()).map(([phone, name]) => ({ phone, name }));
    res.json({
      success: true,
      count: list.length,
      customers: list,
    });
  } catch (error: any) {
    console.error("SMS gateway registered phones error:", error);
    res.status(500).json({ error: "فشل استيراد أرقام العملاء" });
  }
});

// 11. لوحة الإدارة: إلغاء الرسائل التسويقية المعلقة في الطابور
router.post("/admin/cancel-pending-marketing", requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    const result = await smsGatewayService.cancelPendingMarketingMessages();
    res.json({
      success: true,
      message: `تم إلغاء ${result.cancelledCount} رسالة تسويقية معلقة بنجاح.`,
      ...result,
    });
  } catch (error: any) {
    console.error("SMS gateway cancel marketing error:", error);
    res.status(500).json({ error: "فشل إلغاء الرسائل التسويقية" });
  }
});

export default router;
