import { Router, Request, Response } from "express";
import crypto from "crypto";
import prisma from "../../prisma.js";
import { notifyGroupCartUpdated } from "../../sockets/socketManager.js";

const router = Router();

// إنشاء سلة جماعية جديدة ومشاركتها بكود أو رابط
router.post("/group-cart/create", async (req: Request, res: Response) => {
  try {
    const { branchId, hostName } = req.body;
    if (!branchId || !hostName) {
      res.status(400).json({ error: "يرجى تحديد الفرع واسم صاحب السلة" });
      return;
    }

    let shareCode = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = crypto.randomBytes(4).toString("hex").substring(0, 6).toUpperCase();
      const exists = await prisma.groupCart.findUnique({ where: { shareCode: candidate } });
      if (!exists) {
        shareCode = candidate;
        break;
      }
    }
    if (!shareCode) {
      shareCode = crypto.randomBytes(4).toString("hex").toUpperCase();
    }

    const hostToken = crypto.randomUUID();

    const cart = await prisma.groupCart.create({
      data: {
        branchId,
        hostName: String(hostName).trim(),
        shareCode,
        hostToken,
      },
      include: {
        items: true,
      },
    });

    res.status(201).json(cart);
  } catch (error) {
    console.error("Create group cart error:", error);
    res.status(500).json({ error: "فشل إنشاء سلة الشلة" });
  }
});

// استعراض محتويات السلة الجماعية بالكود
router.get("/group-cart/:code", async (req: Request, res: Response) => {
  try {
    const code = (req.params.code as string).toUpperCase();
    const cart = await prisma.groupCart.findUnique({
      where: { shareCode: code },
      include: {
        items: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!cart) {
      res.status(404).json({ error: "سلة الشلة غير موجودة أو انتهت صلاحيتها" });
      return;
    }

    if (cart.isClosed) {
      res.status(410).json({
        error: "تم إغلاق سلة الشلة من قِبل المنشئ، ولم يعد بإمكان أي شخص الدخول إليها أو إضافة أصناف.",
        isClosed: true,
      });
      return;
    }

    const branch = await prisma.branch.findUnique({
      where: { id: cart.branchId },
      select: {
        id: true,
        name: true,
        logoUrl: true,
        allowDelivery: true,
        allowPickup: true,
        deliveryFee: true,
        operationalStatus: true,
        openingTime: true,
        closingTime: true,
        workingDays: true,
      },
    });

    const { hostToken: _ht, items, ...safeCart } = cart as any;
    const safeItems = (items || []).map((it: any) => {
      const { deleteKey: _dk, ...safeIt } = it;
      return safeIt;
    });

    res.json({ ...safeCart, items: safeItems, branch });
  } catch (error) {
    res.status(500).json({ error: "فشل استرجاع بيانات سلة الشلة" });
  }
});

// إضافة صنف لسلة الشلة باسم الطالب (مع التحقق من السعر الحقيقي من قاعدة البيانات)
router.post("/group-cart/:code/items", async (req: Request, res: Response) => {
  try {
    const code = (req.params.code as string).toUpperCase();
    const { studentName, menuItemId, itemName, sizeName, quantity, notes, selectedModifiers } = req.body;

    if (!studentName || !menuItemId || !itemName) {
      res.status(400).json({ error: "بيانات الصنف غير مكتملة" });
      return;
    }

    const cart = await prisma.groupCart.findUnique({
      where: { shareCode: code },
    });

    if (!cart) {
      res.status(404).json({ error: "سلة الشلة غير موجودة" });
      return;
    }

    if (cart.isClosed) {
      res.status(410).json({
        error: "تم إغلاق سلة الشلة من قِبل المنشئ، ولا يمكن إضافة أصناف جديدة.",
        isClosed: true,
      });
      return;
    }

    const dbItem = await prisma.menuItem.findUnique({
      where: { id: String(menuItemId) },
      include: { sizes: true },
    });

    if (!dbItem || dbItem.branchId !== cart.branchId || !dbItem.isAvailable) {
      res.status(400).json({ error: "الصنف المطلوب غير متاح في هذا المطعم" });
      return;
    }

    const activeItemDeal = await prisma.flashDeal.findFirst({
      where: {
        menuItemId: dbItem.id,
        isActive: true,
        expiresAt: { gt: new Date() },
        startsAt: { lte: new Date() },
      },
    });

    let effectiveItemBasePrice = dbItem.basePrice;
    let dealDiscountDiff = 0;
    if (activeItemDeal && activeItemDeal.discountPrice != null && activeItemDeal.discountPrice > 0) {
      const orig = activeItemDeal.originalPrice || dbItem.basePrice;
      effectiveItemBasePrice = activeItemDeal.discountPrice;
      dealDiscountDiff = Math.max(0, orig - activeItemDeal.discountPrice);
    }

    let realBasePrice = effectiveItemBasePrice;
    if (dbItem.sizes && dbItem.sizes.length > 0) {
      const matchedSize = sizeName ? dbItem.sizes.find((s) => s.name === sizeName) : dbItem.sizes[0];
      if (!matchedSize) {
        res.status(400).json({ error: "حجم الصنف المختار غير صالح" });
        return;
      }
      realBasePrice = Math.max(1, matchedSize.price - dealDiscountDiff);
    }

    let modifiersExtra = 0;
    let comboExtra = 0;
    let parsedMods: any[] = [];
    if (selectedModifiers) {
      try {
        parsedMods = Array.isArray(selectedModifiers) ? selectedModifiers : JSON.parse(String(selectedModifiers));
      } catch {
        parsedMods = [];
      }
    }

    for (const mod of parsedMods) {
      if (mod.groupId === "combo" && dbItem.comboItems) {
        try {
          const combos = typeof dbItem.comboItems === "string" ? JSON.parse(dbItem.comboItems) : dbItem.comboItems;
          if (Array.isArray(combos)) {
            const foundCombo = combos.find(
              (c: any) => c.id === mod.optionId || c.title === mod.optionName || mod.optionName?.startsWith(c.title)
            );
            if (foundCombo) {
              const cQty = Math.max(1, Number(mod.quantity) || 1);
              comboExtra += Math.max(0, Number(foundCombo.price) || 0) * cQty;
            }
          }
        } catch {}
      } else if (mod.optionId) {
        const dbOpt = await prisma.modifierOption.findUnique({
          where: { id: String(mod.optionId) },
          include: { group: { select: { branchId: true } } },
        });
        if (dbOpt && dbOpt.isAvailable && dbOpt.group.branchId === cart.branchId) {
          modifiersExtra += Math.max(0, dbOpt.price);
        }
      }
    }

    const qty = Math.max(1, Math.min(50, parseInt(quantity) || 1));
    const verifiedUnitPrice = realBasePrice + modifiersExtra;
    const totalPrice = verifiedUnitPrice * qty + comboExtra;
    const deleteKey = crypto.randomUUID();

    const createdItem = await prisma.groupCartItem.create({
      data: {
        groupCartId: cart.id,
        studentName: String(studentName).trim(),
        deleteKey,
        menuItemId: dbItem.id,
        itemName: dbItem.name,
        sizeName: sizeName || null,
        unitPrice: verifiedUnitPrice,
        quantity: qty,
        totalPrice,
        notes: notes ? String(notes).trim() : null,
        selectedModifiers: parsedMods.length > 0 ? JSON.stringify(parsedMods) : null,
      },
    });

    const updatedCart = await prisma.groupCart.findUnique({
      where: { id: cart.id },
      include: { items: { orderBy: { createdAt: "asc" } } },
    });

    notifyGroupCartUpdated(code, updatedCart);

    const { hostToken: _ht, items: rawItems, ...safeCart } = updatedCart as any;
    const safeItems = (rawItems || []).map((it: any) => {
      const isMyItem = it.id === createdItem.id;
      return {
        ...it,
        deleteKey: isMyItem ? it.deleteKey : undefined,
      };
    });

    res.status(201).json({ ...safeCart, items: safeItems, addedItemDeleteKey: deleteKey });
  } catch (error) {
    console.error("Add group cart item error:", error);
    res.status(500).json({ error: "فشل إضافة الصنف لسلة الشلة" });
  }
});

// حذف صنف من سلة الشلة (محمي بصلاحية صاحب الصنف أو منشئ السلة حصراً)
router.delete("/group-cart/:code/items/:itemId", async (req: Request, res: Response) => {
  try {
    const code = (req.params.code as string).toUpperCase();
    const itemId = req.params.itemId as string;
    const studentName = (req.query.studentName as string)?.trim();
    const providedHostToken = (req.headers["x-host-token"] || req.query.hostToken) as string | undefined;
    const providedDeleteKey = (req.headers["x-delete-key"] || req.query.deleteKey) as string | undefined;

    const cart = await prisma.groupCart.findUnique({
      where: { shareCode: code },
    });

    if (!cart) {
      res.status(404).json({ error: "سلة الشلة غير موجودة" });
      return;
    }

    if (cart.isClosed) {
      res.status(410).json({
        error: "تم إغلاق سلة الشلة من قِبل المنشئ، ولا يمكن تعديل الأصناف.",
        isClosed: true,
      });
      return;
    }

    const item = await prisma.groupCartItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.groupCartId !== cart.id) {
      res.status(404).json({ error: "الصنف غير موجود بالسلة" });
      return;
    }

    const isHostAuthorized = Boolean(cart.hostToken && providedHostToken && cart.hostToken === providedHostToken);
    const isItemOwnerAuthorized = Boolean(item.deleteKey && providedDeleteKey && item.deleteKey === providedDeleteKey);
    const isLegacyAllowed =
      !cart.hostToken && !item.deleteKey && (studentName === item.studentName || studentName === cart.hostName);

    if (!isHostAuthorized && !isItemOwnerAuthorized && !isLegacyAllowed) {
      res.status(403).json({
        error: "لا يمكنك حذف هذا الصنف، يتطلب رمز تفويض صاحب الصنف أو منشئ السلة",
      });
      return;
    }

    await prisma.groupCartItem.delete({
      where: { id: itemId },
    });

    const updatedCart = await prisma.groupCart.findUnique({
      where: { id: cart.id },
      include: { items: { orderBy: { createdAt: "asc" } } },
    });

    notifyGroupCartUpdated(code, updatedCart);

    const { hostToken: _ht, items: rawItems, ...safeCart } = updatedCart as any;
    const safeItems = (rawItems || []).map((it: any) => {
      const { deleteKey: _dk, ...safeIt } = it;
      return safeIt;
    });

    res.json({ ...safeCart, items: safeItems });
  } catch (error) {
    console.error("Delete group cart item error:", error);
    res.status(500).json({ error: "فشل حذف الصنف من سلة الشلة" });
  }
});

// إغلاق سلة الشلة المشتركة من قِبل المنشئ وتوقيف الرابط فوراً (محمي برمز تحكم المنشئ)
router.post("/group-cart/:code/close", async (req: Request, res: Response) => {
  try {
    const code = (req.params.code as string).toUpperCase();
    const providedHostToken = (req.headers["x-host-token"] || req.query.hostToken || req.body?.hostToken) as
      | string
      | undefined;

    const cart = await prisma.groupCart.findUnique({
      where: { shareCode: code },
    });

    if (!cart) {
      res.status(404).json({ error: "سلة الشلة غير موجودة" });
      return;
    }

    if (cart.hostToken && (!providedHostToken || cart.hostToken !== providedHostToken)) {
      res.status(403).json({
        error: "غير مصرح لك بإغلاق السلة، يتطلب رمز تحكم منشئ ومسؤول السلة حصراً",
      });
      return;
    }

    const updated = await prisma.groupCart.update({
      where: { shareCode: code },
      data: {
        isClosed: true,
        closedAt: new Date(),
      },
      include: {
        items: true,
      },
    });

    notifyGroupCartUpdated(code, { ...updated, isClosed: true });

    res.json({
      success: true,
      message: "تم إغلاق سلة الشلة بنجاح وتوقيف رابط المشاركة",
      isClosed: true,
    });
  } catch (error) {
    console.error("Close group cart error:", error);
    res.status(500).json({ error: "فشل إغلاق سلة الشلة" });
  }
});

export default router;
