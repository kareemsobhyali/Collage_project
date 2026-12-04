import { Router, Response } from "express";
import crypto from "crypto";
import prisma from "../../prisma.js";
import { AuthRequest, revokeTokensForPrincipal } from "../../middleware/auth.js";
import { notifySupportTicketCreated } from "../../sockets/socketManager.js";
import { getLoyaltySettings } from "../../services/settings.service.js";

const router = Router();

// 7. جلب عناوين العميل المحفوظة
router.get("/addresses", async (req: AuthRequest, res: Response) => {
  try {
    const addresses = await prisma.userAddress.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: "desc" },
    });
    res.json(addresses);
  } catch (error) {
    console.error("Get addresses error:", error);
    res.status(500).json({ error: "فشل جلب العناوين" });
  }
});

// 8. إضافة عنوان جديد
router.post("/addresses", async (req: AuthRequest, res: Response) => {
  try {
    const { title, details, isDefault } = req.body;
    if (!title || !details) {
      res.status(400).json({ error: "يرجى إدخال اسم وتفاصيل العنوان" });
      return;
    }

    if (isDefault) {
      await prisma.userAddress.updateMany({
        where: { userId: req.user!.userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.userAddress.create({
      data: {
        userId: req.user!.userId,
        title: title.trim(),
        details: details.trim(),
        isDefault: !!isDefault,
      },
    });

    res.status(201).json(address);
  } catch (error) {
    console.error("Create address error:", error);
    res.status(500).json({ error: "فشل حفظ العنوان" });
  }
});

// 9. تعديل عنوان محفوظ
router.put("/addresses/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { title, details, isDefault } = req.body;
    if (!title || !String(title).trim() || !details || !String(details).trim()) {
      res.status(400).json({ error: "يرجى إدخال اسم وتفاصيل العنوان" });
      return;
    }

    const existing = await prisma.userAddress.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!existing) {
      res.status(404).json({ error: "العنوان غير موجود أو لا يتبع حسابك" });
      return;
    }

    if (isDefault) {
      await prisma.userAddress.updateMany({
        where: { userId: req.user!.userId, NOT: { id } },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.userAddress.update({
      where: { id },
      data: {
        title: String(title).trim(),
        details: String(details).trim(),
        isDefault: isDefault !== undefined ? Boolean(isDefault) : existing.isDefault,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error("Update address error:", error);
    res.status(500).json({ error: "فشل تعديل العنوان المحفوظ" });
  }
});

// 9.5 حذف عنوان
router.delete("/addresses/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.userAddress.deleteMany({
      where: { id, userId: req.user!.userId },
    });
    res.json({ success: true });
  } catch (error) {
    console.error("Delete address error:", error);
    res.status(500).json({ error: "فشل حذف العنوان" });
  }
});

// 10. تعديل بيانات البروفايل (الاسم)
router.put("/profile", async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ error: "الرجاء إدخال الاسم" });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { name: name.trim() },
      select: { id: true, name: true, phone: true, role: true, loyaltyPoints: true, walletBalance: true },
    });

    res.json({ success: true, user: updated });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: "فشل تحديث البيانات الشخصية" });
  }
});

// 11. جلب بيانات المحفظة الجامعية ونقاط الولاء وسجل المكافآت
router.get("/wallet", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone: true,
        loyaltyPoints: true,
        walletBalance: true,
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    const rewardHistory = await prisma.order.findMany({
      where: {
        userId,
        OR: [{ pointsEarned: { gt: 0 } }, { walletDiscount: { gt: 0 } }],
      },
      select: {
        id: true,
        orderNumber: true,
        total: true,
        pointsEarned: true,
        walletDiscount: true,
        createdAt: true,
        branch: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    });

    const loyaltySettings = await getLoyaltySettings();

    res.json({
      loyaltyPoints: user.loyaltyPoints,
      walletBalance: user.walletBalance,
      history: rewardHistory,
      settings: loyaltySettings,
    });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب بيانات المحفظة ونقاط الولاء" });
  }
});

// 12. تحويل نقاط الولاء إلى رصيد نقدي في المحفظة الجامعية حسب نسبة الاستبدال المحددة من الإدارة
router.post("/wallet/convert-points", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    const loyaltySettings = await getLoyaltySettings();
    if (!loyaltySettings.enabled) {
      res.status(400).json({ error: "نظام استبدال نقاط الولاء غير مفعّل حالياً من قِبل إدارة المنظومة" });
      return;
    }

    if (user.loyaltyPoints < loyaltySettings.minPointsToRedeem) {
      res.status(400).json({
        error: `الحد الأدنى لاستبدال النقاط هو ${loyaltySettings.minPointsToRedeem} نقطة (رصيدك الحالي: ${user.loyaltyPoints} نقطة)`,
      });
      return;
    }

    const requestedPoints = req.body.points ? parseInt(req.body.points) : user.loyaltyPoints;
    const pointsToConvert = Math.min(user.loyaltyPoints, Math.max(0, requestedPoints || 0));

    if (pointsToConvert < loyaltySettings.minPointsToRedeem) {
      res.status(400).json({
        error: `يجب استبدال ${loyaltySettings.minPointsToRedeem} نقطة كحد أدنى في العملية الواحدة`,
      });
      return;
    }

    const cashAdded = Math.round(pointsToConvert * loyaltySettings.pointsRedemptionRate * 100) / 100;

    const updatedUser = await prisma.$transaction(async (tx) => {
      const claim = await tx.user.updateMany({
        where: { id: userId, loyaltyPoints: { gte: pointsToConvert } },
        data: {
          loyaltyPoints: { decrement: pointsToConvert },
          walletBalance: { increment: cashAdded },
        },
      });
      if (claim.count === 0) {
        throw new Error("رصيد نقاط الولاء غير كافٍ لإتمام عملية الاستبدال");
      }
      return await tx.user.findUnique({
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
    });

    res.json({
      success: true,
      message: `تم تحويل ${pointsToConvert} نقطة ولاء بنجاح إلى ${cashAdded} ج.م في محفظتك! 🎉`,
      convertedPoints: pointsToConvert,
      cashAdded,
      user: updatedUser,
    });
  } catch (error) {
    console.error("Convert points error:", error);
    res.status(500).json({ error: "فشل تحويل نقاط الولاء إلى المحفظة" });
  }
});

// 13. حذف حساب المستخدم وتفريغ بياناته الشخصية نهائياً
router.delete("/account", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        orders: {
          where: {
            status: {
              in: ["PENDING", "ACCEPTED", "PREPARING", "READY", "ON_THE_WAY"],
            },
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    if (user.orders.length > 0) {
      res.status(400).json({
        error: "لا يمكنك حذف الحساب حالياً نظراً لوجود طلب قيد التنفيذ بالمطعم. يُرجى الانتظار حتى اكتمال واستلام طلبك أولاً.",
      });
      return;
    }

    await prisma.userAddress.deleteMany({ where: { userId } });

    const totalOrdersCount = await prisma.order.count({ where: { userId } });

    if (totalOrdersCount === 0) {
      await prisma.user.delete({ where: { id: userId } });
    } else {
      await prisma.user.update({
        where: { id: userId },
        data: {
          name: "مستخدم محذوف",
          phone: `deleted_${Date.now()}_${userId.slice(0, 6)}`,
          password: "",
          isBlocked: true,
          walletBalance: 0,
          loyaltyPoints: 0,
          restaurantNotes: "تم حذف الحساب نهائياً بناءً على طلب العميل",
        },
      });
    }

    await revokeTokensForPrincipal(`user_${userId}`);

    res.json({ success: true, message: "تم حذف حسابك وجميع بياناتك وعناوينك بنجاح." });
  } catch (error) {
    console.error("Delete account error:", error);
    res.status(500).json({ error: "فشل حذف الحساب، يرجى المحاولة لاحقاً" });
  }
});

// 14. إرسال بلاغ أو تذكرة دعم فني للوحة الإدارة والفرع المعني
router.post("/support-ticket", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { category, subject, message, orderNumber, branchId: requestedBranchId } = req.body;

    if (!subject || !subject.trim() || !message || !message.trim()) {
      res.status(400).json({ error: "يرجى كتابة عنوان المشكلة وتفاصيل الرسالة بوضوح" });
      return;
    }

    if (
      (category === "ORDER_ISSUE" || category === "PAYMENT_ISSUE") &&
      (!orderNumber || !String(orderNumber).trim())
    ) {
      res.status(400).json({
        error: "يرجى تحديد أو كتابة رقم الطلب المعني بهذه المشكلة لمتابعتها والتحقق منها (إجباري)",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone: true,
        branchId: true,
        branch: { select: { id: true, name: true } },
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    const ticketId = `ticket_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const categoryLabels: Record<string, string> = {
      ORDER_ISSUE: "مشكلة في طلب سابق",
      PAYMENT_ISSUE: "مشكلة في الدفع أو المحفظة",
      TECH_ISSUE: "مشكلة تقنية في التطبيق",
      SUGGESTION: "اقتراح أو فكرة تطوير",
      GENERAL: "استفسار عام أو مساعدة",
    };

    let branchId: string | undefined = user.branchId || undefined;
    let branchName: string | undefined = user.branch?.name || undefined;

    if (!branchId && typeof requestedBranchId === "string" && requestedBranchId.trim()) {
      try {
        const reqBranch = await prisma.branch.findUnique({
          where: { id: requestedBranchId.trim() },
          select: { id: true, name: true },
        });
        if (reqBranch) {
          branchId = reqBranch.id;
          branchName = reqBranch.name;
        }
      } catch (_e) {}
    }

    let orderTotal: number | undefined = undefined;
    let orderStatus: string | undefined = undefined;
    let orderCreatedAt: string | undefined = undefined;

    if (orderNumber) {
      const cleanNum = String(orderNumber).replace("#", "").trim();
      const parsedNum = parseInt(cleanNum, 10);
      try {
        const matchedOrder = await prisma.order.findFirst({
          where: {
            userId,
            ...(!isNaN(parsedNum)
              ? { OR: [{ orderNumber: parsedNum }, { id: cleanNum }] }
              : { id: cleanNum }),
          },
          include: {
            branch: { select: { id: true, name: true } },
          },
        });
        if (matchedOrder) {
          branchId = matchedOrder.branchId;
          branchName = matchedOrder.branch?.name;
          orderTotal = matchedOrder.total;
          orderStatus = matchedOrder.status;
          orderCreatedAt = matchedOrder.createdAt.toISOString();
        } else if (category === "ORDER_ISSUE" || category === "PAYMENT_ISSUE") {
          res.status(404).json({ error: "لم يتم العثور على طلب بهذا الرقم مسجل في حسابك" });
          return;
        }
      } catch (_e) {}
    }

    const ticketData = {
      id: ticketId,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      category: category || "GENERAL",
      categoryLabel: categoryLabels[category] || "استفسار عام",
      subject: subject.trim(),
      message: message.trim(),
      orderNumber: orderNumber ? String(orderNumber).trim() : undefined,
      orderTotal,
      orderStatus,
      orderCreatedAt,
      branchId,
      branchName,
      status: "OPEN",
      adminNotes: "",
      branchNotes: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await prisma.systemSetting.upsert({
      where: { key: `support_ticket_${ticketId}` },
      update: { value: JSON.stringify(ticketData) },
      create: {
        key: `support_ticket_${ticketId}`,
        value: JSON.stringify(ticketData),
      },
    });

    notifySupportTicketCreated(ticketData);

    res.json({
      success: true,
      message: branchName
        ? `تم إرسال بلاغك إلى إدارة ${branchName} بنجاح، وسيتم مراجعته والرد عليك قريباً.`
        : "تم إرسال بلاغك لإدارة المنظومة بنجاح، وسيتم مراجعته والتواصل معك قريباً.",
      ticket: ticketData,
    });
  } catch (error) {
    console.error("Submit support ticket error:", error);
    res.status(500).json({ error: "فشل إرسال رسالة الدعم" });
  }
});

// 14.5 استعلام شكاوى وبلاغات العميل الحالية وحالتها اللحظية (مفلترة بالفرع عند الطلب)
router.get("/support-tickets", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const queryBranchId = typeof req.query.branchId === "string" ? req.query.branchId.trim() : "";
    const filterBranchId = req.user!.branchId || queryBranchId || "";

    const settings = await prisma.systemSetting.findMany({
      where: { key: { startsWith: "support_ticket_" } },
      orderBy: { createdAt: "desc" },
    });

    const userTickets = settings
      .map((s) => {
        try {
          return JSON.parse(s.value);
        } catch {
          return null;
        }
      })
      .filter((t: any) => {
        if (!t || t.userId !== userId) return false;
        if (filterBranchId) {
          return t.branchId === filterBranchId;
        }
        return true;
      });

    res.json({ success: true, tickets: userTickets });
  } catch (error) {
    console.error("Get customer support tickets error:", error);
    res.status(500).json({ error: "فشل استرجاع سجل الشكاوى" });
  }
});

export default router;
