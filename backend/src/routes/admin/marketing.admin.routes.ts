import { Router, Response } from "express";
import prisma from "../../prisma.js";
import { requireSuperAdmin, AuthRequest } from "../../middleware/auth.js";
import { 
  notifyBranchMenuChanged,
  notifyBannersUpdated,
  notifyPromosUpdated,
  notifyFlashDealsUpdated
} from "../../sockets/socketManager.js";

const router = Router();

router.use(requireSuperAdmin);

// ==========================================
// إدارة البانرات الإعلانية الترويجية (Banners)
// ==========================================

router.get("/banners", async (_req: AuthRequest, res: Response) => {
  try {
    const banners = await prisma.banner.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });
    res.json(banners);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع البانرات" });
  }
});

function sanitizeBannerLinkUrl(url: any): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|\/|#)/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

router.post("/banners", async (req: AuthRequest, res: Response) => {
  try {
    const { title, subtitle, imageUrl, badgeText, linkUrl, displayOrder, isActive } = req.body;
    if (!title) {
      res.status(400).json({ error: "عنوان البانر مطلوب" });
      return;
    }

    if (linkUrl && typeof linkUrl === "string" && linkUrl.trim() && !sanitizeBannerLinkUrl(linkUrl)) {
      res.status(400).json({ error: "رابط البانر غير صالح، يجب أن يبدأ بـ https:// أو http:// أو مسار داخلي /" });
      return;
    }

    const banner = await prisma.banner.create({
      data: {
        title: title.trim(),
        subtitle: subtitle ? subtitle.trim() : null,
        imageUrl: imageUrl ? imageUrl.trim() : "",
        badgeText: badgeText ? badgeText.trim() : null,
        linkUrl: sanitizeBannerLinkUrl(linkUrl),
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) || 0 : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    notifyBannersUpdated();

    res.status(201).json({ success: true, banner });
  } catch (error) {
    console.error("Create banner error:", error);
    res.status(500).json({ error: "فشل إنشاء البانر الإعلاني" });
  }
});

router.put("/banners/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { isActive, title, subtitle, imageUrl, badgeText, linkUrl, displayOrder } = req.body;

    if (linkUrl !== undefined && linkUrl && typeof linkUrl === "string" && linkUrl.trim() && !sanitizeBannerLinkUrl(linkUrl)) {
      res.status(400).json({ error: "رابط البانر غير صالح، يجب أن يبدأ بـ https:// أو http:// أو مسار داخلي /" });
      return;
    }

    const banner = await prisma.banner.update({
      where: { id },
      data: {
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
        title: title ? title.trim() : undefined,
        subtitle: subtitle !== undefined ? (subtitle ? subtitle.trim() : null) : undefined,
        imageUrl: imageUrl !== undefined ? imageUrl.trim() : undefined,
        badgeText: badgeText !== undefined ? (badgeText ? badgeText.trim() : null) : undefined,
        linkUrl: linkUrl !== undefined ? sanitizeBannerLinkUrl(linkUrl) : undefined,
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) || 0 : undefined,
      },
    });

    notifyBannersUpdated();

    res.json({ success: true, banner });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث البانر" });
  }
});

router.delete("/banners/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.banner.delete({ where: { id } });

    notifyBannersUpdated();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف البانر" });
  }
});

// ==========================================
// إدارة كوبونات الخصم (Promo Codes)
// ==========================================

function normalizeAdminPromoPhone(phone?: string | null): string {
  if (!phone) return "";
  let cleaned = String(phone).replace(/\D/g, "");
  if (cleaned.startsWith("0020")) cleaned = "0" + cleaned.slice(4);
  else if (cleaned.startsWith("20") && cleaned.length === 12) cleaned = "0" + cleaned.slice(2);
  return cleaned;
}

async function resolveAssignedPromoCustomer(
  assignedUserId?: string | null,
  assignedUserPhone?: string | null,
  assignedUserName?: string | null
): Promise<{
  assignedUserId: string | null;
  assignedUserPhone: string | null;
  assignedUserName: string | null;
}> {
  const cleanId = assignedUserId && String(assignedUserId).trim() && String(assignedUserId).trim() !== "null"
    ? String(assignedUserId).trim()
    : "";
  const rawPhone = assignedUserPhone && String(assignedUserPhone).trim() && String(assignedUserPhone).trim() !== "null"
    ? String(assignedUserPhone).trim()
    : "";
  const normPhone = normalizeAdminPromoPhone(rawPhone);
  const cleanName = assignedUserName && String(assignedUserName).trim() && String(assignedUserName).trim() !== "null"
    ? String(assignedUserName).trim()
    : null;

  if (cleanId) {
    const userById = await prisma.user.findUnique({
      where: { id: cleanId },
      select: { id: true, name: true, phone: true },
    });
    if (userById) {
      return {
        assignedUserId: userById.id,
        assignedUserPhone: normalizeAdminPromoPhone(userById.phone) || normPhone || null,
        assignedUserName: userById.name || cleanName,
      };
    }
  }

  if (normPhone) {
    const userByPhone = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: normPhone },
          ...(rawPhone !== normPhone ? [{ phone: rawPhone }] : []),
        ],
      },
      select: { id: true, name: true, phone: true },
    });
    if (userByPhone) {
      return {
        assignedUserId: userByPhone.id,
        assignedUserPhone: normalizeAdminPromoPhone(userByPhone.phone) || normPhone,
        assignedUserName: userByPhone.name || cleanName,
      };
    }
    return {
      assignedUserId: null,
      assignedUserPhone: normPhone,
      assignedUserName: cleanName,
    };
  }

  return {
    assignedUserId: null,
    assignedUserPhone: null,
    assignedUserName: null,
  };
}

router.get("/promo-codes", async (_req: AuthRequest, res: Response) => {
  try {
    const codes = await prisma.promoCode.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(codes);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع الكوبونات" });
  }
});

router.post("/promo-codes", async (req: AuthRequest, res: Response) => {
  try {
    const {
      code,
      discountType,
      value,
      minOrder,
      maxUses,
      oncePerUser,
      autoApply,
      showInDeals,
      assignedUserId,
      assignedUserPhone,
      assignedUserName,
      expiresAt,
      isActive,
      applicableBranchIds,
    } = req.body;

    const cleanCode = code ? String(code).trim().toUpperCase() : "";
    if (!cleanCode || cleanCode === "NULL" || cleanCode === "UNDEFINED" || value === undefined) {
      res.status(400).json({ error: "يرجى إدخال كود خصم صالح وقيمة الخصم" });
      return;
    }

    const parsedMaxUses = maxUses !== undefined && maxUses !== null && String(maxUses).trim() !== ""
      ? Math.max(1, parseInt(maxUses))
      : null;

    let formattedBranchIds: string | null = null;
    if (applicableBranchIds && Array.isArray(applicableBranchIds) && applicableBranchIds.length > 0) {
      formattedBranchIds = JSON.stringify(applicableBranchIds);
    } else if (typeof applicableBranchIds === 'string' && applicableBranchIds.trim() && applicableBranchIds !== 'ALL') {
      try {
        const parsed = JSON.parse(applicableBranchIds);
        if (Array.isArray(parsed) && parsed.length > 0) {
          formattedBranchIds = JSON.stringify(parsed);
        }
      } catch {
        const arr = applicableBranchIds.split(',').map(s => s.trim()).filter(Boolean);
        if (arr.length > 0) formattedBranchIds = JSON.stringify(arr);
      }
    }

    const resolvedCustomer = await resolveAssignedPromoCustomer(
      assignedUserId,
      assignedUserPhone,
      assignedUserName
    );
    const hasAssignedCustomer = Boolean(resolvedCustomer.assignedUserId || resolvedCustomer.assignedUserPhone);

    const created = await prisma.promoCode.create({
      data: {
        code: cleanCode,
        discountType: (discountType === "PERCENT" || discountType === "PERCENTAGE") ? "PERCENT" : "FIXED",
        value: parseFloat(value) || 10,
        minOrder: parseFloat(minOrder) || 0,
        maxUses: parsedMaxUses,
        oncePerUser: Boolean(oncePerUser),
        autoApply: Boolean(autoApply),
        showInDeals: showInDeals !== undefined ? Boolean(showInDeals) : !hasAssignedCustomer,
        assignedUserId: resolvedCustomer.assignedUserId,
        assignedUserPhone: resolvedCustomer.assignedUserPhone,
        assignedUserName: resolvedCustomer.assignedUserName,
        applicableBranchIds: formattedBranchIds,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    notifyPromosUpdated();

    res.status(201).json({ success: true, promoCode: created });
  } catch (error) {
    console.error("Create promo code error:", error);
    res.status(500).json({ error: "فشل إنشاء كوبون الخصم (قد يكون الكود مسجل بالفعل)" });
  }
});

router.put("/promo-codes/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const {
      code,
      discountType,
      value,
      minOrder,
      maxUses,
      oncePerUser,
      autoApply,
      showInDeals,
      assignedUserId,
      assignedUserPhone,
      assignedUserName,
      expiresAt,
      isActive,
      applicableBranchIds,
    } = req.body;

    const updateData: any = {};
    if (code !== undefined && String(code).trim()) {
      const cleanCode = String(code).trim().toUpperCase();
      if (cleanCode === "NULL" || cleanCode === "UNDEFINED") {
        res.status(400).json({ error: "يرجى إدخال كود خصم صالح" });
        return;
      }
      updateData.code = cleanCode;
    }
    if (discountType !== undefined) {
      updateData.discountType = (discountType === "PERCENT" || discountType === "PERCENTAGE") ? "PERCENT" : "FIXED";
    }
    if (value !== undefined) {
      updateData.value = Math.max(0, parseFloat(value) || 0);
    }
    if (minOrder !== undefined) {
      updateData.minOrder = Math.max(0, parseFloat(minOrder) || 0);
    }
    if (maxUses !== undefined) {
      updateData.maxUses = maxUses !== null && String(maxUses).trim() !== "" && Number(maxUses) > 0
        ? parseInt(maxUses)
        : null;
    }
    if (oncePerUser !== undefined) {
      updateData.oncePerUser = Boolean(oncePerUser);
    }
    if (autoApply !== undefined) {
      updateData.autoApply = Boolean(autoApply);
    }
    if (showInDeals !== undefined) {
      updateData.showInDeals = Boolean(showInDeals);
    }
    if (assignedUserId !== undefined || assignedUserPhone !== undefined) {
      const resolvedCustomer = await resolveAssignedPromoCustomer(
        assignedUserId,
        assignedUserPhone,
        assignedUserName
      );
      updateData.assignedUserId = resolvedCustomer.assignedUserId;
      updateData.assignedUserPhone = resolvedCustomer.assignedUserPhone;
      updateData.assignedUserName = resolvedCustomer.assignedUserName;
    }
    if (expiresAt !== undefined) {
      updateData.expiresAt = expiresAt ? new Date(expiresAt) : null;
    }
    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }
    if (applicableBranchIds !== undefined) {
      if (applicableBranchIds && Array.isArray(applicableBranchIds) && applicableBranchIds.length > 0) {
        updateData.applicableBranchIds = JSON.stringify(applicableBranchIds);
      } else if (typeof applicableBranchIds === 'string' && applicableBranchIds.trim() && applicableBranchIds !== 'ALL') {
        try {
          const parsed = JSON.parse(applicableBranchIds);
          updateData.applicableBranchIds = Array.isArray(parsed) && parsed.length > 0 ? JSON.stringify(parsed) : null;
        } catch {
          const arr = applicableBranchIds.split(',').map(s => s.trim()).filter(Boolean);
          updateData.applicableBranchIds = arr.length > 0 ? JSON.stringify(arr) : null;
        }
      } else {
        updateData.applicableBranchIds = null;
      }
    }

    const updated = await prisma.promoCode.update({
      where: { id },
      data: updateData,
    });

    notifyPromosUpdated();

    res.json({ success: true, promoCode: updated });
  } catch (error) {
    console.error("Update promo code error:", error);
    res.status(500).json({ error: "فشل تحديث بيانات الكوبون" });
  }
});

router.delete("/promo-codes/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    await prisma.promoCode.delete({ where: { id } });

    notifyPromosUpdated();

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف الكوبون" });
  }
});

// ==========================================
// إدارة عروض الفلاش والبريك الموقوتة (Flash Deals)
// ==========================================

router.get("/flash-deals", async (_req: AuthRequest, res: Response) => {
  try {
    const deals = await prisma.flashDeal.findMany({
      include: {
        branch: {
          select: { id: true, name: true, slug: true, logoUrl: true }
        }
      },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }]
    });
    res.json(deals);
  } catch (error) {
    console.error("Get admin flash deals error:", error);
    res.status(500).json({ error: "فشل استرجاع عروض الفلاش" });
  }
});

router.post("/flash-deals", async (req: AuthRequest, res: Response) => {
  try {
    const {
      title,
      subtitle,
      dealType,
      branchId,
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
      displayOrder
    } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: "عنوان العرض مطلوب" });
      return;
    }

    const resolvedExpiresAt = expiresAt
      ? new Date(expiresAt)
      : new Date(Date.now() + 365 * 24 * 3600 * 1000);

    const origPrice = originalPrice !== undefined && originalPrice !== "" && !isNaN(Number(originalPrice)) ? Number(originalPrice) : null;
    const discPrice = discountPrice !== undefined && discountPrice !== "" && !isNaN(Number(discountPrice)) ? Number(discountPrice) : null;
    let discPercent = discountPercent !== undefined && discountPercent !== "" && !isNaN(Number(discountPercent)) ? parseInt(discountPercent) : null;
    if (!discPercent && origPrice && discPrice && origPrice > discPrice) {
      discPercent = Math.round(((origPrice - discPrice) / origPrice) * 100);
    }

    const deal = await prisma.flashDeal.create({
      data: {
        title: title.trim(),
        subtitle: subtitle ? subtitle.trim() : null,
        dealType: dealType || "COMBO",
        branchId: branchId && String(branchId).trim() ? String(branchId).trim() : null,
        menuItemId: menuItemId && String(menuItemId).trim() ? String(menuItemId).trim() : null,
        originalPrice: origPrice,
        discountPrice: discPrice,
        discountPercent: discPercent,
        promoCode: promoCode && String(promoCode).trim() && !["null", "undefined"].includes(String(promoCode).trim().toLowerCase())
          ? String(promoCode).trim().toUpperCase()
          : null,
        badgeText: badgeText ? badgeText.trim() : "عرض البريك 🔥",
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
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) || 0 : 0
      },
      include: {
        branch: { select: { id: true, name: true, slug: true, logoUrl: true } }
      }
    });

    notifyFlashDealsUpdated();
    if (deal.branchId) {
      notifyBranchMenuChanged(deal.branchId);
    }

    res.status(201).json({ success: true, deal });
  } catch (error) {
    console.error("Create flash deal error:", error);
    res.status(500).json({ error: "فشل إنشاء عرض الفلاش" });
  }
});

router.put("/flash-deals/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const {
      title,
      subtitle,
      dealType,
      branchId,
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
      displayOrder
    } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: "عنوان العرض مطلوب" });
      return;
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
        title: title.trim(),
        subtitle: subtitle ? subtitle.trim() : null,
        dealType: dealType || "COMBO",
        branchId: branchId && String(branchId).trim() ? String(branchId).trim() : null,
        menuItemId: menuItemId && String(menuItemId).trim() ? String(menuItemId).trim() : null,
        originalPrice: origPrice,
        discountPrice: discPrice,
        discountPercent: discPercent,
        promoCode: promoCode && String(promoCode).trim() && !["null", "undefined"].includes(String(promoCode).trim().toLowerCase())
          ? String(promoCode).trim().toUpperCase()
          : null,
        badgeText: badgeText ? badgeText.trim() : "عرض البريك 🔥",
        imageUrl: imageUrl ? imageUrl.trim() : null,
        maxQuantity: isUnlimited ? null : (maxQuantity !== undefined && maxQuantity !== "" && !isNaN(Number(maxQuantity)) ? Math.max(1, parseInt(maxQuantity)) : null),
        isUnlimited: isUnlimited !== undefined ? Boolean(isUnlimited) : undefined,
        maxPerUser: maxPerUser !== undefined ? (maxPerUser !== "" && !isNaN(Number(maxPerUser)) ? Math.max(1, parseInt(maxPerUser)) : null) : undefined,
        isRecurring: isRecurring !== undefined ? Boolean(isRecurring) : undefined,
        recurringDays: recurringDays !== undefined ? (recurringDays ? String(recurringDays).trim() : null) : undefined,
        dailyStartTime: dailyStartTime !== undefined ? (dailyStartTime ? String(dailyStartTime).trim() : null) : undefined,
        dailyEndTime: dailyEndTime !== undefined ? (dailyEndTime ? String(dailyEndTime).trim() : null) : undefined,
        ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(displayOrder !== undefined ? { displayOrder: parseInt(displayOrder) || 0 } : {})
      },
      include: {
        branch: { select: { id: true, name: true, slug: true, logoUrl: true } }
      }
    });

    notifyFlashDealsUpdated();
    if (updated.branchId) {
      notifyBranchMenuChanged(updated.branchId);
    }

    res.json({ success: true, deal: updated });
  } catch (error) {
    console.error("Update flash deal error:", error);
    res.status(500).json({ error: "فشل تحديث عرض الفلاش" });
  }
});

router.delete("/flash-deals/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.flashDeal.findUnique({ where: { id } });
    await prisma.flashDeal.delete({ where: { id } });

    notifyFlashDealsUpdated();
    if (existing?.branchId) {
      notifyBranchMenuChanged(existing.branchId);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Delete flash deal error:", error);
    res.status(500).json({ error: "فشل حذف عرض الفلاش" });
  }
});

router.patch("/flash-deals/:id/toggle", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const deal = await prisma.flashDeal.findUnique({ where: { id } });
    if (!deal) {
      res.status(404).json({ error: "عرض الفلاش غير موجود" });
      return;
    }

    const updated = await prisma.flashDeal.update({
      where: { id },
      data: { isActive: !deal.isActive }
    });

    notifyFlashDealsUpdated();
    if (updated.branchId) {
      notifyBranchMenuChanged(updated.branchId);
    }

    res.json({ success: true, isActive: updated.isActive });
  } catch (error) {
    console.error("Toggle flash deal error:", error);
    res.status(500).json({ error: "فشل تغيير حالة عرض الفلاش" });
  }
});

export default router;
