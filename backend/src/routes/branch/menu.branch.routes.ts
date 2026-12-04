import { Router, Response } from "express";
import prisma from "../../prisma.js";
import { authenticateBranch, AuthRequest } from "../../middleware/auth.js";
import { notifyBranchMenuChanged, notifyMenuItemAvailabilityChanged } from "../../sockets/socketManager.js";
import { importBulkMenu } from "../../services/menuImport.service.js";
import { validateCategoryParentAssignment } from "../../services/menuHierarchy.helpers.js";
import { normalizeStockQuantity } from "../../services/orderModify.helpers.js";

const router = Router();

router.use(authenticateBranch);

// 3. جلب المنيو الكامل للفرع (الأقسام، الأصناف، الإضافات)
router.get("/menu", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const now = new Date();

    // إعادة تفعيل الأصناف والإضافات التي انتهت مدة نفادها المؤقت تلقائياً
    await prisma.menuItem.updateMany({
      where: {
        branchId,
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
        group: { branchId },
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
        branchId,
        isAvailable: false,
        unavailableUntil: { not: null, lte: now },
      },
      data: {
        isAvailable: true,
        unavailableUntil: null,
      },
    }).catch(() => {});

    const categories = await prisma.menuCategory.findMany({
      where: { branchId },
      include: {
        items: {
          orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
          include: {
            sizes: true,
            modifierGroupLinks: {
              include: {
                group: {
                  include: { options: true },
                },
              },
            },
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    });

    const modifierGroups = await prisma.modifierGroup.findMany({
      where: { branchId },
      include: { options: true },
    });

    res.json({ categories, modifierGroups });
  } catch (error) {
    console.error("Get branch menu error:", error);
    res.status(500).json({ error: "فشل استرجاع المنيو" });
  }
});

// 3.5 إعادة ترتيب عرض الأقسام والأصناف داخل المنيو دفعة واحدة
router.put("/menu/reorder", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { categoryIds, itemsByCategory } = req.body as {
      categoryIds?: string[];
      itemsByCategory?: Record<string, string[]>;
    };

    const hasCategories = Array.isArray(categoryIds) && categoryIds.length > 0;
    const hasItems =
      itemsByCategory &&
      typeof itemsByCategory === "object" &&
      Object.keys(itemsByCategory).length > 0;

    if (!hasCategories && !hasItems) {
      res.status(400).json({ error: "لم يتم إرسال بيانات ترتيب للأقسام أو الأصناف" });
      return;
    }

    await prisma.$transaction(async (tx) => {
      if (hasCategories && Array.isArray(categoryIds)) {
        for (let idx = 0; idx < categoryIds.length; idx++) {
          const catId = String(categoryIds[idx]);
          await tx.menuCategory.updateMany({
            where: { id: catId, branchId },
            data: { displayOrder: idx },
          });
        }
      }

      if (hasItems && itemsByCategory) {
        const validCategories = await tx.menuCategory.findMany({
          where: { branchId },
          select: { id: true },
        });
        const validCatSet = new Set(validCategories.map((c) => c.id));

        for (const [catId, itemIds] of Object.entries(itemsByCategory)) {
          if (!Array.isArray(itemIds)) continue;
          const isValidTargetCat = validCatSet.has(catId);
          for (let idx = 0; idx < itemIds.length; idx++) {
            const itemId = String(itemIds[idx]);
            await tx.menuItem.updateMany({
              where: { id: itemId, branchId },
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
    console.error("Reorder branch menu error:", error);
    res.status(500).json({ error: "فشل حفظ ترتيب الأقسام والأصناف" });
  }
});

// 4. إنشاء قسم منيو جديد
router.post("/categories", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { name, displayOrder, isDealsCategory, parentId, imageUrl } = req.body;
    if (!name) {
      res.status(400).json({ error: "اسم القسم مطلوب" });
      return;
    }

    const branchCategories = await prisma.menuCategory.findMany({
      where: { branchId },
      select: { id: true, parentId: true },
    });
    const parentCheck = validateCategoryParentAssignment(null, parentId, branchCategories);
    if (!parentCheck.valid) {
      res.status(400).json({ error: parentCheck.error || "القسم الرئيسي غير صالح" });
      return;
    }

    let finalOrder = 0;
    if (displayOrder !== undefined && !isNaN(Number(displayOrder))) {
      finalOrder = parseInt(displayOrder, 10);
    } else {
      const agg = await prisma.menuCategory.aggregate({
        where: { branchId },
        _max: { displayOrder: true },
      });
      finalOrder = agg._max.displayOrder !== null && agg._max.displayOrder !== undefined ? agg._max.displayOrder + 1 : 0;
    }

    const trimmedName = name.trim();
    const category = await prisma.menuCategory.create({
      data: {
        branchId,
        parentId: parentCheck.normalizedParentId,
        imageUrl: imageUrl ? String(imageUrl).trim() : null,
        name: trimmedName,
        displayOrder: finalOrder,
        isDealsCategory: isDealsCategory !== undefined ? Boolean(isDealsCategory) : /عروض|عرض/i.test(trimmedName),
      },
    });

    notifyBranchMenuChanged(branchId);

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: "فشل إنشاء قسم المنيو" });
  }
});

// 5. تعديل قسم منيو
router.put("/categories/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, displayOrder, isAvailable, isDealsCategory, parentId, imageUrl } = req.body;
    const branchId = req.branch!.branchId;

    const existing = await prisma.menuCategory.findFirst({
      where: { id, branchId },
    });
    if (!existing) {
      res.status(404).json({ error: "قسم المنيو غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    let normalizedParentId: string | null | undefined = undefined;
    if (parentId !== undefined) {
      const branchCategories = await prisma.menuCategory.findMany({
        where: { branchId },
        select: { id: true, parentId: true },
      });
      const parentCheck = validateCategoryParentAssignment(id, parentId, branchCategories);
      if (!parentCheck.valid) {
        res.status(400).json({ error: parentCheck.error || "القسم الرئيسي غير صالح" });
        return;
      }
      normalizedParentId = parentCheck.normalizedParentId;
    }

    const updated = await prisma.menuCategory.update({
      where: { id },
      data: {
        name: name ? name.trim() : undefined,
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) : undefined,
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : undefined,
        isDealsCategory: isDealsCategory !== undefined ? Boolean(isDealsCategory) : (name ? /عروض|عرض/i.test(name.trim()) : undefined),
        ...(normalizedParentId !== undefined ? { parentId: normalizedParentId } : {}),
        ...(imageUrl !== undefined ? { imageUrl: imageUrl ? String(imageUrl).trim() : null } : {}),
      },
    });

    notifyBranchMenuChanged(branchId);
    if (isAvailable !== undefined) {
      notifyMenuItemAvailabilityChanged(branchId, {
        type: "CATEGORY",
        id,
        isAvailable: Boolean(isAvailable),
        unavailableUntil: null,
      });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل قسم المنيو" });
  }
});

// 6. حذف قسم منيو
router.delete("/categories/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;

    const existingCat = await prisma.menuCategory.findFirst({
      where: { id, branchId },
      include: { items: { select: { id: true } } },
    });
    if (!existingCat) {
      res.status(404).json({ error: "القسم غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    const itemIds = existingCat.items.map((it) => it.id);
    if (itemIds.length > 0) {
      await prisma.orderItem.updateMany({
        where: { menuItemId: { in: itemIds } },
        data: { menuItemId: null },
      });
    }

    // فك ارتباط أي أقسام فرعية تابعة لهذا القسم لتصبح أقساماً مستقلة قبل الحذف
    await prisma.menuCategory.updateMany({
      where: { branchId, parentId: id },
      data: { parentId: null },
    });

    await prisma.menuCategory.delete({
      where: { id },
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف القسم" });
  }
});

// 7. إضافة صنف جديد مع الأحجام وربط مجموعات الإضافات
router.post("/items", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const {
      categoryId,
      name,
      description,
      basePrice,
      imageUrl,
      displayOrder,
      comboItems,
      sizes,
      modifierGroupIds,
      isDeal,
      stockQuantity,
    } = req.body;

    if (!categoryId || !name || basePrice === undefined) {
      res.status(400).json({ error: "البيانات الأساسية للصنف غير مكتملة" });
      return;
    }

    const parsedBasePrice = parseFloat(basePrice);
    if (!Number.isFinite(parsedBasePrice) || parsedBasePrice < 0) {
      res.status(400).json({ error: "سعر الصنف الأساسي يجب أن يكون قيمة رقمية موجبة" });
      return;
    }

    if (sizes && Array.isArray(sizes) && sizes.length > 0) {
      for (const s of sizes) {
        const sPrice = parseFloat(s.price);
        if (!Number.isFinite(sPrice) || sPrice < 0) {
          res.status(400).json({ error: "أسعار الأحجام يجب أن تكون قيماً رقمية موجبة" });
          return;
        }
      }
    }

    const validCat = await prisma.menuCategory.findFirst({
      where: { id: String(categoryId), branchId },
    });
    if (!validCat) {
      res.status(403).json({ error: "القسم المحدد غير صالح أو لا يتبع هذا الفرع" });
      return;
    }

    let finalItemOrder = 0;
    if (displayOrder !== undefined && !isNaN(Number(displayOrder))) {
      finalItemOrder = parseInt(displayOrder, 10);
    } else {
      const agg = await prisma.menuItem.aggregate({
        where: { branchId, categoryId: String(categoryId) },
        _max: { displayOrder: true },
      });
      finalItemOrder = agg._max.displayOrder !== null && agg._max.displayOrder !== undefined ? agg._max.displayOrder + 1 : 0;
    }

    let validModifierGroupIds: string[] = [];
    if (modifierGroupIds && Array.isArray(modifierGroupIds) && modifierGroupIds.length > 0) {
      const ownedGroups = await prisma.modifierGroup.findMany({
        where: { id: { in: modifierGroupIds.map(String) }, branchId },
        select: { id: true },
      });
      validModifierGroupIds = ownedGroups.map((g) => g.id);
    }

    const serializedCombos =
      comboItems !== undefined
        ? typeof comboItems === "string"
          ? comboItems
          : JSON.stringify(comboItems)
        : null;

    const normalizedStock = normalizeStockQuantity(stockQuantity);

    const item = await prisma.menuItem.create({
      data: {
        branchId,
        categoryId,
        name: name.trim(),
        description: description ? description.trim() : null,
        basePrice: parseFloat(basePrice),
        imageUrl: imageUrl || null,
        displayOrder: finalItemOrder,
        comboItems: serializedCombos,
        isDeal: isDeal !== undefined ? Boolean(isDeal) : false,
        stockQuantity: normalizedStock,
        isAvailable: normalizedStock === 0 ? false : true,
        sizes: sizes && Array.isArray(sizes) && sizes.length > 0 ? {
          create: sizes.map((s: any) => ({
            name: s.name.trim(),
            price: parseFloat(s.price),
          })),
        } : undefined,
        modifierGroupLinks: validModifierGroupIds.length > 0 ? {
          create: validModifierGroupIds.map((groupId: string) => ({
            groupId,
          })),
        } : undefined,
      },
      include: {
        sizes: true,
        modifierGroupLinks: {
          include: {
            group: {
              include: { options: true },
            },
          },
        },
      },
    });

    notifyBranchMenuChanged(branchId);

    res.status(201).json(item);
  } catch (error) {
    console.error("Create item error:", error);
    res.status(500).json({ error: "فشل إضافة الصنف" });
  }
});

// 7.5 استيراد منيو كامل مجمع (Excel / CSV / Bulk Import)
router.post("/menu/import-bulk", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { items, replaceExisting } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "لا توجد أصناف صالحة للاستيراد في الملف" });
      return;
    }

    const result = await importBulkMenu(branchId, items, {
      replaceExisting: Boolean(replaceExisting),
    });

    res.json(result);
  } catch (error: any) {
    console.error("Bulk menu import error:", error);
    res.status(500).json({ error: error?.message || "فشل استيراد المنيو" });
  }
});

// 7.5 تعديل مجمّع وسريع للأصناف دفعة واحدة (Bulk Items Editor)
router.put("/items/bulk-update", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "لم يتم إرسال أي أصناف لتعديلها" });
      return;
    }

    const branchCategories = await prisma.menuCategory.findMany({
      where: { branchId },
      select: { id: true },
    });
    const validCategoryIds = new Set(branchCategories.map((c) => c.id));

    let updatedCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const itemData of items) {
        if (!itemData || !itemData.id) continue;

        const existing = await tx.menuItem.findFirst({
          where: { id: String(itemData.id), branchId },
        });
        if (!existing) continue;

        const updatePayload: any = {};

        if (itemData.name && typeof itemData.name === "string") {
          updatePayload.name = itemData.name.trim();
        }
        if (itemData.basePrice !== undefined && itemData.basePrice !== null && !isNaN(Number(itemData.basePrice))) {
          updatePayload.basePrice = parseFloat(itemData.basePrice);
        }
        if (itemData.description !== undefined) {
          updatePayload.description = itemData.description ? String(itemData.description).trim() : null;
        }
        if (itemData.imageUrl !== undefined) {
          updatePayload.imageUrl = itemData.imageUrl ? String(itemData.imageUrl).trim() : null;
        }
        if (itemData.isAvailable !== undefined) {
          updatePayload.isAvailable = Boolean(itemData.isAvailable);
        }
        if (itemData.stockQuantity !== undefined) {
          const normStock = normalizeStockQuantity(itemData.stockQuantity);
          updatePayload.stockQuantity = normStock;
          if (normStock === 0) {
            updatePayload.isAvailable = false;
          } else if (normStock !== null && normStock > 0 && itemData.isAvailable === undefined && !existing.isAvailable) {
            updatePayload.isAvailable = true;
          }
        }
        if (itemData.categoryId && validCategoryIds.has(String(itemData.categoryId))) {
          updatePayload.categoryId = String(itemData.categoryId);
        }

        await tx.menuItem.update({
          where: { id: existing.id },
          data: updatePayload,
        });

        if (Array.isArray(itemData.sizes)) {
          await tx.itemSize.deleteMany({ where: { itemId: existing.id } });
          const validSizes = itemData.sizes
            .filter((s: any) => s && s.name && s.price !== undefined && !isNaN(Number(s.price)))
            .map((s: any) => ({
              itemId: existing.id,
              name: String(s.name).trim(),
              price: parseFloat(s.price),
            }));
          if (validSizes.length > 0) {
            await tx.itemSize.createMany({ data: validSizes });
          }
        }

        updatedCount++;
      }
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true, updatedCount });
  } catch (error: any) {
    console.error("Bulk update items error:", error);
    res.status(500).json({ error: error?.message || "فشل تعديل الأصناف المجمعة" });
  }
});

// 8. تعديل صنف
router.put("/items/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { categoryId, name, description, basePrice, imageUrl, isAvailable, comboItems, sizes, displayOrder, isDeal, stockQuantity } = req.body;

    const existing = await prisma.menuItem.findFirst({
      where: { id, branchId },
    });
    if (!existing) {
      res.status(404).json({ error: "الصنف غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    if (categoryId) {
      const validCat = await prisma.menuCategory.findFirst({
        where: { id: String(categoryId), branchId },
      });
      if (!validCat) {
        res.status(403).json({ error: "القسم المحدد غير صالح أو لا يتبع هذا الفرع" });
        return;
      }
    }

    const serializedCombos =
      comboItems !== undefined
        ? comboItems === null
          ? null
          : typeof comboItems === "string"
          ? comboItems
          : JSON.stringify(comboItems)
        : undefined;

    let parsedBasePrice: number | undefined = undefined;
    if (basePrice !== undefined && basePrice !== null) {
      parsedBasePrice = parseFloat(basePrice);
      if (!Number.isFinite(parsedBasePrice) || parsedBasePrice < 0) {
        res.status(400).json({ error: "سعر الصنف الأساسي يجب أن يكون قيمة رقمية موجبة" });
        return;
      }
    }

    if (sizes && Array.isArray(sizes)) {
      for (const s of sizes) {
        const sPrice = parseFloat(s.price);
        if (!Number.isFinite(sPrice) || sPrice < 0) {
          res.status(400).json({ error: "أسعار الأحجام يجب أن تكون قيماً رقمية موجبة" });
          return;
        }
      }
      await prisma.itemSize.deleteMany({ where: { itemId: id } });
      if (sizes.length > 0) {
        await prisma.itemSize.createMany({
          data: sizes.map((s: any) => ({
            itemId: id,
            name: s.name.trim(),
            price: parseFloat(s.price),
          })),
        });
      }
    }

    let nextStockQuantity: number | null | undefined = undefined;
    let nextIsAvailable: boolean | undefined = isAvailable !== undefined ? Boolean(isAvailable) : undefined;
    if (stockQuantity !== undefined) {
      nextStockQuantity = normalizeStockQuantity(stockQuantity);
      if (nextStockQuantity === 0) {
        nextIsAvailable = false;
      } else if (nextStockQuantity !== null && nextStockQuantity > 0 && isAvailable === undefined && existing.stockQuantity === 0 && !existing.isAvailable) {
        nextIsAvailable = true;
      }
    }

    const item = await prisma.menuItem.update({
      where: { id },
      data: {
        categoryId: categoryId || undefined,
        name: name ? name.trim() : undefined,
        description: description !== undefined ? description : undefined,
        basePrice: parsedBasePrice,
        imageUrl: imageUrl !== undefined ? imageUrl : undefined,
        displayOrder: displayOrder !== undefined && !isNaN(Number(displayOrder)) ? parseInt(displayOrder, 10) : undefined,
        comboItems: serializedCombos,
        isAvailable: nextIsAvailable,
        stockQuantity: nextStockQuantity,
        isDeal: isDeal !== undefined ? Boolean(isDeal) : undefined,
      },
      include: {
        sizes: true,
        modifierGroupLinks: {
          include: {
            group: { include: { options: true } },
          },
        },
      },
    });

    notifyBranchMenuChanged(branchId);

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل الصنف" });
  }
});

// 9. تغيير حالة توفر الصنف
router.put("/items/:id/availability", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { isAvailable, durationMinutes } = req.body;

    const existing = await prisma.menuItem.findFirst({
      where: { id, branchId },
    });
    if (!existing) {
      res.status(404).json({ error: "الصنف غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    const avail = Boolean(isAvailable);
    const unavailableUntil = !avail && durationMinutes && Number(durationMinutes) > 0
      ? new Date(Date.now() + Number(durationMinutes) * 60 * 1000)
      : null;

    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        isAvailable: avail,
        unavailableUntil,
      },
    });

    notifyMenuItemAvailabilityChanged(branchId, {
      type: "ITEM",
      id,
      isAvailable: avail,
      unavailableUntil,
    });

    res.json({ success: true, item: updated });
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل حالة توفر الصنف" });
  }
});

// 10. حذف صنف
router.delete("/items/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;

    const existing = await prisma.menuItem.findFirst({
      where: { id, branchId },
    });
    if (!existing) {
      res.status(404).json({ error: "الصنف غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    await prisma.orderItem.updateMany({
      where: { menuItemId: id },
      data: { menuItemId: null },
    });

    await prisma.menuItem.delete({
      where: { id },
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف الصنف" });
  }
});

// 11. إضافة مجموعة إضافات (Modifier Group)
router.post("/modifier-groups", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { title, isRequired, minSelection, maxSelection, options } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: "عنوان مجموعة الإضافات مطلوب (مثل: صوصات إضافية)" });
      return;
    }

    const minSel = minSelection !== undefined ? parseInt(minSelection, 10) : 0;
    const maxSel = maxSelection !== undefined ? parseInt(maxSelection, 10) : 1;
    if (isNaN(minSel) || isNaN(maxSel) || minSel < 0 || maxSel < 0 || maxSel < minSel) {
      res.status(400).json({ error: "الحد الأدنى والأقصى للاختيارات غير صحيح" });
      return;
    }

    if (options && Array.isArray(options)) {
      for (const opt of options) {
        const p = opt.price !== undefined ? parseFloat(opt.price) : 0;
        if (!Number.isFinite(p) || p < 0) {
          res.status(400).json({ error: "أسعار الخيارات يجب أن تكون قيماً رقمية موجبة" });
          return;
        }
      }
    }

    const group = await prisma.modifierGroup.create({
      data: {
        branchId,
        title: title.trim(),
        isRequired: Boolean(isRequired),
        minSelection: minSel,
        maxSelection: maxSel,
        options: options && Array.isArray(options) ? {
          create: options.map((opt: any) => ({
            name: String(opt.name || "").trim(),
            price: opt.price !== undefined ? parseFloat(opt.price) : 0,
            isAvailable: true,
          })),
        } : undefined,
      },
      include: { options: true },
    });

    notifyBranchMenuChanged(branchId);

    res.status(201).json(group);
  } catch (error) {
    console.error("Create modifier group error:", error);
    res.status(500).json({ error: "فشل إنشاء مجموعة الإضافات" });
  }
});

// 11.1 تعديل مجموعة إضافات
router.put("/modifier-groups/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { title, isRequired, minSelection, maxSelection } = req.body;

    const existingGroup = await prisma.modifierGroup.findFirst({
      where: { id, branchId },
    });
    if (!existingGroup) {
      res.status(404).json({ error: "مجموعة الإضافات غير موجودة أو لا تتبع هذا الفرع" });
      return;
    }

    let parsedMinSel: number | undefined = undefined;
    let parsedMaxSel: number | undefined = undefined;
    if (minSelection !== undefined) {
      parsedMinSel = parseInt(minSelection, 10);
      if (isNaN(parsedMinSel) || parsedMinSel < 0) {
        res.status(400).json({ error: "الحد الأدنى للاختيارات غير صحيح" });
        return;
      }
    }
    if (maxSelection !== undefined) {
      parsedMaxSel = parseInt(maxSelection, 10);
      if (isNaN(parsedMaxSel) || parsedMaxSel < 0) {
        res.status(400).json({ error: "الحد الأقصى للاختيارات غير صحيح" });
        return;
      }
    }
    const finalMin = parsedMinSel !== undefined ? parsedMinSel : existingGroup.minSelection;
    const finalMax = parsedMaxSel !== undefined ? parsedMaxSel : existingGroup.maxSelection;
    if (finalMax < finalMin) {
      res.status(400).json({ error: "الحد الأقصى للاختيارات يجب أن يكون أكبر من أو يساوي الحد الأدنى" });
      return;
    }

    const updated = await prisma.modifierGroup.update({
      where: { id },
      data: {
        title: title ? title.trim() : undefined,
        isRequired: isRequired !== undefined ? Boolean(isRequired) : undefined,
        minSelection: parsedMinSel,
        maxSelection: parsedMaxSel,
      },
      include: { options: true },
    });

    notifyBranchMenuChanged(branchId);

    res.json(updated);
  } catch (error) {
    console.error("Update modifier group error:", error);
    res.status(500).json({ error: "فشل تعديل مجموعة الإضافات" });
  }
});

// 12. إضافة خيار جديد داخل مجموعة إضافات
router.post("/modifier-groups/:groupId/options", async (req: AuthRequest, res: Response) => {
  try {
    const groupId = req.params.groupId as string;
    const branchId = req.branch!.branchId;
    const { name, price } = req.body;

    if (!name || !name.trim()) {
      res.status(400).json({ error: "اسم الإضافة مطلوب" });
      return;
    }

    const group = await prisma.modifierGroup.findFirst({
      where: { id: groupId, branchId },
    });
    if (!group) {
      res.status(404).json({ error: "مجموعة الإضافات غير موجودة أو لا تتبع هذا الفرع" });
      return;
    }

    const parsedPrice = price !== undefined ? parseFloat(price) : 0;
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      res.status(400).json({ error: "سعر الإضافة يجب أن يكون قيمة رقمية موجبة" });
      return;
    }

    const option = await prisma.modifierOption.create({
      data: {
        groupId,
        name: name.trim(),
        price: parsedPrice,
        isAvailable: true,
      },
    });

    notifyBranchMenuChanged(branchId);

    res.status(201).json(option);
  } catch (error) {
    res.status(500).json({ error: "فشل إضافة خيار الإضافة" });
  }
});

// 13. تعديل أو تغيير توفر خيار إضافة
router.put("/modifier-options/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { name, price, isAvailable } = req.body;

    const existingOption = await prisma.modifierOption.findUnique({
      where: { id },
      include: { group: { select: { branchId: true } } },
    });
    if (!existingOption || existingOption.group.branchId !== branchId) {
      res.status(404).json({ error: "خيار الإضافة غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    let parsedPrice: number | undefined = undefined;
    if (price !== undefined && price !== null) {
      parsedPrice = parseFloat(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        res.status(400).json({ error: "سعر الإضافة يجب أن يكون قيمة رقمية موجبة" });
        return;
      }
    }

    const option = await prisma.modifierOption.update({
      where: { id },
      data: {
        name: name ? name.trim() : undefined,
        price: parsedPrice,
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : undefined,
      },
    });

    notifyBranchMenuChanged(branchId);

    res.json(option);
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل خيار الإضافة" });
  }
});

// 13.1 حذف خيار إضافة
router.delete("/modifier-options/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;

    const existingOption = await prisma.modifierOption.findUnique({
      where: { id },
      include: { group: { select: { branchId: true } } },
    });
    if (!existingOption || existingOption.group.branchId !== branchId) {
      res.status(404).json({ error: "خيار الإضافة غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    await prisma.modifierOption.delete({
      where: { id },
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true, message: "تم حذف خيار الإضافة بنجاح" });
  } catch (error) {
    console.error("Delete modifier option error:", error);
    res.status(500).json({ error: "فشل حذف خيار الإضافة" });
  }
});

// 14. حذف مجموعة إضافات
router.delete("/modifier-groups/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const branchId = req.branch!.branchId;
    const deleted = await prisma.modifierGroup.deleteMany({
      where: { id, branchId },
    });
    if (deleted.count === 0) {
      res.status(404).json({ error: "مجموعة الإضافات غير موجودة أو لا تتبع هذا الفرع" });
      return;
    }

    notifyBranchMenuChanged(branchId);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف مجموعة الإضافات" });
  }
});

// 15. ربط/فك ربط مجموعات الإضافات بصنف معين
router.post("/items/:id/link-modifiers", async (req: AuthRequest, res: Response) => {
  try {
    const itemId = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { modifierGroupIds } = req.body;

    if (!Array.isArray(modifierGroupIds)) {
      res.status(400).json({ error: "يجب تمرير مصفوفة modifierGroupIds" });
      return;
    }

    const existingItem = await prisma.menuItem.findFirst({
      where: { id: itemId, branchId },
    });
    if (!existingItem) {
      res.status(404).json({ error: "الصنف غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    let validGroupIds: string[] = [];
    if (modifierGroupIds.length > 0) {
      const ownedGroups = await prisma.modifierGroup.findMany({
        where: { id: { in: modifierGroupIds.map(String) }, branchId },
        select: { id: true },
      });
      validGroupIds = ownedGroups.map((g) => g.id);
    }

    await prisma.itemModifierGroupLink.deleteMany({
      where: { itemId },
    });

    if (validGroupIds.length > 0) {
      await prisma.itemModifierGroupLink.createMany({
        data: validGroupIds.map((groupId: string) => ({
          itemId,
          groupId,
        })),
      });
    }

    const updatedItem = await prisma.menuItem.findUnique({
      where: { id: itemId },
      include: {
        sizes: true,
        modifierGroupLinks: {
          include: {
            group: { include: { options: true } },
          },
        },
      },
    });

    notifyBranchMenuChanged(branchId);

    res.json({ success: true, item: updatedItem });
  } catch (error) {
    console.error("Link modifiers error:", error);
    res.status(500).json({ error: "فشل ربط الإضافات بالصنف" });
  }
});

// 15-ب. ربط سريع لأقسام إضافات بكامل أصناف قسم معين في المنيو دفعة واحدة
router.post("/categories/:id/link-modifiers", async (req: AuthRequest, res: Response) => {
  try {
    const categoryId = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { modifierGroupIds, mode = "APPEND" } = req.body;

    if (!Array.isArray(modifierGroupIds)) {
      res.status(400).json({ error: "يجب تمرير مصفوفة modifierGroupIds" });
      return;
    }

    const category = await prisma.menuCategory.findFirst({
      where: { id: categoryId, branchId },
      include: { items: { select: { id: true } } },
    });

    if (!category) {
      res.status(404).json({ error: "القسم غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    const itemIds = category.items.map((it) => it.id);
    if (itemIds.length === 0) {
      res.json({ success: true, count: 0, message: "لا توجد أصناف في هذا القسم حالياً" });
      return;
    }

    const validGroups = await prisma.modifierGroup.findMany({
      where: { id: { in: modifierGroupIds.map(String) }, branchId },
      select: { id: true },
    });
    const validGroupIds = validGroups.map((g) => g.id);

    if (mode === "REMOVE") {
      if (validGroupIds.length > 0) {
        await prisma.itemModifierGroupLink.deleteMany({
          where: {
            itemId: { in: itemIds },
            groupId: { in: validGroupIds },
          },
        });
      }
    } else if (mode === "REPLACE") {
      await prisma.$transaction([
        prisma.itemModifierGroupLink.deleteMany({
          where: { itemId: { in: itemIds } },
        }),
        ...(validGroupIds.length > 0
          ? [
              prisma.itemModifierGroupLink.createMany({
                data: itemIds.flatMap((itemId) =>
                  validGroupIds.map((groupId) => ({ itemId, groupId }))
                ),
                skipDuplicates: true,
              }),
            ]
          : []),
      ]);
    } else {
      if (validGroupIds.length > 0) {
        await prisma.itemModifierGroupLink.createMany({
          data: itemIds.flatMap((itemId) =>
            validGroupIds.map((groupId) => ({ itemId, groupId }))
          ),
          skipDuplicates: true,
        });
      }
    }

    notifyBranchMenuChanged(branchId);
    res.json({
      success: true,
      affectedItemsCount: itemIds.length,
      linkedGroupsCount: validGroupIds.length,
      mode,
    });
  } catch (error) {
    console.error("Link category modifiers error:", error);
    res.status(500).json({ error: "فشل ربط الإضافات بأصناف القسم" });
  }
});

// 15-ج. ربط سريع لمجموعة أصناف محددة بقسم أو عدة أقسام إضافات دفعة واحدة
router.post("/items/bulk-link-modifiers", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { itemIds, modifierGroupIds, mode = "APPEND" } = req.body;

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      res.status(400).json({ error: "يجب تمرير مصفوفة الأصناف itemIds" });
      return;
    }
    if (!Array.isArray(modifierGroupIds)) {
      res.status(400).json({ error: "يجب تمرير مصفوفة أقسام الإضافات modifierGroupIds" });
      return;
    }

    const ownedItems = await prisma.menuItem.findMany({
      where: { id: { in: itemIds.map(String) }, branchId },
      select: { id: true },
    });
    const validItemIds = ownedItems.map((i) => i.id);

    if (validItemIds.length === 0) {
      res.status(404).json({ error: "لم يتم العثور على أي أصناف صالحة لهذا الفرع" });
      return;
    }

    const ownedGroups = await prisma.modifierGroup.findMany({
      where: { id: { in: modifierGroupIds.map(String) }, branchId },
      select: { id: true },
    });
    const validGroupIds = ownedGroups.map((g) => g.id);

    if (mode === "REMOVE") {
      if (validGroupIds.length > 0) {
        await prisma.itemModifierGroupLink.deleteMany({
          where: {
            itemId: { in: validItemIds },
            groupId: { in: validGroupIds },
          },
        });
      }
    } else if (mode === "REPLACE") {
      await prisma.$transaction([
        prisma.itemModifierGroupLink.deleteMany({
          where: { itemId: { in: validItemIds } },
        }),
        ...(validGroupIds.length > 0
          ? [
              prisma.itemModifierGroupLink.createMany({
                data: validItemIds.flatMap((itemId) =>
                  validGroupIds.map((groupId) => ({ itemId, groupId }))
                ),
                skipDuplicates: true,
              }),
            ]
          : []),
      ]);
    } else {
      if (validGroupIds.length > 0) {
        await prisma.itemModifierGroupLink.createMany({
          data: validItemIds.flatMap((itemId) =>
            validGroupIds.map((groupId) => ({ itemId, groupId }))
          ),
          skipDuplicates: true,
        });
      }
    }

    notifyBranchMenuChanged(branchId);
    res.json({
      success: true,
      affectedItemsCount: validItemIds.length,
      linkedGroupsCount: validGroupIds.length,
      mode,
    });
  } catch (error) {
    console.error("Bulk link modifiers error:", error);
    res.status(500).json({ error: "فشل ربط الإضافات بالأصناف المحددة" });
  }
});

// 15-د. ربط قسم إضافات معين بأقسام أو أصناف متعددة دفعة واحدة
router.post("/modifier-groups/:id/bulk-link-targets", async (req: AuthRequest, res: Response) => {
  try {
    const groupId = req.params.id as string;
    const branchId = req.branch!.branchId;
    const { categoryIds, itemIds, action = "LINK" } = req.body;

    const group = await prisma.modifierGroup.findFirst({
      where: { id: groupId, branchId },
    });
    if (!group) {
      res.status(404).json({ error: "قسم الإضافات غير موجود أو لا يتبع هذا الفرع" });
      return;
    }

    let targetItemIds: string[] = [];

    if (Array.isArray(categoryIds) && categoryIds.length > 0) {
      const itemsInCategories = await prisma.menuItem.findMany({
        where: { categoryId: { in: categoryIds.map(String) }, branchId },
        select: { id: true },
      });
      targetItemIds.push(...itemsInCategories.map((it) => it.id));
    }

    if (Array.isArray(itemIds) && itemIds.length > 0) {
      const explicitItems = await prisma.menuItem.findMany({
        where: { id: { in: itemIds.map(String) }, branchId },
        select: { id: true },
      });
      targetItemIds.push(...explicitItems.map((it) => it.id));
    }

    targetItemIds = Array.from(new Set(targetItemIds));

    if (targetItemIds.length === 0) {
      res.status(400).json({ error: "يرجى تحديد قسم أصناف واحد على الأقل أو صنف واحد" });
      return;
    }

    if (action === "UNLINK") {
      await prisma.itemModifierGroupLink.deleteMany({
        where: {
          groupId,
          itemId: { in: targetItemIds },
        },
      });
    } else {
      await prisma.itemModifierGroupLink.createMany({
        data: targetItemIds.map((itemId) => ({ itemId, groupId })),
        skipDuplicates: true,
      });
    }

    notifyBranchMenuChanged(branchId);
    res.json({
      success: true,
      affectedItemsCount: targetItemIds.length,
      action,
    });
  } catch (error) {
    console.error("Bulk link modifier group targets error:", error);
    res.status(500).json({ error: "فشل ربط مجموعة الإضافات بالأهداف المحددة" });
  }
});

// 25. إيقاف / تشغيل سريع لتوفر الأصناف أو الإضافات
router.put("/quick-toggle-stock", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.branch!.branchId;
    const { type, id, isAvailable, durationMinutes } = req.body;
    const normalizedType = String(type || "").toUpperCase();
    const avail = Boolean(isAvailable);
    const unavailableUntil = !avail && durationMinutes && Number(durationMinutes) > 0
      ? new Date(Date.now() + Number(durationMinutes) * 60 * 1000)
      : null;

    if (normalizedType === "ITEM") {
      const item = await prisma.menuItem.findFirst({
        where: { id, branchId },
      });
      if (!item) {
        res.status(404).json({ error: "الصنف غير موجود" });
        return;
      }
      const updated = await prisma.menuItem.update({
        where: { id },
        data: {
          isAvailable: avail,
          unavailableUntil,
        },
      });

      notifyMenuItemAvailabilityChanged(branchId, {
        type: "ITEM",
        id,
        isAvailable: avail,
        unavailableUntil,
      });

      res.json({ success: true, item: updated });
    } else if (normalizedType === "MODIFIER") {
      const option = await prisma.modifierOption.findFirst({
        where: { id, group: { branchId } },
      });
      if (!option) {
        res.status(404).json({ error: "الإضافة غير موجودة" });
        return;
      }
      const updated = await prisma.modifierOption.update({
        where: { id },
        data: {
          isAvailable: avail,
          unavailableUntil,
        },
      });

      notifyMenuItemAvailabilityChanged(branchId, {
        type: "MODIFIER",
        id,
        isAvailable: avail,
        unavailableUntil,
      });

      res.json({ success: true, modifierOption: updated });
    } else if (normalizedType === "CATEGORY") {
      const cat = await prisma.menuCategory.findFirst({
        where: { id, branchId },
      });
      if (!cat) {
        res.status(404).json({ error: "القسم غير موجود" });
        return;
      }
      const updated = await prisma.menuCategory.update({
        where: { id },
        data: {
          isAvailable: avail,
          unavailableUntil,
        },
      });

      notifyMenuItemAvailabilityChanged(branchId, {
        type: "CATEGORY",
        id,
        isAvailable: avail,
        unavailableUntil,
      });

      res.json({ success: true, category: updated });
    } else {
      res.status(400).json({ error: "نوع الصنف غير محدد" });
    }
  } catch (error) {
    console.error("Quick toggle stock error:", error);
    res.status(500).json({ error: "فشل تعديل حالة التوفر" });
  }
});

export default router;
