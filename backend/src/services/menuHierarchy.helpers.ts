export type StoreDisplayMode = 'RESTAURANT' | 'MARKET';

export interface MarketCategoryNode<T = any> {
  id: string;
  name: string;
  parentId?: string | null;
  imageUrl?: string | null;
  isAvailable?: boolean;
  displayOrder?: number;
  items?: any[];
  directItems: any[];
  subCategories: Array<T & { items: any[] }>;
  totalItemsCount: number;
  coverImage: string | null;
}

/**
 * تطبيع نمط عرض المتجر لضمان قيمة صالحة (RESTAURANT أو MARKET فقط)
 */
export function normalizeStoreDisplayMode(raw: unknown): StoreDisplayMode {
  if (typeof raw === 'string' && raw.trim().toUpperCase() === 'MARKET') {
    return 'MARKET';
  }
  return 'RESTAURANT';
}

/**
 * التحقق من صحة تعيين القسم الأب لمنع التداخل الدائري أو أكثر من مستويين (قسم رئيسي <- قسم فرعي)
 */
export function validateCategoryParentAssignment(
  categoryId: string | null,
  rawParentId: unknown,
  branchCategories: Array<{ id: string; parentId?: string | null }>
): { valid: boolean; normalizedParentId: string | null; error?: string } {
  if (rawParentId === null || rawParentId === undefined || String(rawParentId).trim() === '') {
    return { valid: true, normalizedParentId: null };
  }

  const targetParentId = String(rawParentId).trim();

  if (categoryId && targetParentId === categoryId) {
    return {
      valid: false,
      normalizedParentId: null,
      error: 'لا يمكن تعيين القسم كقسم أب لنفسه',
    };
  }

  const targetParent = branchCategories.find((c) => c.id === targetParentId);
  if (!targetParent) {
    return {
      valid: false,
      normalizedParentId: null,
      error: 'القسم الرئيسي المحدد غير موجود ضمن أقسام هذا المتجر',
    };
  }

  if (targetParent.parentId) {
    return {
      valid: false,
      normalizedParentId: null,
      error: 'لا يمكن جعل قسم فرعي قسماً رئيسياً لقسم آخر (الحد الأقصى مستويان: قسم رئيسي ← قسم فرعي)',
    };
  }

  if (categoryId && branchCategories.some((c) => c.parentId === categoryId)) {
    return {
      valid: false,
      normalizedParentId: null,
      error: 'لا يمكن تحويل قسم يحتوي على أقسام فرعية إلى قسم فرعي',
    };
  }

  return { valid: true, normalizedParentId: targetParentId };
}

/**
 * بناء شجرة أقسام السوبر ماركت من مستويين (قسم رئيسي + أقسام فرعية + حساب الصور والعدد الإجمالي)
 */
export function buildMarketCategoryTree<
  T extends {
    id: string;
    name: string;
    parentId?: string | null;
    imageUrl?: string | null;
    isAvailable?: boolean;
    displayOrder?: number;
    items?: any[];
  },
>(categories: T[]): Array<T & MarketCategoryNode<T>> {
  const available = (categories || []).filter((cat) => cat && cat.isAvailable !== false);
  const availableById = new Map<string, T>();
  for (const cat of available) {
    availableById.set(cat.id, cat);
  }

  const subCategoriesByParent = new Map<string, Array<T & { items: any[] }>>();
  const mainList: T[] = [];

  for (const cat of available) {
    const parentId = cat.parentId ? String(cat.parentId).trim() : null;
    const parent = parentId && parentId !== cat.id ? availableById.get(parentId) : undefined;
    // نعامل القسم كفرعي فقط إذا كان له أب متاح وليس فرعياً هو نفسه
    if (parent && !parent.parentId) {
      const catItems = Array.isArray(cat.items) ? cat.items : [];
      if (catItems.length > 0) {
        const list = subCategoriesByParent.get(parent.id) || [];
        list.push({ ...cat, items: catItems });
        subCategoriesByParent.set(parent.id, list);
      }
    } else {
      mainList.push(cat);
    }
  }

  const result: Array<T & MarketCategoryNode<T>> = [];

  for (const mainCat of mainList) {
    const directItems = Array.isArray(mainCat.items) ? mainCat.items : [];
    const subCategories = subCategoriesByParent.get(mainCat.id) || [];
    const totalItemsCount =
      directItems.length + subCategories.reduce((sum, sub) => sum + sub.items.length, 0);

    if (totalItemsCount <= 0) continue;

    const firstSubWithImage = subCategories.find((s) => s.imageUrl);
    const firstDirectItemWithImage = directItems.find((i: any) => i?.imageUrl);
    const firstSubItemWithImage = subCategories
      .flatMap((s) => s.items)
      .find((i: any) => i?.imageUrl);

    const coverImage =
      mainCat.imageUrl ||
      firstDirectItemWithImage?.imageUrl ||
      firstSubWithImage?.imageUrl ||
      firstSubItemWithImage?.imageUrl ||
      null;

    result.push({
      ...mainCat,
      directItems,
      subCategories,
      totalItemsCount,
      coverImage,
    });
  }

  return result;
}
