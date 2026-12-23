import { Router, Request, Response } from "express";
import prisma from "../../prisma.js";
import { isBranchOnline } from "../../sockets/socketManager.js";
import {
  getLoyaltySettings,
  getRestaurantLocationSettings,
  getContactChannelsSettings,
} from "../../services/settings.service.js";
import {
  isFlashDealCurrentlyActive,
  getDealStockInfo,
} from "../../services/flashDeal.service.js";
import {
  sanitizeIncomingPromoCode,
  isPromoBoundToSpecificCustomer,
  doesCustomerMatchBoundPromo,
  isPromoValidForBranch,
  extractOptionalCustomerUser,
  isBranchWithinWorkingHours,
  computeBranchCrowdInfo,
} from "./customer.helpers.js";

const router = Router();

// جلب إعدادات قنوات التواصل (قسم انضم كشريك بالصفحة الرئيسية)
router.get("/public/contact-channels", async (_req: Request, res: Response) => {
  try {
    const settings = await getContactChannelsSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع إعدادات قنوات التواصل" });
  }
});

// جلب موقع المطعم الرئيسي والخرائط للعملاء والطيارين
router.get("/public/restaurant-location", async (_req: Request, res: Response) => {
  try {
    const settings = await getRestaurantLocationSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع موقع المطعم" });
  }
});

// جلب رقم واتساب الدعم الفني العام للطلاب
router.get("/public/support-contact", async (_req: Request, res: Response) => {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "support_whatsapp_phone" },
    });
    const rawPhone = setting?.value?.trim() || "01016629986";
    let cleanPhone = rawPhone.replace(/\D/g, "");
    if (cleanPhone.startsWith("0")) cleanPhone = "2" + cleanPhone;
    else if (!cleanPhone.startsWith("2") && cleanPhone.length === 10) cleanPhone = "20" + cleanPhone;

    res.json({
      whatsappPhone: rawPhone,
      cleanPhone,
      whatsappUrl: `https://wa.me/${cleanPhone}`,
    });
  } catch (error) {
    res.json({
      whatsappPhone: "01016629986",
      cleanPhone: "201016629986",
      whatsappUrl: "https://wa.me/201016629986",
    });
  }
});

// جلب إعدادات نظام نقاط الولاء والكاش باك للعملاء
router.get("/public/loyalty-settings", async (_req: Request, res: Response) => {
  try {
    const settings = await getLoyaltySettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع إعدادات نظام النقاط" });
  }
});

// جلب ملف الـ PWA Manifest المخصص للمطعم أو المنصة
router.get("/manifest", async (req: Request, res: Response) => {
  try {
    const rawBranchParam = (req.query.branch || req.query.r || req.query.slug) as string | undefined;
    const branchParam = typeof rawBranchParam === "string" ? rawBranchParam.trim() : "";
    if (branchParam) {
      const branch = await prisma.branch.findFirst({
        where: {
          OR: [
            { slug: { equals: branchParam, mode: "insensitive" } },
            { id: branchParam },
            { name: { equals: branchParam, mode: "insensitive" } },
          ],
          isActive: true,
        },
      });

      if (branch) {
        const branchKey = branch.slug || branch.id;
        const manifest = {
          name: `${branch.name} | UniFood`,
          short_name: branch.name,
          description: `اطلب وجبتك المفضلة من ${branch.name} مباشرة من تطبيق الموبايل`,
          start_url: `/${encodeURIComponent(branchKey)}`,
          scope: `/${encodeURIComponent(branchKey)}/`,
          id: `/${encodeURIComponent(branchKey)}`,
          display: "standalone",
          display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
          prefer_related_applications: false,
          launch_handler: {
            client_mode: "auto",
          },
          background_color: "#ffffff",
          theme_color: "#4f46e5",
          orientation: "portrait",
          dir: "rtl",
          lang: "ar",
          icons: [
            {
              src: `/api/branch-icon/${encodeURIComponent(branchKey)}-192.png`,
              sizes: "192x192",
              type: "image/png",
              purpose: "any",
            },
            {
              src: `/api/branch-icon/${encodeURIComponent(branchKey)}-512.png`,
              sizes: "512x512",
              type: "image/png",
              purpose: "any",
            },
            {
              src: `/api/branch-icon/${encodeURIComponent(branchKey)}-192.png?maskable=1`,
              sizes: "192x192",
              type: "image/png",
              purpose: "maskable",
            },
            {
              src: `/api/branch-icon/${encodeURIComponent(branchKey)}-512.png?maskable=1`,
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        };
        res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
        return res.json(manifest);
      }
    }

    const defaultManifest = {
      name: "UniFood | يونيفود - منصة طلب وتوصيل الطعام",
      short_name: "UniFood",
      description: "منصة طلب وتوصيل الوجبات السريعة وخدمة الطلب الجماعي",
      start_url: "/?installed=1",
      scope: "/",
      id: "/",
      display: "standalone",
      display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
      handle_links: "preferred",
      launch_handler: {
        client_mode: ["navigate-existing", "auto"],
      },
      background_color: "#f8fafc",
      theme_color: "#4f46e5",
      orientation: "portrait",
      dir: "rtl",
      lang: "ar",
      icons: [
        {
          src: "/logo.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any maskable",
        },
        {
          src: "/logo.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
    };
    res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
    return res.json(defaultManifest);
  } catch (error) {
    console.error("Get manifest error:", error);
    res.status(500).json({ error: "فشل استخراج ملف التطبيق" });
  }
});

// جلب بيانات صفحة تثبيت التطبيق APK المخصصة لمطعم أو للمنصة العامة
const getApkMetaHandler = async (req: Request, res: Response) => {
  try {
    const rawParam = req.params.slug;
    const rawSlug =
      (Array.isArray(rawParam) ? rawParam[0] : rawParam) ||
      (req.query.slug as string) ||
      (req.query.branch as string) ||
      (req.query.r as string);
    let slug = typeof rawSlug === "string" ? rawSlug.trim() : "";
    if (slug) {
      try {
        slug = decodeURIComponent(slug).trim();
      } catch {}
    }
    if (!slug) {
      const totalBranches = await prisma.branch.count({ where: { isActive: true } });
      return res.json({
        isBranch: false,
        name: "UniFood",
        title: "تطبيق UniFood لطلب وتوصيل الوجبات",
        subtitle: "أشهى المطاعم والوجبات السريعة بين يديك - اطلب واستلم فوراً",
        logoUrl: "/logo.png",
        totalBranches,
        appFeatures: [
          { title: "طلب جماعي تشاركي", desc: "اطلب أكلك أنت وأصدقاؤك أو زملاء العمل في سلة واحدة بدون حيرة الحسابات" },
          { title: "توصيل سريع ومباشر", desc: "استلم وجبتك عند باب بيتك أو مكان عملك مع تتبع مباشر لكابتن التوصيل" },
          { title: "عروض يومية وفلاش ديلز", desc: "خصومات حصرية يومية تبدأ من 20% وحتى 50%" },
          { title: "تنبيهات صوتية فورية", desc: "إشعار عند قبول الطلب، بدء التجهيز، وخروج كابتن التوصيل إليك" },
        ],
      });
    }

    const branch = await prisma.branch.findFirst({
      where: {
        OR: [
          { slug: { equals: slug, mode: "insensitive" } },
          { id: slug },
          { name: { equals: slug, mode: "insensitive" } },
          { name: { contains: slug, mode: "insensitive" } },
        ],
        isActive: true,
      },
      include: {
        categories: {
          orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
          take: 3,
          include: {
            items: {
              where: { isAvailable: true },
              orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
              take: 4,
            },
          },
        },
      },
    });

    if (!branch) {
      return res.status(404).json({ error: "المطعم غير موجود أو تم إيقافه مؤقتاً" });
    }

    const featuredItems: any[] = [];
    branch.categories.forEach((cat) => {
      cat.items.forEach((it) => {
        if (featuredItems.length < 6) {
          featuredItems.push({
            id: it.id,
            name: it.name,
            basePrice: it.basePrice,
            imageUrl: it.imageUrl,
          });
        }
      });
    });

    res.json({
      isBranch: true,
      branchId: branch.id,
      slug: branch.slug || branch.id,
      name: branch.name,
      title: `تطبيق ${branch.name}`,
      subtitle: `التطبيق الرسمي المباشر لمطعم ${branch.name}`,
      logoUrl: branch.logoUrl,
      address: branch.address,
      deliveryFee: branch.deliveryFee,
      operationalStatus: branch.operationalStatus,
      openingTime: branch.openingTime,
      closingTime: branch.closingTime,
      apkStatus: (branch as any).apkStatus || "NONE",
      apkUrl: (branch as any).apkUrl || null,
      apkSizeBytes: (branch as any).apkSizeBytes || null,
      apkBuiltAt: (branch as any).apkBuiltAt || null,
      featuredItems,
      appFeatures: [
        { title: "منيو المطعم كاملاً", desc: `تصفح كل أصناف ${branch.name} وأحجامها وإضافاتها في ثواني` },
        { title: "طلب مسبق واستلام فوري", desc: "اطلب واستلم طلبك جاهز وساخن فور وصولك بدون انتظار في الطابور" },
        { title: "عروض وتخفيضات خاصة", desc: `عروض فلاش ديلز وكوبونات حصرية لعملاء تطبيق ${branch.name}` },
        { title: "تثبيت سريع وخفيف", desc: "تطبيق سريع جداً على شاشة هاتفك لا يستهلك باقة ولا مساحة تخزين" },
      ],
    });
  } catch (error) {
    console.error("Get APK meta error:", error);
    res.status(500).json({ error: "فشل استرجاع بيانات التطبيق" });
  }
};

router.get("/apk-meta", getApkMetaHandler);
router.get("/apk-meta/:slug", getApkMetaHandler);

// بث مباشر لملف APK الخاص بالمتجر (لتجاوز قيود CORS وتوفير شريط تقدم تحميل حقيقي بالبايت % في المتصفح)
router.get("/apk-download/:slug", async (req: Request, res: Response) => {
  try {
    const rawSlug = typeof req.params.slug === "string" ? decodeURIComponent(req.params.slug).trim() : "";
    if (!rawSlug) {
      res.status(400).json({ error: "رابط المتجر غير صالح" });
      return;
    }

    const branch = await prisma.branch.findFirst({
      where: {
        OR: [
          { slug: { equals: rawSlug, mode: "insensitive" } },
          { id: rawSlug },
          { name: { equals: rawSlug, mode: "insensitive" } },
        ],
      },
      select: { slug: true, id: true, apkStatus: true, apkUrl: true, apkSizeBytes: true },
    });

    if (!branch || branch.apkStatus !== "READY" || !branch.apkUrl) {
      res.status(404).json({ error: "ملف APK لهذا المتجر غير جاهز بعد" });
      return;
    }

    const upstream = await fetch(branch.apkUrl, { redirect: "follow" });
    if (!upstream.ok || !upstream.body) {
      res.status(502).json({ error: "تعذر جلب ملف APK من الخادم البعيد" });
      return;
    }

    const safeFileSlug = (branch.slug || branch.id).replace(/[^a-zA-Z0-9_-]/g, "_");
    res.setHeader("Content-Type", "application/vnd.android.package-archive");
    res.setHeader("Content-Disposition", `attachment; filename="UniFood-${safeFileSlug}.apk"`);
    res.setHeader("Cache-Control", "public, max-age=300");
    const contentLength = upstream.headers.get("content-length") || (branch.apkSizeBytes ? String(branch.apkSizeBytes) : "");
    if (contentLength) {
      res.setHeader("Content-Length", contentLength);
    }

    const { Readable } = await import("stream");
    const nodeStream = Readable.fromWeb(upstream.body as any);
    nodeStream.on("error", () => {
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    nodeStream.pipe(res);
  } catch (error) {
    console.error("APK download proxy error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "فشل تحميل ملف APK" });
    }
  }
});

// 0. استعراض البانرات الإعلانية الترويجية
router.get("/banners", async (_req: Request, res: Response) => {
  try {
    const banners = await prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
    });
    res.json(banners);
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع البانرات الإعلانية" });
  }
});

// 0.5 التحقق من صلاحية كود الخصم للطلاب (شامل عدد مرات الاستخدام وشرط المرة الواحدة وتخصيص العميل)
router.post("/promo-codes/validate", async (req: Request, res: Response) => {
  try {
    const { code, subtotal, branchId } = req.body;
    const cleanCode = sanitizeIncomingPromoCode(code);
    if (!cleanCode) {
      res.status(400).json({ error: "يرجى إدخال كود الخصم" });
      return;
    }

    const promo = await prisma.promoCode.findUnique({
      where: { code: cleanCode },
    });

    if (!promo || !promo.isActive) {
      res.status(404).json({ error: "كود الخصم غير صالح أو غير مفعل" });
      return;
    }

    if (promo.expiresAt && new Date() > promo.expiresAt) {
      res.status(400).json({ error: "انتهت صلاحية كود الخصم هذا" });
      return;
    }

    if (promo.maxUses !== null && promo.maxUses !== undefined && promo.usedCount >= promo.maxUses) {
      res.status(400).json({ error: "عذراً، تم استنفاد الحد الأقصى لعدد مرات استخدام هذا الكوبون" });
      return;
    }

    // التحقق من نطاق الفروع المسموح بها لهذا الكوبون (فروع معينة أو الكل)
    if (!isPromoValidForBranch(promo, branchId)) {
      res.status(400).json({ error: "كود الخصم هذا مخصص لمطاعم وفروع محددة فقط ولا ينطبق على هذا المطعم" });
      return;
    }

    const authUser = await extractOptionalCustomerUser(req);

    // التحقق من ربط الكوبون بعميل محدد (لا يستخدمه غيره)
    if (isPromoBoundToSpecificCustomer(promo)) {
      if (!authUser) {
        res.status(401).json({ error: "هذا الكوبون مخصص لحساب عميل محدد، يرجى تسجيل الدخول أولاً لتطبيقه" });
        return;
      }
      if (!doesCustomerMatchBoundPromo(promo, authUser)) {
        res.status(403).json({ error: "عذراً، كود الخصم هذا مخصص لعميل محدد ولا يمكن استخدامه من حساب آخر" });
        return;
      }
    }

    // التحقق من شرط الاستخدام لمرة واحدة لكل عميل إذا كان مسجلاً للدخول
    if (promo.oncePerUser && authUser) {
      const previousUses = await prisma.order.count({
        where: {
          userId: authUser.id,
          promoCode: { equals: promo.code, mode: "insensitive" },
          status: { notIn: ["REJECTED", "CANCELLED"] },
        },
      });
      if (previousUses > 0) {
        res.status(400).json({ error: "لقد قمت باستخدام كود الخصم هذا مسبقاً (متاح لمرة واحدة لكل عميل)" });
        return;
      }
    }

    const sub = parseFloat(subtotal) || 0;
    if (sub < promo.minOrder) {
      res.status(400).json({ error: `الحد الأدنى لتطبيق هذا الكود هو ${promo.minOrder} ج.م` });
      return;
    }

    let discount = 0;
    if (promo.discountType === "FREE_DELIVERY") {
      let branchDelivFee = promo.value || 0;
      if (branchId) {
        const b = await prisma.branch.findUnique({
          where: { id: String(branchId) },
          select: { deliveryFee: true },
        });
        if (b && typeof b.deliveryFee === "number") {
          branchDelivFee = b.deliveryFee;
        }
      }
      discount = Math.max(0, branchDelivFee);
    } else if (promo.discountType === "PERCENT" || promo.discountType === "PERCENTAGE") {
      discount = Math.round((sub * promo.value) / 100);
    } else {
      discount = Math.min(sub, promo.value);
    }

    res.json({
      success: true,
      valid: true,
      code: promo.code,
      discount,
      discountType: promo.discountType,
      value: promo.value,
      minOrder: promo.minOrder,
      maxUses: promo.maxUses,
      usedCount: promo.usedCount,
      oncePerUser: promo.oncePerUser,
      autoApply: promo.autoApply,
      isPersonal: isPromoBoundToSpecificCustomer(promo),
    });
  } catch (error) {
    res.status(500).json({ error: "فشل التحقق من كود الخصم" });
  }
});

// 0.6 جلب أفضل كوبون خصم تلقائي (Auto-Apply) مؤهل للعميل والمطعم الحالي في شاشة الدفع
router.get("/promo-codes/auto-eligible", async (req: Request, res: Response) => {
  try {
    const branchId = req.query.branchId ? String(req.query.branchId).trim() : "";
    const sub = parseFloat(String(req.query.subtotal || "0")) || 0;
    const now = new Date();

    const authUser = await extractOptionalCustomerUser(req);

    const autoCandidates = await prisma.promoCode.findMany({
      where: {
        isActive: true,
        autoApply: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (autoCandidates.length === 0) {
      res.json({ success: true, promo: null });
      return;
    }

    let usedCodesSet = new Set<string>();
    if (authUser) {
      const prevPromoOrders = await prisma.order.findMany({
        where: {
          userId: authUser.id,
          promoCode: { not: null },
          status: { notIn: ["REJECTED", "CANCELLED"] },
        },
        select: { promoCode: true },
      });
      usedCodesSet = new Set(
        prevPromoOrders
          .map((o) => (o.promoCode ? o.promoCode.trim().toUpperCase() : ""))
          .filter(Boolean)
      );
    }

    const eligible: Array<{ promo: any; discount: number; isPersonal: boolean }> = [];

    for (const p of autoCandidates) {
      if (p.expiresAt && now > new Date(p.expiresAt)) continue;
      if (p.maxUses !== null && p.maxUses !== undefined && p.usedCount >= p.maxUses) continue;
      if (!isPromoValidForBranch(p, branchId)) continue;

      const isPersonal = isPromoBoundToSpecificCustomer(p);
      if (isPersonal) {
        if (!authUser || !doesCustomerMatchBoundPromo(p, authUser)) continue;
      }

      if (p.oncePerUser) {
        if (!authUser) continue;
        if (usedCodesSet.has(p.code.trim().toUpperCase())) continue;
      }

      if (sub < (p.minOrder || 0)) continue;

      const discount =
        p.discountType === "PERCENT" || p.discountType === "PERCENTAGE"
          ? Math.round((sub * p.value) / 100)
          : Math.min(sub, p.value);

      if (discount <= 0) continue;

      eligible.push({ promo: p, discount, isPersonal });
    }

    if (eligible.length === 0) {
      res.json({ success: true, promo: null });
      return;
    }

    eligible.sort((a, b) => {
      if (a.isPersonal !== b.isPersonal) return a.isPersonal ? -1 : 1;
      return b.discount - a.discount;
    });

    const best = eligible[0];
    res.json({
      success: true,
      promo: {
        code: best.promo.code,
        discount: best.discount,
        discountType: best.promo.discountType,
        value: best.promo.value,
        minOrder: best.promo.minOrder || 0,
        oncePerUser: Boolean(best.promo.oncePerUser),
        autoApply: true,
        isPersonal: best.isPersonal,
      },
    });
  } catch (error) {
    console.error("Get auto-eligible promo error:", error);
    res.json({ success: true, promo: null });
  }
});

// 0.8 عروض الفلاش الموقوتة والكوبونات المتاحة في قسم العروض
router.get("/flash-deals", async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const authUser = await extractOptionalCustomerUser(req);

    let usedCodesSet = new Set<string>();
    if (authUser) {
      try {
        const prevOrders = await prisma.order.findMany({
          where: {
            userId: authUser.id,
            promoCode: { not: null },
            status: { notIn: ["REJECTED", "CANCELLED"] },
          },
          select: { promoCode: true },
        });
        usedCodesSet = new Set(
          prevOrders
            .map((o) => sanitizeIncomingPromoCode(o.promoCode))
            .filter(Boolean)
        );
      } catch (_e) {}
    }

    let allPromos: any[] = [];
    let allBranchesMap: Record<string, any> = {};
    try {
      const [promosList, branchesList] = await Promise.all([
        prisma.promoCode.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.branch.findMany({
          where: { isActive: true },
          select: { id: true, name: true, slug: true, logoUrl: true },
        }),
      ]);
      allPromos = promosList || [];
      allBranchesMap = Object.fromEntries((branchesList || []).map((b) => [b.id, b]));
    } catch (_e) {}

    const promoByCodeMap: Record<string, any> = {};
    for (const p of allPromos) {
      const clean = sanitizeIncomingPromoCode(p.code);
      if (clean) promoByCodeMap[clean] = p;
    }

    const isPromoVisibleInPublicDeals = (p: any): boolean => {
      if (!p || !p.isActive) return false;
      if (p.showInDeals === false) return false;
      if (p.expiresAt && new Date(p.expiresAt) <= now) return false;
      if (p.maxUses !== null && p.maxUses !== undefined && p.usedCount >= p.maxUses) return false;
      if (isPromoBoundToSpecificCustomer(p) && !doesCustomerMatchBoundPromo(p, authUser)) return false;
      if (p.oncePerUser && authUser && usedCodesSet.has(sanitizeIncomingPromoCode(p.code))) return false;
      return true;
    };

    let customDeals: any[] = [];
    const flashDealPromoCodesSet = new Set<string>();

    try {
      const allActiveDeals = await prisma.flashDeal.findMany({
        where: {
          isActive: true,
        },
        include: {
          branch: { select: { id: true, name: true, slug: true, logoUrl: true } },
        },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      });

      const activeCustomDeals = allActiveDeals.filter((d) => {
        if (!isFlashDealCurrentlyActive(d, now)) return false;
        const cleanDealCode = sanitizeIncomingPromoCode(d.promoCode);
        if (cleanDealCode) {
          const linkedPromo = promoByCodeMap[cleanDealCode];
          if (linkedPromo && !isPromoVisibleInPublicDeals(linkedPromo)) {
            return false;
          }
        }
        return true;
      });

      const itemIdsToFetch = Array.from(new Set(activeCustomDeals.map((d) => d.menuItemId).filter(Boolean))) as string[];
      let fetchedItemsMap: Record<string, any> = {};
      if (itemIdsToFetch.length > 0) {
        try {
          const itemsData = await prisma.menuItem.findMany({
            where: { id: { in: itemIdsToFetch }, isAvailable: true },
            include: {
              sizes: true,
              modifierGroupLinks: {
                include: {
                  group: {
                    include: {
                      options: { where: { isAvailable: true } },
                    },
                  },
                },
              },
            },
          });
          fetchedItemsMap = Object.fromEntries(itemsData.map((it) => [it.id, it]));
        } catch (_errItems) {}
      }

      customDeals = activeCustomDeals.map((d) => {
        const stockInfo = getDealStockInfo(d);
        const linkedItem = d.menuItemId ? fetchedItemsMap[d.menuItemId] : null;
        const cleanDealCode = sanitizeIncomingPromoCode(d.promoCode) || null;
        if (cleanDealCode) flashDealPromoCodesSet.add(cleanDealCode);

        return {
          id: `custom_${d.id}`,
          dbId: d.id,
          type: d.dealType,
          title: d.title,
          subtitle: d.subtitle,
          originalPrice: d.originalPrice,
          discountPrice: d.discountPrice,
          price: d.discountPrice || d.originalPrice,
          discountPercent: d.discountPercent,
          promoCode: cleanDealCode,
          code: cleanDealCode,
          badgeText: d.badgeText || "عرض البريك 🔥",
          imageUrl: d.imageUrl || linkedItem?.imageUrl || null,
          expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
          maxUses: stockInfo.isUnlimited ? 9999 : (d.maxQuantity || 50),
          usedCount: d.soldQuantity || 0,
          remainingUses: stockInfo.remainingQuantity,
          isUnlimited: stockInfo.isUnlimited,
          maxPerUser: d.maxPerUser || null,
          isRecurring: Boolean(d.isRecurring),
          recurringDays: d.recurringDays,
          dailyStartTime: d.dailyStartTime,
          dailyEndTime: d.dailyEndTime,
          targetBranch: d.branch,
          branchId: d.branchId,
          menuItemId: d.menuItemId,
          item: linkedItem
            ? {
                ...linkedItem,
                originalBasePrice: d.originalPrice || linkedItem.basePrice,
                basePrice: d.discountPrice || linkedItem.basePrice,
              }
            : null,
        };
      });
    } catch (_e) {}

    const publicPromoCards = allPromos
      .filter((p) => {
        const clean = sanitizeIncomingPromoCode(p.code);
        if (!clean || flashDealPromoCodesSet.has(clean)) return false;
        return isPromoVisibleInPublicDeals(p);
      })
      .map((p) => {
        const clean = sanitizeIncomingPromoCode(p.code);
        const isPercent = p.discountType === "PERCENT" || p.discountType === "PERCENTAGE";
        let targetBranch: any = null;
        let singleBranchId: string | null = null;
        if (p.applicableBranchIds) {
          try {
            const parsed = JSON.parse(p.applicableBranchIds);
            if (Array.isArray(parsed) && parsed.length === 1 && allBranchesMap[parsed[0]]) {
              targetBranch = allBranchesMap[parsed[0]];
              singleBranchId = parsed[0];
            }
          } catch {}
        }
        const isUnlimited = !p.maxUses;
        const remainingUses = isUnlimited ? 999 : Math.max(0, p.maxUses - (p.usedCount || 0));

        return {
          id: `promo_${p.id}`,
          dbId: p.id,
          type: "PROMO",
          title: isPercent ? `كوبون خصم ${p.value}%` : `كوبون خصم ${p.value} ج.م`,
          subtitle:
            p.minOrder > 0
              ? `للطلبات بقيمة ${p.minOrder} ج.م أو أكثر${targetBranch ? ` • ${targetBranch.name}` : " • متاح للمطاعم المشتركة"}`
              : targetBranch
              ? `متاح للطلب من ${targetBranch.name}`
              : "متاح للاستخدام في شاشة الدفع",
          originalPrice: null,
          discountPrice: null,
          price: null,
          discountPercent: isPercent ? p.value : null,
          promoCode: clean,
          code: clean,
          badgeText: p.autoApply ? "خصم تلقائي ⚡" : "كوبون خصم 🎟️",
          imageUrl: null,
          expiresAt: p.expiresAt ? new Date(p.expiresAt).toISOString() : null,
          maxUses: isUnlimited ? 9999 : p.maxUses,
          usedCount: p.usedCount || 0,
          remainingUses,
          isUnlimited,
          maxPerUser: p.oncePerUser ? 1 : null,
          isRecurring: false,
          recurringDays: null,
          dailyStartTime: null,
          dailyEndTime: null,
          targetBranch,
          branchId: singleBranchId,
          menuItemId: null,
          item: null,
        };
      });

    const combinedDeals = [...customDeals, ...publicPromoCards];

    res.json({
      deals: combinedDeals,
      customDeals,
      publicPromos: publicPromoCards,
      promoDeals: combinedDeals.filter((d) => d.type === "PROMO"),
      comboDeals: combinedDeals.filter((d) => d.type !== "PROMO"),
      serverTime: now.toISOString(),
    });
  } catch (error) {
    console.error("Get flash deals error:", error);
    res.status(500).json({ error: "فشل جلب عروض الفلاش" });
  }
});

// 1. استعراض الفروع النشطة للطلاب (شامل مؤشر زحمة المطبخ الحي + تقييمات الطلاب)
router.get("/branches", async (_req: Request, res: Response) => {
  try {
    const [branches, activeOrderCounts, ratingAggregates] = await Promise.all([
      prisma.branch.findMany({
        where: { isActive: true },
        include: {
          paymentConfig: true,
          deliveryZones: true,
          _count: {
            select: { items: true },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.order.groupBy({
        by: ["branchId"],
        where: {
          status: { in: ["PENDING", "ACCEPTED", "PREPARING"] },
        },
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ["branchId"],
        where: {
          rating: { not: null },
        },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    const activeMap = new Map<string, number>();
    for (const row of activeOrderCounts) {
      activeMap.set(row.branchId, row._count._all);
    }

    const ratingMap = new Map<string, { avgRating: number; ratingsCount: number }>();
    for (const row of ratingAggregates) {
      ratingMap.set(row.branchId, {
        avgRating: row._avg.rating ? Number(row._avg.rating.toFixed(1)) : 0,
        ratingsCount: row._count.rating || 0,
      });
    }

    const now = new Date();
    const formattedBranches = branches.map((b) => {
      let currentStatus = b.operationalStatus;
      let currentClosedUntil = b.closedUntil;
      let currentReason = b.closingReason;

      if (currentStatus === "BUSY" && currentClosedUntil && now >= new Date(currentClosedUntil)) {
        currentStatus = "OPEN";
        currentClosedUntil = null;
        currentReason = null;
      }

      const isWithinWorkingHours = isBranchWithinWorkingHours(b.openingTime, b.closingTime, now, b.workingDays);
      const crowdInfo = computeBranchCrowdInfo(activeMap.get(b.id) || 0);
      const ratingInfo = ratingMap.get(b.id) || { avgRating: 0, ratingsCount: 0 };

      const { settingsPassword: _sp, ...safeBranch } = b as any;

      return {
        ...safeBranch,
        operationalStatus: currentStatus,
        closedUntil: currentClosedUntil,
        closingReason: currentReason,
        isWithinWorkingHours,
        isOnline: isBranchOnline(b.id),
        ...crowdInfo,
        avgRating: ratingInfo.avgRating,
        ratingsCount: ratingInfo.ratingsCount,
      };
    });

    res.json(formattedBranches);
  } catch (error) {
    console.error("Get customer branches error:", error);
    res.status(500).json({ error: "فشل استرجاع قائمة المطاعم المتاحة" });
  }
});

// 2. تصفح منيو الفرع وطرق الدفع ومناطق التوصيل المتاحة له (شامل التقييمات ومؤشر زحمة المطبخ)
router.get("/branches/:id/menu", async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id as string;
    const id = typeof rawId === "string" ? decodeURIComponent(rawId).trim() : "";
    const now = new Date();

    const branch = await prisma.branch.findFirst({
      where: {
        OR: [{ id }, { slug: id }, { slug: id.toLowerCase() }],
        isActive: true,
      },
      include: {
        paymentConfig: true,
        deliveryZones: true,
      },
    });

    if (!branch) {
      res.status(404).json({ error: "الفرع غير متاح أو غير موجود" });
      return;
    }

    const actualBranchId = branch.id;

    await prisma.menuItem.updateMany({
      where: {
        branchId: actualBranchId,
        isAvailable: false,
        unavailableUntil: { not: null, lte: now },
      },
      data: {
        isAvailable: true,
        unavailableUntil: null,
      },
    });

    await prisma.modifierOption.updateMany({
      where: {
        group: { branchId: actualBranchId },
        isAvailable: false,
        unavailableUntil: { not: null, lte: now },
      },
      data: {
        isAvailable: true,
        unavailableUntil: null,
      },
    });

    await prisma.menuCategory.updateMany({
      where: {
        branchId: actualBranchId,
        isAvailable: false,
        unavailableUntil: { not: null, lte: now },
      },
      data: {
        isAvailable: true,
        unavailableUntil: null,
      },
    }).catch(() => {});

    const [categories, activeOrdersCount, ratingStats, recentReviews, allFlashDeals, allBanners, allPromos] =
      await Promise.all([
        prisma.menuCategory.findMany({
          where: { branchId: actualBranchId, isAvailable: true },
          include: {
            items: {
              where: { isAvailable: true },
              orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
              include: {
                sizes: true,
                modifierGroupLinks: {
                  include: {
                    group: {
                      include: {
                        options: {
                          where: { isAvailable: true },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
        }),
        prisma.order.count({
          where: {
            branchId: actualBranchId,
            status: { in: ["PENDING", "ACCEPTED", "PREPARING"] },
          },
        }),
        prisma.order.aggregate({
          where: {
            branchId: actualBranchId,
            rating: { not: null },
          },
          _avg: { rating: true },
          _count: { rating: true },
        }),
        prisma.order.findMany({
          where: {
            branchId: actualBranchId,
            rating: { not: null },
          },
          select: {
            id: true,
            customerName: true,
            rating: true,
            review: true,
            createdAt: true,
            items: {
              select: {
                itemName: true,
                quantity: true,
              },
            },
          },
          orderBy: { updatedAt: "desc" },
          take: 25,
        }),
        prisma.flashDeal.findMany({
          where: {
            isActive: true,
            OR: [{ branchId: actualBranchId }, { branchId: null }],
          },
          include: {
            branch: { select: { id: true, name: true, slug: true, logoUrl: true } },
          },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        }),
        prisma.banner.findMany({
          where: { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        }),
        prisma.promoCode.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
        }),
      ]);

    const authUser = await extractOptionalCustomerUser(req);
    let usedCodesSet = new Set<string>();
    if (authUser) {
      try {
        const prevOrders = await prisma.order.findMany({
          where: {
            userId: authUser.id,
            promoCode: { not: null },
            status: { notIn: ["REJECTED", "CANCELLED"] },
          },
          select: { promoCode: true },
        });
        usedCodesSet = new Set(
          prevOrders
            .map((o) => sanitizeIncomingPromoCode(o.promoCode))
            .filter(Boolean)
        );
      } catch (_e) {}
    }

    const promoMapByCode: Record<string, any> = {};
    for (const p of allPromos || []) {
      const clean = sanitizeIncomingPromoCode(p.code);
      if (clean) promoMapByCode[clean] = p;
    }

    const isPromoVisibleForDeals = (p: any): boolean => {
      if (!p || !p.isActive) return false;
      if (p.showInDeals === false) return false;
      if (p.expiresAt && new Date(p.expiresAt) <= now) return false;
      if (p.maxUses !== null && p.maxUses !== undefined && p.usedCount >= p.maxUses) return false;
      if (isPromoBoundToSpecificCustomer(p) && !doesCustomerMatchBoundPromo(p, authUser)) return false;
      if (p.oncePerUser && authUser && usedCodesSet.has(sanitizeIncomingPromoCode(p.code))) return false;
      return true;
    };

    const liveFlashDeals = (allFlashDeals || []).filter((d) => {
      if (!isFlashDealCurrentlyActive(d, now)) return false;
      const cleanDealCode = sanitizeIncomingPromoCode(d.promoCode);
      if (cleanDealCode && promoMapByCode[cleanDealCode] && !isPromoVisibleForDeals(promoMapByCode[cleanDealCode])) {
        return false;
      }
      return true;
    });

    const branchSlugNorm = (branch.slug || "").toLowerCase();
    const relevantBanners = (allBanners || []).filter((b: any) => {
      if (!b.linkUrl) return true;
      const link = String(b.linkUrl).toLowerCase();
      return link.includes(actualBranchId.toLowerCase()) || (branchSlugNorm && link.includes(branchSlugNorm));
    });

    const relevantPromos = (allPromos || []).filter((p: any) => {
      if (!isPromoVisibleForDeals(p)) return false;
      return isPromoValidForBranch(p, actualBranchId, branchSlugNorm);
    });

    const { computeSubscriptionStatus } = await import("../../services/subscription.helpers.js");
    const subStatus = computeSubscriptionStatus(branch as any, now);
    const subscriptionExpired = Boolean(subStatus.isExpired);

    let currentStatus = branch.operationalStatus;
    let currentClosedUntil = branch.closedUntil;
    let currentReason = branch.closingReason;

    if (subscriptionExpired) {
      currentStatus = "CLOSED";
      currentClosedUntil = null;
      currentReason = "غير متاح استقبال طلبات في الوقت الحالي";
    } else if (currentStatus === "BUSY" && currentClosedUntil && now >= new Date(currentClosedUntil)) {
      currentStatus = "OPEN";
      currentClosedUntil = null;
      currentReason = null;
    }

    const isWithinWorkingHours = isBranchWithinWorkingHours(branch.openingTime, branch.closingTime, now, branch.workingDays);
    const crowdInfo = computeBranchCrowdInfo(activeOrdersCount);
    const avgRating = ratingStats._avg.rating ? Number(ratingStats._avg.rating.toFixed(1)) : 0;
    const ratingsCount = ratingStats._count.rating || 0;

    const formattedCategories = categories.map((cat) => ({
      ...cat,
      items: (cat.items || []).map((item) => {
        const matchingDeal = liveFlashDeals.find((d) => d.menuItemId === item.id);
        const stockInfo = matchingDeal ? getDealStockInfo(matchingDeal) : null;
        if (matchingDeal && stockInfo?.isStockAvailable && matchingDeal.discountPrice != null && matchingDeal.discountPrice > 0) {
          const originalPrice = matchingDeal.originalPrice || item.basePrice;
          const discountDiff = Math.max(0, originalPrice - matchingDeal.discountPrice);
          return {
            ...item,
            originalBasePrice: originalPrice,
            basePrice: matchingDeal.discountPrice,
            flashDeal: {
              id: matchingDeal.id,
              title: matchingDeal.title,
              badgeText: matchingDeal.badgeText || "عرض البريك 🔥",
              discountPrice: matchingDeal.discountPrice,
              originalPrice,
              expiresAt: matchingDeal.expiresAt,
              remainingQuantity: stockInfo.remainingQuantity,
              isUnlimited: stockInfo.isUnlimited,
              maxPerUser: matchingDeal.maxPerUser || null,
            },
            sizes: (item.sizes || []).map((s) => ({
              ...s,
              originalPrice: s.price,
              price: Math.max(1, s.price - discountDiff),
            })),
          };
        }
        return item;
      }),
    }));

    const { settingsPassword: _sp, ...safeBranch } = branch as any;

    res.json({
      branch: {
        ...safeBranch,
        operationalStatus: currentStatus,
        closedUntil: currentClosedUntil,
        closingReason: currentReason,
        subscriptionExpired,
        isWithinWorkingHours,
        isOnline: isBranchOnline(actualBranchId),
        ...crowdInfo,
        avgRating,
        ratingsCount,
      },
      categories: formattedCategories,
      reviews: recentReviews.map((r) => ({
        id: r.id,
        customerName: r.customerName || "عميل",
        rating: r.rating || 5,
        review: r.review || "",
        createdAt: r.createdAt,
      })),
      flashDeals: liveFlashDeals.map((d) => {
        const stockInfo = getDealStockInfo(d);
        const cleanDealCode = sanitizeIncomingPromoCode(d.promoCode) || null;
        return {
          id: `custom_${d.id}`,
          dbId: d.id,
          type: d.dealType,
          title: d.title,
          subtitle: d.subtitle,
          originalPrice: d.originalPrice,
          discountPrice: d.discountPrice,
          price: d.discountPrice || d.originalPrice,
          discountPercent: d.discountPercent,
          promoCode: cleanDealCode,
          code: cleanDealCode,
          badgeText: d.badgeText || "عرض البريك 🔥",
          imageUrl: d.imageUrl,
          expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
          maxUses: stockInfo.isUnlimited ? 9999 : (d.maxQuantity || 50),
          usedCount: d.soldQuantity || 0,
          remainingUses: stockInfo.remainingQuantity,
          isUnlimited: stockInfo.isUnlimited,
          maxPerUser: d.maxPerUser || null,
          isRecurring: Boolean(d.isRecurring),
          recurringDays: d.recurringDays,
          dailyStartTime: d.dailyStartTime,
          dailyEndTime: d.dailyEndTime,
          branchId: d.branchId,
          menuItemId: d.menuItemId,
        };
      }),
      banners: relevantBanners,
      promos: relevantPromos.map((p) => ({
        id: p.id,
        code: p.code,
        discountType: p.discountType,
        value: p.value,
        minOrder: p.minOrder,
        expiresAt: p.expiresAt,
      })),
    });
  } catch (error: any) {
    console.error("Get branch menu for customer error:", error);
    res.status(500).json({ error: error?.message || "فشل تحميل منيو الفرع" });
  }
});

export default router;
