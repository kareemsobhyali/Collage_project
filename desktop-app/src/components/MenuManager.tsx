import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Image as ImageIcon, 
  Check, 
  ToggleLeft, 
  ToggleRight, 
  Layers, 
  FolderPlus,
  X,
  Link2,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  CheckCircle2,
  XCircle,
  Sliders,
  CheckSquare,
  Square,
  Upload,
} from 'lucide-react';
import { api, getFullImageUrl, getPublicWebUrl } from '../services/api';
import { toast } from '../utils/toast';
import { ConfirmModal } from './ConfirmModal';
import { BulkMenuImportModal } from './BulkMenuImportModal';
import { BulkItemEditorModal } from './BulkItemEditorModal';
import { MenuReorderModal } from './MenuReorderModal';
import { useLockBodyScroll } from '../utils/scrollLock';

interface MenuManagerProps {
  categories: any[];
  modifierGroups: any[];
  onRefresh: () => void;
  branch?: any;
}

export const MenuManager: React.FC<MenuManagerProps> = ({ categories, modifierGroups, onRefresh, branch }) => {
  const [activeCategoryId, setActiveCategoryId] = useState<string>('ALL');
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'item' | 'category'; id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // Category Form Modal
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryIsDeals, setCategoryIsDeals] = useState(false);
  const [categoryParentId, setCategoryParentId] = useState('');
  const [categoryImageUrl, setCategoryImageUrl] = useState('');
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  
  // Item Form Modal
  const [showItemModal, setShowItemModal] = useState(false);

  // Bulk Menu Import Modal (Excel/CSV)
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);

  // Bulk Items Full Editor Modal (تعديل سريع لكافة الأصناف)
  const [showBulkEditorModal, setShowBulkEditorModal] = useState(false);

  // نافذة ترتيب عرض الأقسام والأصناف
  const [showReorderModal, setShowReorderModal] = useState(false);
  const [reorderInitialTab, setReorderInitialTab] = useState<'CATEGORIES' | 'ITEMS'>('CATEGORIES');
  const [reorderCategoryId, setReorderCategoryId] = useState<string | undefined>(undefined);
  const [reorderingBusy, setReorderingBusy] = useState(false);

  // الأقسام المطوية (المغلقة) لتسهيل التصفح وعدم بقاء كل الأقسام مفتوحة
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState<Set<string>>(new Set());

  // طي أو فتح قسم محدد
  const toggleCategoryCollapse = (catId: string) => {
    setCollapsedCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) {
        next.delete(catId);
      } else {
        next.add(catId);
      }
      return next;
    });
  };

  // طي كافة الأقسام
  const collapseAllCategories = () => {
    setCollapsedCategoryIds(new Set(categories.map((c) => c.id)));
  };

  // فتح كافة الأقسام
  const expandAllCategories = () => {
    setCollapsedCategoryIds(new Set());
  };

  // ربط سريع لإضافات بقسم كامل
  const [catModifierModalData, setCatModifierModalData] = useState<{
    category: any;
    selectedGroupIds: string[];
    mode: 'APPEND' | 'REPLACE' | 'REMOVE';
  } | null>(null);
  const [submittingCatModifiers, setSubmittingCatModifiers] = useState(false);

  // تحديد متعدد للأصناف للإجراءات السريعة
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());

  // نافذة ربط الإضافات للأصناف المحددة جماعياً
  const [showBulkItemModifiersModal, setShowBulkItemModifiersModal] = useState(false);
  const [bulkItemModifierGroupIds, setBulkItemModifierGroupIds] = useState<string[]>([]);
  const [bulkItemModifierMode, setBulkItemModifierMode] = useState<'APPEND' | 'REPLACE' | 'REMOVE'>('APPEND');
  const [submittingBulkItemModifiers, setSubmittingBulkItemModifiers] = useState(false);

  useLockBodyScroll(
    showCategoryModal || 
    showItemModal || 
    showBulkImportModal || 
    showBulkEditorModal || 
    showReorderModal || 
    !!confirmDelete ||
    !!catModifierModalData ||
    showBulkItemModifiersModal
  );

  // تبديل تحديد صنف مفرد
  const toggleItemSelection = (itemId: string) => {
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  // تبديل تحديد كافة أصناف قسم معين
  const handleToggleSelectAllCategory = (cat: any) => {
    const catItemIds = (cat.items || []).map((it: any) => it.id);
    if (catItemIds.length === 0) return;
    const isAllSelected = catItemIds.every((id: string) => selectedItemIds.has(id));

    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (isAllSelected) {
        catItemIds.forEach((id: string) => next.delete(id));
      } else {
        catItemIds.forEach((id: string) => next.add(id));
      }
      return next;
    });
  };

  // إلغاء كافة التحديدات
  const handleClearSelection = () => {
    setSelectedItemIds(new Set());
  };

  // حفظ ربط الإضافات بالقسم
  const handleSaveCategoryModifiers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catModifierModalData) return;
    if (catModifierModalData.selectedGroupIds.length === 0 && catModifierModalData.mode !== 'REPLACE') {
      toast.error('يرجى تحديد قسم إضافات واحد على الأقل');
      return;
    }

    try {
      setSubmittingCatModifiers(true);
      const res = await api.linkModifiersToCategory(
        catModifierModalData.category.id,
        catModifierModalData.selectedGroupIds,
        catModifierModalData.mode
      );
      toast.success(`تم بنجاح تحديث إضافات قسم "${catModifierModalData.category.name}" (${res.affectedItemsCount || 0} صنف) ⚡`);
      setCatModifierModalData(null);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل ربط الإضافات بالقسم');
    } finally {
      setSubmittingCatModifiers(false);
    }
  };

  // حفظ ربط الإضافات للأصناف المحددة جماعياً
  const handleSaveBulkItemModifiers = async (e: React.FormEvent) => {
    e.preventDefault();
    const itemIds = Array.from(selectedItemIds);
    if (itemIds.length === 0) {
      toast.error('لم يتم تحديد أي صنف');
      return;
    }
    if (bulkItemModifierGroupIds.length === 0 && bulkItemModifierMode !== 'REPLACE') {
      toast.error('يرجى تحديد قسم إضافات واحد على الأقل');
      return;
    }

    try {
      setSubmittingBulkItemModifiers(true);
      const res = await api.bulkLinkModifiersToItems(
        itemIds,
        bulkItemModifierGroupIds,
        bulkItemModifierMode
      );
      toast.success(`تم بنجاح تطبيق الإضافات على (${res.affectedItemsCount || itemIds.length}) صنف ⚡`);
      setShowBulkItemModifiersModal(false);
      setBulkItemModifierGroupIds([]);
      setSelectedItemIds(new Set());
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل ربط الإضافات بالأصناف المحددة');
    } finally {
      setSubmittingBulkItemModifiers(false);
    }
  };
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemBasePrice, setItemBasePrice] = useState('');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [itemSizes, setItemSizes] = useState<{ name: string; price: string }[]>([]);
  const [itemCombos, setItemCombos] = useState<
    { id: string; title: string; description: string; price: string; badge: string }[]
  >([]);
  const [selectedModifierGroupIds, setSelectedModifierGroupIds] = useState<string[]>([]);
  const [itemIsDeal, setItemIsDeal] = useState(false);
  const [itemStockQuantity, setItemStockQuantity] = useState('');

  // فتح نافذة إضافة صنف
  const handleOpenAddItem = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('desktop_menu_scroll_y', String(window.scrollY || document.documentElement.scrollTop || 0));
    }
    setEditingItem(null);
    setItemName('');
    setItemCategoryId(categories.length > 0 ? categories[0].id : '');
    setItemDescription('');
    setItemBasePrice('');
    setItemImageUrl('');
    setItemSizes([]);
    setItemCombos([]);
    setSelectedModifierGroupIds([]);
    setItemIsDeal(false);
    setItemStockQuantity('');
    setShowItemModal(true);
  };

  // فتح نافذة تعديل صنف
  const handleOpenEditItem = (item: any) => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('desktop_menu_scroll_y', String(window.scrollY || document.documentElement.scrollTop || 0));
      sessionStorage.setItem('desktop_menu_item_id', item.id);
    }
    setEditingItem(item);
    setItemName(item.name);
    setItemCategoryId(item.categoryId);
    setItemDescription(item.description || '');
    setItemBasePrice(item.basePrice.toString());
    setItemImageUrl(item.imageUrl || '');
    setItemSizes(item.sizes ? item.sizes.map((s: any) => ({ name: s.name, price: s.price.toString() })) : []);

    let parsedCombos: any[] = [];
    if (item.comboItems) {
      try {
        const raw = typeof item.comboItems === 'string' ? JSON.parse(item.comboItems) : item.comboItems;
        if (Array.isArray(raw)) {
          parsedCombos = raw.map((c: any, idx: number) => ({
            id: c.id || `combo-${idx}`,
            title: c.title || '',
            description: c.description || '',
            price: c.price !== undefined ? String(c.price) : '',
            badge: c.badge || '',
          }));
        }
      } catch (_e) {
        parsedCombos = [];
      }
    }
    setItemCombos(parsedCombos);

    const linkedIds = item.modifierGroupLinks ? item.modifierGroupLinks.map((link: any) => link.groupId) : [];
    setSelectedModifierGroupIds(linkedIds);
    setItemIsDeal(Boolean(item.isDeal));
    setItemStockQuantity(
      item.stockQuantity !== null && item.stockQuantity !== undefined
        ? String(item.stockQuantity)
        : ''
    );
    setShowItemModal(true);
  };

  // استعادة موضع السكرول مرة واحدة فقط بعد إغلاق نافذة إضافة/تعديل الصنف ثم مسح الموضع المحفوظ
  useEffect(() => {
    if (typeof window === 'undefined' || showItemModal) return;
    const savedYStr = sessionStorage.getItem('desktop_menu_scroll_y');
    if (!savedYStr) return;
    sessionStorage.removeItem('desktop_menu_scroll_y');
    sessionStorage.removeItem('desktop_menu_item_id');
    const y = parseInt(savedYStr, 10);
    if (!isNaN(y) && y > 0) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      });
    }
  }, [showItemModal]);

  // رفع صورة للصنف
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const res = await api.uploadImage(file);
      setItemImageUrl(res.url);
      toast.success('تم رفع الصورة بنجاح');
    } catch (err: any) {
      toast.error(err.message || 'فشل رفع الصورة');
    } finally {
      setUploadingImage(false);
    }
  };

  // رفع صورة كارت القسم في وضع السوبر ماركت
  const handleCategoryImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingCategoryImage(true);
      const res = await api.uploadImage(file);
      if (res?.url) {
        setCategoryImageUrl(res.url);
        toast.success('تم رفع صورة القسم بنجاح');
      }
    } catch (err: any) {
      toast.error(err.message || 'فشل رفع صورة القسم');
    } finally {
      setUploadingCategoryImage(false);
      e.target.value = '';
    }
  };

  // فتح نافذة تعديل اسم القسم
  const handleOpenEditCategory = (cat: any) => {
    setEditingCategory(cat);
    setCategoryName(cat.name || '');
    setCategoryIsDeals(Boolean(cat.isDealsCategory));
    setCategoryParentId(cat.parentId || '');
    setCategoryImageUrl(cat.imageUrl || '');
    setShowCategoryModal(true);
  };

  // حفظ قسم (جديد أو تعديل)
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      toast.warning('يرجى كتابة اسم القسم أولاً');
      return;
    }
    try {
      const extraPayload = {
        parentId: categoryParentId ? categoryParentId : null,
        imageUrl: categoryImageUrl.trim() ? categoryImageUrl.trim() : null,
      };
      if (editingCategory) {
        await api.updateCategory(
          editingCategory.id,
          categoryName.trim(),
          editingCategory.displayOrder ?? 0,
          categoryIsDeals,
          extraPayload
        );
        toast.success('تم تعديل القسم بنجاح');
      } else {
        await api.createCategory(categoryName.trim(), 0, categoryIsDeals, extraPayload);
        toast.success('تمت إضافة قسم المنيو بنجاح');
      }
      setEditingCategory(null);
      setCategoryName('');
      setCategoryIsDeals(false);
      setCategoryParentId('');
      setCategoryImageUrl('');
      setShowCategoryModal(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل حفظ القسم');
    }
  };

  // تحريك سريع لقسم للأعلى أو للأسفل بضغطة واحدة
  const handleQuickMoveCategory = async (catId: string, delta: -1 | 1) => {
    if (reorderingBusy) return;
    const idx = categories.findIndex((c) => c.id === catId);
    if (idx < 0) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= categories.length) return;

    const nextIds = categories.map((c) => c.id);
    const [moved] = nextIds.splice(idx, 1);
    nextIds.splice(targetIdx, 0, moved);

    try {
      setReorderingBusy(true);
      await api.reorderMenu({ categoryIds: nextIds });
      toast.success('تم تحديث ترتيب القسم');
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل تحديث ترتيب القسم');
    } finally {
      setReorderingBusy(false);
    }
  };

  // تحريك سريع لصنف داخل القسم للأعلى أو للأسفل بضغطة واحدة
  const handleQuickMoveItem = async (cat: any, itemId: string, delta: -1 | 1) => {
    if (reorderingBusy) return;
    const list: any[] = Array.isArray(cat.items) ? cat.items : [];
    const idx = list.findIndex((it) => it.id === itemId);
    if (idx < 0) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const nextIds = list.map((it) => it.id);
    const [moved] = nextIds.splice(idx, 1);
    nextIds.splice(targetIdx, 0, moved);

    try {
      setReorderingBusy(true);
      await api.reorderMenu({ itemsByCategory: { [cat.id]: nextIds } });
      toast.success('تم تحديث ترتيب الصنف');
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل تحديث ترتيب الصنف');
    } finally {
      setReorderingBusy(false);
    }
  };

  // بدء حذف قسم
  const handleDeleteCategory = (id: string, name: string) => {
    setConfirmDelete({ type: 'category', id, name });
  };

  // بدء حذف صنف
  const handleDeleteItem = (id: string, name: string) => {
    setConfirmDelete({ type: 'item', id, name });
  };

  // تنفيذ الحذف الفعلي بعد تأكيد المودال
  const handleExecuteDelete = async () => {
    if (!confirmDelete) return;
    try {
      setDeleting(true);
      if (confirmDelete.type === 'item') {
        await api.deleteItem(confirmDelete.id);
        toast.success(`تم حذف صنف "${confirmDelete.name}" بنجاح`);
      } else {
        await api.deleteCategory(confirmDelete.id);
        if (activeCategoryId === confirmDelete.id) {
          setActiveCategoryId('ALL');
        }
        toast.success(`تم حذف قسم "${confirmDelete.name}" وجميع أصنافه`);
      }
      setConfirmDelete(null);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل تنفيذ عملية الحذف');
    } finally {
      setDeleting(false);
    }
  };

  // حالة جاري تبديل توفر القسم
  const [togglingCatId, setTogglingCatId] = useState<string | null>(null);

  // تبديل حالة توفر القسم بالكامل في المنيو
  const handleToggleCategoryAvailability = async (cat: any) => {
    try {
      setTogglingCatId(cat.id);
      const newAvail = cat.isAvailable === false ? true : false;
      await api.quickToggleStock({
        type: 'category',
        id: cat.id,
        isAvailable: newAvail,
      });
      if (newAvail) {
        toast.success(`تم تفعيل وتوفير قسم "${cat.name}" في المنيو بنجاح`);
      } else {
        toast.warning(`تم إيقاف قسم "${cat.name}" ولن يظهر للعملاء في المنيو`);
      }
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل تغيير حالة توفر القسم');
    } finally {
      setTogglingCatId(null);
    }
  };

  // حفظ صنف (إضافة أو تعديل)
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || !itemCategoryId || !itemBasePrice) {
      toast.warning('يرجى ملء الحقول المطلوبة (الاسم، القسم، السعر)');
      return;
    }

    try {
      const validCombos = itemCombos
        .filter(c => c.title.trim() && c.price !== '')
        .map((c, idx) => ({
          id: c.id || `combo-${Date.now()}-${idx}`,
          title: c.title.trim(),
          description: c.description.trim(),
          price: parseFloat(c.price) || 0,
          badge: c.badge.trim(),
        }));

      const payload: any = {
        categoryId: itemCategoryId,
        name: itemName.trim(),
        description: itemDescription.trim() || undefined,
        basePrice: parseFloat(itemBasePrice),
        imageUrl: itemImageUrl || undefined,
        comboItems: validCombos.length > 0 ? JSON.stringify(validCombos) : null,
        sizes: itemSizes.filter(s => s.name.trim() && s.price).map(s => ({
          name: s.name.trim(),
          price: parseFloat(s.price),
        })),
        modifierGroupIds: selectedModifierGroupIds,
        isDeal: itemIsDeal,
        ...(branch?.storeDisplayMode === 'MARKET'
          ? {
              stockQuantity:
                itemStockQuantity.trim() === ''
                  ? null
                  : Math.max(0, Math.floor(Number(itemStockQuantity) || 0)),
            }
          : {}),
      };

      if (editingItem) {
        await api.updateItem(editingItem.id, payload);
        // تحديث روابط الإضافات
        await api.linkModifiersToItem(editingItem.id, selectedModifierGroupIds);
        toast.success('تم حفظ تعديلات الصنف بنجاح');
      } else {
        await api.createItem(payload);
        toast.success('تمت إضافة الصنف الجديد بنجاح');
      }

      setShowItemModal(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل حفظ الصنف');
    }
  };

  // تبديل حالة توفر الصنف (زر سريع: متوفر / غير متوفر / نفد لفترة)
  const handleToggleAvailability = async (item: any, durationMinutes?: number) => {
    try {
      await api.toggleItemAvailability(item.id, !item.isAvailable, durationMinutes);
      if (durationMinutes) {
        toast.info(`تم ضبط نفاد مؤقت للصنف لمدة ${durationMinutes} دقيقة`);
      } else if (item.isAvailable) {
        toast.info(`تم تعيين صنف "${item.name}" كغير متوفر`);
      } else {
        toast.success(`تم تفعيل توفر صنف "${item.name}"`);
      }
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'فشل تحديث حالة الصنف');
    }
  };

  // نسخ رابط الصنف المباشر
  const handleCopyItemLink = (item: any) => {
    const branchIdentifier = branch?.slug || branch?.id || '';
    const baseUrl = getPublicWebUrl();
    const link = `${baseUrl}/?branch=${encodeURIComponent(branchIdentifier)}&item=${encodeURIComponent(item.id)}`;
    navigator.clipboard.writeText(link);
    setCopiedItemId(item.id);
    setTimeout(() => setCopiedItemId(null), 2500);
  };

  // تصفية الأصناف حسب القسم المختار
  const displayedCategories = activeCategoryId === 'ALL'
    ? categories
    : categories.filter(c => c.id === activeCategoryId);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setActiveCategoryId('ALL')}
            className={`h-9 px-4 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center justify-center ${
              activeCategoryId === 'ALL'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            كافة الأقسام
          </button>
          {categories.map(cat => {
            const isActive = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{cat.name}</span>
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${
                  isActive ? 'bg-indigo-500/60 text-white' : 'bg-slate-200/80 text-slate-600'
                }`}>
                  {cat.items?.length || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto flex-wrap">
          {categories.length > 0 && (
            <button
              type="button"
              onClick={collapsedCategoryIds.size === categories.length ? expandAllCategories : collapseAllCategories}
              className="h-9 px-3 rounded-xl text-xs font-bold transition-all border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shadow-2xs"
              title={collapsedCategoryIds.size === categories.length ? 'فتح وعرض كافة الأقسام' : 'طي وإغلاق كافة الأقسام للتركيز'}
            >
              {collapsedCategoryIds.size === categories.length ? (
                <>
                  <ChevronDown className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>فتح كافة الأقسام</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>طي كافة الأقسام</span>
                </>
              )}
            </button>
          )}

          {categories.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setReorderInitialTab(activeCategoryId !== 'ALL' ? 'ITEMS' : 'CATEGORIES');
                setReorderCategoryId(activeCategoryId !== 'ALL' ? activeCategoryId : categories[0]?.id);
                setShowReorderModal(true);
              }}
              className="flex-1 lg:flex-initial h-9 flex items-center justify-center gap-1.5 px-3.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-black transition-all shadow-sm whitespace-nowrap cursor-pointer active:scale-95"
              title="التحكم في ترتيب ظهور الأقسام وترتيب الأصناف داخل كل قسم في منيو العملاء"
            >
              <ArrowUpDown className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>ترتيب الأقسام والأصناف</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowBulkEditorModal(true)}
            className="flex-1 lg:flex-initial h-9 flex items-center justify-center gap-1.5 px-3.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-black transition-all shadow-2xs whitespace-nowrap cursor-pointer active:scale-95"
            title="تعديل الأسماء والأسعار والأحجام لكافة الأصناف في شاشة واحدة وسريعة"
          >
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>تعديل جماعي للأصناف</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBulkImportModal(true)}
            className="flex-1 lg:flex-initial h-9 flex items-center justify-center gap-1.5 px-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm whitespace-nowrap cursor-pointer active:scale-95"
            title="استيراد أصناف وقوائم كاملة دفعة واحدة من ملف إكسل أو نص"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>استيراد منيو (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setCategoryName('');
              setCategoryIsDeals(false);
              setShowCategoryModal(true);
            }}
            className="flex-1 lg:flex-initial h-9 flex items-center justify-center gap-1.5 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>إضافة قسم</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAddItem}
            className="flex-1 lg:flex-initial h-9 flex items-center justify-center gap-1.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>إضافة صنف</span>
          </button>
        </div>
      </div>

      {/* Categories & Items List */}
      {displayedCategories.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-100">
          <Layers className="w-16 h-16 mx-auto mb-3 opacity-30" />
          <h4 className="text-lg font-bold text-slate-700">المنيو فارغ حالياً</h4>
          <p className="text-sm mb-4">ابدأ بإضافة أول قسم وأول صنف في مطعمك، أو استورد منيو كامل دفعة واحدة من ملف Excel!</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowBulkImportModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>استيراد المنيو من Excel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setCategoryName('');
                setCategoryIsDeals(false);
                setShowCategoryModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition-all"
            >
              <FolderPlus className="w-4 h-4 text-indigo-600" />
              <span>إضافة قسم يدوياً</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {displayedCategories.map(cat => {
            const isCollapsed = collapsedCategoryIds.has(cat.id);
            const catGlobalIdx = categories.findIndex((c) => c.id === cat.id);
            const isCatAvailable = cat.isAvailable !== false;
            return (
              <div 
                key={cat.id} 
                className={`bg-white rounded-2xl border overflow-hidden shadow-2xs transition-all ${
                  isCatAvailable 
                    ? 'border-slate-200' 
                    : 'border-rose-300 ring-1 ring-rose-200/60 bg-rose-50/15'
                }`}
              >
                {/* Collapsible Category Header */}
                <div 
                  onClick={() => toggleCategoryCollapse(cat.id)}
                  className={`flex flex-wrap items-center justify-between gap-2 p-3.5 sm:p-4 transition-colors cursor-pointer select-none border-b ${
                    isCatAvailable
                      ? 'bg-slate-50/80 hover:bg-slate-100/80 border-slate-100'
                      : 'bg-rose-50/60 hover:bg-rose-50 border-rose-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-transform shrink-0 ${isCollapsed ? '-rotate-90 text-slate-400 bg-slate-200/60' : 'text-indigo-600 bg-indigo-100/60'}`}>
                      <ChevronDown className="w-4 h-4" />
                    </div>
                    {catGlobalIdx >= 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 font-mono text-xs font-black shrink-0" title="ترتيب ظهور القسم في المنيو">
                        #{catGlobalIdx + 1}
                      </span>
                    )}
                    <h3 className="text-base font-black text-slate-800 flex items-center gap-2 truncate">
                      <span>{cat.name}</span>
                      <span className="text-xs text-slate-400 font-normal">({cat.items?.length || 0} صنف)</span>
                      {(cat.isDealsCategory || /عروض|عرض/i.test(cat.name)) && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-2xs shrink-0 flex items-center gap-1">
                          🏷️ قسم عروض
                        </span>
                      )}
                      {!isCatAvailable && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white shadow-2xs shrink-0">
                          القسم موقوف ⛔
                        </span>
                      )}
                    </h3>
                    {isCollapsed && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 hidden sm:inline-block">
                        القسم مطوي (اضغط للعرض)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap" onClick={(e) => e.stopPropagation()}>
                    {/* زر إيقاف / تفعيل القسم */}
                    <button
                      type="button"
                      disabled={togglingCatId === cat.id}
                      onClick={() => handleToggleCategoryAvailability(cat)}
                      className={`px-2.5 py-1 text-xs font-black rounded-lg transition-all border flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                        isCatAvailable
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border-emerald-200'
                          : 'bg-rose-600 text-white hover:bg-emerald-600 border-rose-600 shadow-xs'
                      }`}
                      title={isCatAvailable ? 'اضغط لإيقاف هذا القسم وإخفائه من المنيو' : 'اضغط لإعادة تفعيل وتوفير هذا القسم للعملاء'}
                    >
                      {isCatAvailable ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="hidden sm:inline">القسم متاح</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5 text-white" />
                          <span>القسم موقوف ⛔</span>
                        </>
                      )}
                    </button>
                    {categories.length > 1 && (
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          disabled={reorderingBusy || catGlobalIdx <= 0}
                          onClick={() => handleQuickMoveCategory(cat.id, -1)}
                          className="p-1 rounded text-slate-600 hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="تقديم القسم للأعلى في العرض"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={reorderingBusy || catGlobalIdx < 0 || catGlobalIdx >= categories.length - 1}
                          onClick={() => handleQuickMoveCategory(cat.id, 1)}
                          className="p-1 rounded text-slate-600 hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="تأخير القسم للأسفل في العرض"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {(cat.items?.length || 0) > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setReorderInitialTab('ITEMS');
                          setReorderCategoryId(cat.id);
                          setShowReorderModal(true);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-indigo-200 cursor-pointer flex items-center gap-1"
                        title={`ترتيب الأصناف داخل قسم "${cat.name}"`}
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">ترتيب الأصناف</span>
                      </button>
                    )}

                    {/* زر ربط إضافات بكامل القسم */}
                    <button
                      type="button"
                      onClick={() => setCatModifierModalData({
                        category: cat,
                        selectedGroupIds: [],
                        mode: 'APPEND'
                      })}
                      className="px-2.5 py-1 text-xs font-black text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg transition-all border border-amber-300 cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95"
                      title={`ربط أقسام إضافات بجميع أصناف قسم "${cat.name}" دفعة واحدة`}
                    >
                      <Sliders className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="hidden sm:inline">ربط إضافات بالقسم</span>
                      <span className="text-[10px] bg-amber-200/80 text-amber-900 px-1 rounded-full font-bold">⚡</span>
                    </button>

                    {/* زر تحديد كافة أصناف القسم لإجراءات جماعية */}
                    {(cat.items?.length || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => handleToggleSelectAllCategory(cat)}
                        className="px-2 py-1 text-xs font-bold text-slate-600 hover:text-indigo-700 bg-white hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer flex items-center gap-1 shadow-2xs"
                        title="تحديد كل أصناف هذا القسم لتطبيق تعديلات وإضافات جماعية"
                      >
                        {(cat.items || []).every((it: any) => selectedItemIds.has(it.id)) ? (
                          <>
                            <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                            <span className="hidden md:inline text-indigo-700">إلغاء التحديد</span>
                          </>
                        ) : (
                          <>
                            <Square className="w-3.5 h-3.5 text-slate-400" />
                            <span className="hidden md:inline">تحديد الكل</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenEditCategory(cat)}
                      className="px-2 py-1 text-xs font-bold text-slate-600 hover:text-indigo-700 bg-white hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                      title="تعديل اسم القسم"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCategoryCollapse(cat.id)}
                      className="px-2.5 py-1 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer shadow-2xs"
                    >
                      {isCollapsed ? 'عرض الأصناف' : 'إغلاق القسم'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id, cat.name)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100 cursor-pointer"
                      title={`حذف قسم "${cat.name}" وجميع الأصناف التابعة له`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="text-[11px] hidden sm:inline">حذف القسم</span>
                    </button>
                  </div>
                </div>

                {/* Items Cards */}
                {!isCollapsed && (
                  <div className="p-4 bg-slate-50/20">
                    {(!cat.items || cat.items.length === 0) ? (
                      <div className="text-center py-6 text-slate-400 text-xs">
                        لا توجد أصناف في هذا القسم حالياً.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {cat.items?.map((item: any, itemIdx: number) => (
                  <div
                    key={item.id}
                    id={`menu-item-${item.id}`}
                    className={`bg-white rounded-2xl border p-4 transition-all shadow-sm flex flex-col justify-between ${
                      selectedItemIds.has(item.id)
                        ? 'ring-2 ring-indigo-500 border-indigo-400 bg-indigo-50/15'
                        : item.isAvailable ? 'border-slate-200' : 'border-rose-200 bg-rose-50/20 opacity-80'
                    }`}
                  >
                    <div>
                      {/* Item Top: Image + Info */}
                      <div className="flex gap-3 mb-3">
                        {item.imageUrl ? (
                          <img
                            src={getFullImageUrl(item.imageUrl)}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-100 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                            <ImageIcon className="w-6 h-6" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleItemSelection(item.id);
                                }}
                                className={`w-5 h-5 rounded-md flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                                  selectedItemIds.has(item.id)
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'bg-white hover:bg-slate-100 text-slate-400 border border-slate-300'
                                }`}
                                title={selectedItemIds.has(item.id) ? 'إلغاء تحديد الصنف' : 'تحديد هذا الصنف'}
                              >
                                {selectedItemIds.has(item.id) && <Check className="w-3 h-3 stroke-[3]" />}
                              </button>
                              <h4 className="font-black text-sm text-slate-900 flex items-center gap-1.5 flex-wrap truncate">
                                <span>{item.name}</span>
                                {item.isDeal && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black border border-amber-200 shrink-0">
                                    🏷️ عرض خاص
                                  </span>
                                )}
                              </h4>
                            </div>
                            <span
                              className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 font-mono text-[10px] font-black shrink-0"
                              title="ترتيب الصنف داخل القسم"
                            >
                              #{itemIdx + 1}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{item.description}</p>
                          <div className="flex items-center gap-2 flex-wrap mt-1">
                            <span className="text-sm font-black text-indigo-700">
                              {item.basePrice} ج.م
                            </span>
                            {branch?.storeDisplayMode === 'MARKET' &&
                              item.stockQuantity !== null &&
                              item.stockQuantity !== undefined && (
                                <span
                                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                                    item.stockQuantity <= 0
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : item.stockQuantity <= 5
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                                  }`}
                                >
                                  {item.stockQuantity <= 0 ? 'نفدت الكمية' : `المتاح: ${item.stockQuantity}`}
                                </span>
                              )}
                          </div>
                        </div>
                      </div>

                      {/* Sizes info */}
                      {item.sizes && item.sizes.length > 0 && (
                        <div className="mb-2 text-xs flex flex-wrap gap-1">
                          <span className="text-slate-400">الأحجام:</span>
                          {item.sizes.map((s: any) => (
                            <span key={s.id} className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-bold">
                              {s.name} ({s.price} ج.م)
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Linked Modifiers */}
                      {item.modifierGroupLinks && item.modifierGroupLinks.length > 0 && (
                        <div className="mb-3 text-[11px] flex flex-wrap gap-1">
                          <span className="text-slate-400">الإضافات:</span>
                          {item.modifierGroupLinks.map((link: any) => (
                            <span key={link.id} className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-bold">
                              {link.group?.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        {/* Availability Toggle */}
                        <button
                          onClick={() => handleToggleAvailability(item)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-colors ${
                            item.isAvailable
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                          }`}
                          title="تبديل حالة التوفر"
                        >
                          {item.isAvailable ? (
                            <>
                              <ToggleRight className="w-4 h-4 text-emerald-600" />
                              <span>متوفر</span>
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="w-4 h-4 text-rose-600" />
                              <span>
                                {item.unavailableUntil
                                  ? `نفد مؤقتاً (يعود ${new Date(item.unavailableUntil).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })})`
                                  : 'غير متوفر (نفد)'}
                              </span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          {(cat.items?.length || 0) > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={reorderingBusy || itemIdx <= 0}
                                onClick={() => handleQuickMoveItem(cat, item.id, -1)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                title="تقديم الصنف في الترتيب داخل القسم"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={reorderingBusy || itemIdx >= (cat.items?.length || 1) - 1}
                                onClick={() => handleQuickMoveItem(cat, item.id, 1)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                title="تأخير الصنف في الترتيب داخل القسم"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyItemLink(item)}
                            className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                              copiedItemId === item.id
                                ? 'text-emerald-600 bg-emerald-50'
                                : 'text-slate-500 hover:text-indigo-600 hover:bg-slate-100'
                            }`}
                            title="نسخ رابط العرض / الصنف المباشر"
                          >
                            {copiedItemId === item.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Link2 className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleOpenEditItem(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                            title="تعديل الصنف"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id, item.name)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                            title="حذف الصنف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {item.isAvailable && (
                        <div className="flex items-center gap-1 flex-wrap pt-1">
                          <span className="text-[10px] font-bold text-slate-400">نفد لفترة:</span>
                          {[
                            { label: '30 د', mins: 30 },
                            { label: '1 س', mins: 60 },
                            { label: '2 س', mins: 120 },
                          ].map((p) => (
                            <button
                              key={p.mins}
                              type="button"
                              onClick={() => handleToggleAvailability(item, p.mins)}
                              className="text-[10px] px-2 py-0.5 rounded-lg font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors"
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  })}
</div>
)}

      {/* Modal: Add/Edit Category */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 sm:p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm sm:text-base font-black text-slate-800">
                {editingCategory ? 'تعديل اسم القسم' : 'إضافة قسم منيو جديد'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(null);
                  setShowCategoryModal(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم القسم *</label>
                <input
                  type="text"
                  placeholder="مثال: سندوتشات، مقبلات، مشروبات"
                  value={categoryName}
                  onChange={e => setCategoryName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نوع القسم (رئيسي أو فرعي)</label>
                <select
                  value={categoryParentId}
                  onChange={e => setCategoryParentId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                >
                  <option value="">قسم رئيسي (يظهر ككارت في واجهة السوبر ماركت)</option>
                  {categories
                    .filter((c) => !c.parentId && c.id !== editingCategory?.id)
                    .map((pCat) => (
                      <option key={pCat.id} value={pCat.id}>
                        قسم فرعي تحت: {pCat.name}
                      </option>
                    ))}
                </select>
              </div>

              {branch?.storeDisplayMode === 'MARKET' && (
                <div className="p-3 bg-cyan-50/60 border border-cyan-200 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {categoryImageUrl ? (
                        <img
                          src={getFullImageUrl(categoryImageUrl)}
                          alt="صورة القسم"
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-800 block">
                          صورة كارت القسم (وضع السوبر ماركت)
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          تظهر كصورة الكارت أمام العملاء (اختياري)
                        </span>
                      </div>
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-black shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingCategoryImage ? 'جاري الرفع...' : 'رفع صورة'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingCategoryImage}
                        onChange={handleCategoryImageFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="أو ضع رابط الصورة مباشرة https://..."
                      value={categoryImageUrl}
                      onChange={e => setCategoryImageUrl(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      dir="ltr"
                    />
                    {categoryImageUrl && (
                      <button
                        type="button"
                        onClick={() => setCategoryImageUrl('')}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>
              )}

              <label className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 cursor-pointer flex items-center justify-between transition-all hover:bg-amber-50/90 select-none">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">🏷️</span>
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">تصنيف هذا القسم كقسم عروض وتخفيضات</span>
                    <span className="text-[10px] text-slate-500 block">أصناف هذا القسم ستُعامل كعروض وتخفيضات تلقائياً</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={categoryIsDeals}
                  onChange={e => setCategoryIsDeals(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-0 cursor-pointer"
                />
              </label>
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-center"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-none px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-md shadow-indigo-600/20 transition-all active:scale-95 text-center"
                >
                  حفظ القسم
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Item */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="text-base font-black text-slate-800">
                {editingItem ? 'تعديل الصنف' : 'إضافة صنف جديد إلى المنيو'}
              </h3>
              <button onClick={() => setShowItemModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-600 mb-1">اسم الصنف *</label>
                  <input
                    type="text"
                    placeholder="مثال: برجر دبل تشيز"
                    value={itemName}
                    onChange={e => setItemName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-600 mb-1">القسم *</label>
                  <select
                    value={itemCategoryId}
                    onChange={e => setItemCategoryId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الوصف</label>
                <textarea
                  rows={2}
                  placeholder="مكونات الصنف أو تفاصيل الوجبة..."
                  value={itemDescription}
                  onChange={e => setItemDescription(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <label className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 cursor-pointer flex items-center justify-between transition-all hover:bg-amber-50/90 select-none">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">🏷️</span>
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">تمييز الصنف كعرض خاص (Deal)</span>
                    <span className="text-[10px] text-slate-500 block">يظهر كعرض خاص في قائمة الأصناف وشاشات الطلب</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={itemIsDeal}
                  onChange={e => setItemIsDeal(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-0 cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">السعر الأساسي (ج.م) *</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="85"
                    value={itemBasePrice}
                    onChange={e => setItemBasePrice(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">صورة الصنف</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  {uploadingImage && <span className="text-[11px] text-indigo-600 block mt-1">جاري الرفع...</span>}
                  {itemImageUrl && (
                    <div className="flex items-center gap-2 mt-2">
                      <img
                        src={getFullImageUrl(itemImageUrl)}
                        alt="معاينة"
                        className="w-10 h-10 rounded-lg object-cover border border-emerald-200"
                      />
                      <span className="text-[11px] text-emerald-600 font-bold">✓ تم رفع الصورة بنجاح</span>
                    </div>
                  )}
                </div>
              </div>

              {branch?.storeDisplayMode === 'MARKET' && (
                <div className="p-3 bg-cyan-50/70 border border-cyan-200 rounded-xl space-y-1">
                  <label className="block text-xs font-black text-cyan-900">
                    الكمية المتاحة في المخزون (وضع السوبر ماركت)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="اتركه فارغاً لمخزون غير محدود"
                    value={itemStockQuantity}
                    onChange={e => setItemStockQuantity(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-cyan-300 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <p className="text-[10px] text-cyan-700 font-bold">
                    يُخصم تلقائياً عند الطلب وعند 0 يصبح غير متوفر ويُستعاد عند الإلغاء.
                  </p>
                </div>
              )}

              {/* Sizes Section */}
              <div className="border border-slate-200 p-3 rounded-xl bg-slate-50">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700">الأحجام المتاحة (اختياري)</label>
                  <button
                    type="button"
                    onClick={() => setItemSizes([...itemSizes, { name: '', price: '' }])}
                    className="text-[11px] text-indigo-600 hover:underline font-bold"
                  >
                    + إضافة حجم
                  </button>
                </div>
                {itemSizes.map((size, sIdx) => (
                  <div key={sIdx} className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="اسم الحجم (مثال: كبير)"
                      value={size.name}
                      onChange={e => {
                        const copy = [...itemSizes];
                        copy[sIdx].name = e.target.value;
                        setItemSizes(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 border rounded-lg text-xs"
                    />
                    <input
                      type="number"
                      placeholder="السعر"
                      value={size.price}
                      onChange={e => {
                        const copy = [...itemSizes];
                        copy[sIdx].price = e.target.value;
                        setItemSizes(copy);
                      }}
                      className="w-24 px-2.5 py-1.5 border rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setItemSizes(itemSizes.filter((_, i) => i !== sIdx))}
                      className="text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Combo / Upsell Offers Section */}
              <div className="border border-amber-200 p-3 rounded-xl bg-amber-50/40">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block">
                      🍟 عروض الكومبو والمكملات المقترحة عند طلب الصنف (اختياري)
                    </label>
                    <span className="text-[11px] text-slate-500">
                      تحكم في العروض التي تظهر للعميل داخل نافذة طلب هذا الصنف (إذا تركتها فارغة لن يظهر أي عرض)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setItemCombos([
                          ...itemCombos,
                          {
                            id: `combo-${Date.now()}`,
                            title: '🍟 + 🥤 عرض كومبو التوفير',
                            description: 'أضف بطاطس مقلية ذهبية وكانز بيبسي مثلج مع وجبتك',
                            price: '25',
                            badge: 'توفير 20%',
                          },
                        ])
                      }
                      className="text-[11px] bg-amber-100 hover:bg-amber-200 text-amber-800 px-2.5 py-1 rounded-lg font-bold transition-colors"
                    >
                      ⚡ قالب كومبو سريع
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setItemCombos([
                          ...itemCombos,
                          {
                            id: `combo-${Date.now()}`,
                            title: '',
                            description: '',
                            price: '',
                            badge: '',
                          },
                        ])
                      }
                      className="text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded-lg font-bold transition-colors"
                    >
                      + إضافة عرض جديد
                    </button>
                  </div>
                </div>

                {itemCombos.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    لا توجد عروض مضافة لهذا الصنف حالياً. اضغط "+ إضافة عرض جديد" لإظهار عرض خاص للعميل عند اختيار الصنف.
                  </p>
                ) : (
                  <div className="space-y-2.5 mt-2">
                    {itemCombos.map((combo, cIdx) => (
                      <div
                        key={combo.id || cIdx}
                        className="p-2.5 bg-white border border-amber-200 rounded-xl space-y-2 shadow-sm"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="اسم العرض (مثال: 🍟 + 🥤 عرض كومبو بطاطس وكانز)"
                            value={combo.title}
                            onChange={e => {
                              const copy = [...itemCombos];
                              copy[cIdx].title = e.target.value;
                              setItemCombos(copy);
                            }}
                            className="flex-1 px-2.5 py-1.5 border rounded-lg text-xs font-bold"
                          />
                          <input
                            type="number"
                            placeholder="السعر (+ج.م)"
                            value={combo.price}
                            onChange={e => {
                              const copy = [...itemCombos];
                              copy[cIdx].price = e.target.value;
                              setItemCombos(copy);
                            }}
                            className="w-24 px-2.5 py-1.5 border rounded-lg text-xs font-bold text-amber-800"
                          />
                          <input
                            type="text"
                            placeholder="شارة (مثال: توفير 20%)"
                            value={combo.badge}
                            onChange={e => {
                              const copy = [...itemCombos];
                              copy[cIdx].badge = e.target.value;
                              setItemCombos(copy);
                            }}
                            className="w-28 px-2.5 py-1.5 border rounded-lg text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setItemCombos(itemCombos.filter((_, i) => i !== cIdx))}
                            className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg"
                            title="حذف هذا العرض"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="وصف العرض للعميل (مثال: أضف بطاطس مقلية ذهبية وكانز بيبسي مثلج مع وجبتك)"
                          value={combo.description}
                          onChange={e => {
                            const copy = [...itemCombos];
                            copy[cIdx].description = e.target.value;
                            setItemCombos(copy);
                          }}
                          className="w-full px-2.5 py-1.5 border rounded-lg text-xs text-slate-600"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linking Modifier Groups directly to the Item */}
              <div className="border border-slate-200 p-3 rounded-xl bg-slate-50">
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  ربط مجموعات الإضافات بهذا الصنف:
                </label>
                {modifierGroups.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    لم تقم بإنشاء مجموعات إضافات بعد. يمكنك إنشاؤها من تبويب "أقسام الإضافات".
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {modifierGroups.map(group => {
                      const isChecked = selectedModifierGroupIds.includes(group.id);
                      return (
                        <label
                          key={group.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={e => {
                              if (e.target.checked) {
                                setSelectedModifierGroupIds([...selectedModifierGroupIds, group.id]);
                              } else {
                                setSelectedModifierGroupIds(selectedModifierGroupIds.filter(id => id !== group.id));
                              }
                            }}
                            className="rounded text-indigo-600 focus:ring-0"
                          />
                          <span className="font-bold">{group.title}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="flex-1 sm:flex-initial px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors text-center"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-initial px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow transition-all active:scale-95 text-center"
                >
                  حفظ الصنف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* تأكيد حذف صنف أو قسم */}
      <ConfirmModal
        isOpen={!!confirmDelete}
        title={confirmDelete?.type === 'item' ? 'حذف صنف من المنيو' : 'حذف قسم كامل'}
        message={
          confirmDelete?.type === 'item'
            ? `هل أنت متأكد من حذف صنف "${confirmDelete?.name}" نهائياً من قائمة الطعام؟`
            : `هل أنت متأكد من حذف قسم "${confirmDelete?.name}"؟ سيتم حذف جميع الأصناف التابعة له!`
        }
        confirmText="نعم، احذف"
        cancelText="إلغاء"
        variant="danger"
        loading={deleting}
        onConfirm={handleExecuteDelete}
        onClose={() => !deleting && setConfirmDelete(null)}
      />

      {/* نافذة استيراد المنيو المجمع (Excel / CSV) */}
      <BulkMenuImportModal
        isOpen={showBulkImportModal}
        branch={branch}
        onClose={() => setShowBulkImportModal(false)}
        onSuccess={() => {
          setShowBulkImportModal(false);
          onRefresh();
        }}
      />

      {/* نافذة تعديل أصناف المنيو بشكل كامل ومجمّع */}
      <BulkItemEditorModal
        isOpen={showBulkEditorModal}
        categories={categories}
        isMarketMode={branch?.storeDisplayMode === 'MARKET'}
        onClose={() => setShowBulkEditorModal(false)}
        onSuccess={() => {
          setShowBulkEditorModal(false);
          onRefresh();
        }}
      />

      {/* نافذة ترتيب عرض الأقسام والأصناف */}
      <MenuReorderModal
        isOpen={showReorderModal}
        categories={categories}
        initialTab={reorderInitialTab}
        initialCategoryId={reorderCategoryId}
        onClose={() => setShowReorderModal(false)}
        onSuccess={() => {
          onRefresh();
        }}
      />

      {/* شريط الإجراءات السريعة العائم عند تحديد أصناف متعددة */}
      {selectedItemIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-4 sm:px-6 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-3 sm:gap-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-black">
              {selectedItemIds.size}
            </div>
            <span className="text-xs sm:text-sm font-black hidden sm:inline">صنف محدد</span>
          </div>
          <div className="h-5 w-px bg-slate-700 shrink-0" />
          <button
            type="button"
            onClick={() => {
              setBulkItemModifierGroupIds([]);
              setBulkItemModifierMode('APPEND');
              setShowBulkItemModifiersModal(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-4 h-4" />
            <span>⚡ ربط الإضافات للأصناف المحددة ({selectedItemIds.size})</span>
          </button>
          <button
            type="button"
            onClick={handleClearSelection}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            إلغاء ✕
          </button>
        </div>
      )}

      {/* نافذة الربط السريع لأقسام الإضافات بقسم أصناف كامل */}
      {catModifierModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-bold">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
                    <span>ربط أقسام إضافات بقسم:</span>
                    <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                      {catModifierModalData.category.name}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    تطبيق سريع على كافة أصناف هذا القسم ({catModifierModalData.category.items?.length || 0} صنف)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCatModifierModalData(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategoryModifiers} className="flex-1 flex flex-col min-h-0 space-y-4">
              {/* نمط تطبيق الإضافات */}
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl shrink-0">
                <label className="text-xs font-black text-slate-700 block mb-2">طريقة تطبيق الإضافات على أصناف القسم:</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCatModifierModalData({ ...catModifierModalData, mode: 'APPEND' })}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col gap-1 cursor-pointer ${
                      catModifierModalData.mode === 'APPEND'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 ring-1 ring-emerald-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">➕ إضافة ودمج</span>
                      {catModifierModalData.mode === 'APPEND' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 leading-tight">يضيف الإضافات المحددة ويُبقي على إضافات الصنف السابقة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatModifierModalData({ ...catModifierModalData, mode: 'REPLACE' })}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col gap-1 cursor-pointer ${
                      catModifierModalData.mode === 'REPLACE'
                        ? 'bg-amber-50 border-amber-300 text-amber-950 ring-1 ring-amber-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">🔄 استبدال شامل</span>
                      {catModifierModalData.mode === 'REPLACE' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 leading-tight">تكون هذه الإضافات فقط هي المرتبطة وتُحذف القديمة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatModifierModalData({ ...catModifierModalData, mode: 'REMOVE' })}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col gap-1 cursor-pointer ${
                      catModifierModalData.mode === 'REMOVE'
                        ? 'bg-rose-50 border-rose-300 text-rose-950 ring-1 ring-rose-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">➖ فك وإزالة</span>
                      {catModifierModalData.mode === 'REMOVE' && <Check className="w-3.5 h-3.5 text-rose-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 leading-tight">يزيل هذه الإضافات فقط من جميع أصناف القسم</span>
                  </button>
                </div>
              </div>

              {/* قائمة مجموعات الإضافات */}
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="flex items-center justify-between mb-2 shrink-0">
                  <span className="text-xs font-black text-slate-700">
                    أقسام الإضافات المتاحة ({modifierGroups.length}):
                  </span>
                  {modifierGroups.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCatModifierModalData({
                          ...catModifierModalData,
                          selectedGroupIds: modifierGroups.map(g => g.id)
                        })}
                        className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        تحديد الكل
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setCatModifierModalData({
                          ...catModifierModalData,
                          selectedGroupIds: []
                        })}
                        className="text-[11px] font-bold text-slate-400 hover:underline cursor-pointer"
                      >
                        إلغاء التحديد
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-y-auto no-scrollbar space-y-2 flex-1 pr-1">
                  {modifierGroups.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      لا توجد أقسام إضافات مضافة بعد. توجه لتبويب "أقسام الإضافات" لإنشائها أولاً.
                    </div>
                  ) : (
                    modifierGroups.map((group) => {
                      const isChecked = catModifierModalData.selectedGroupIds.includes(group.id);
                      return (
                        <label
                          key={group.id}
                          className={`flex items-start gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-amber-50/80 border-amber-300 text-slate-900 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setCatModifierModalData({
                                  ...catModifierModalData,
                                  selectedGroupIds: [...catModifierModalData.selectedGroupIds, group.id]
                                });
                              } else {
                                setCatModifierModalData({
                                  ...catModifierModalData,
                                  selectedGroupIds: catModifierModalData.selectedGroupIds.filter(id => id !== group.id)
                                });
                              }
                            }}
                            className="mt-0.5 rounded text-amber-600 focus:ring-0 w-4 h-4 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs">{group.title}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                  group.isRequired ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {group.isRequired ? 'إجباري' : 'اختياري'}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  (أقصى: {group.maxSelection})
                                </span>
                              </div>
                            </div>
                            {group.options && group.options.length > 0 && (
                              <div className="text-[11px] text-slate-500 mt-1 truncate">
                                {group.options.map((o: any) => o.name).join('، ')}
                              </div>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* زر التطبيق */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs text-slate-500">
                  محدد: <strong className="text-slate-800">{catModifierModalData.selectedGroupIds.length}</strong> قسم إضافات
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCatModifierModalData(null)}
                    disabled={submittingCatModifiers}
                    className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCatModifiers || (catModifierModalData.selectedGroupIds.length === 0 && catModifierModalData.mode !== 'REPLACE')}
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-black rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {submittingCatModifiers ? 'جاري التطبيق...' : `تطبيق على قسم ${catModifierModalData.category.name} ⚡`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* نافذة الربط السريع لأقسام الإضافات بالأصناف المحددة جماعياً */}
      {showBulkItemModifiersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
                    <span>ربط إضافات بالأصناف المحددة</span>
                    <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200 font-mono">
                      ({selectedItemIds.size} صنف)
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    سيتم تطبيق الإضافات المحددة على كافة الأصناف التي قمت باختيارها دفعة واحدة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkItemModifiersModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBulkItemModifiers} className="flex-1 flex flex-col min-h-0 space-y-4">
              {/* نمط تطبيق الإضافات */}
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl shrink-0">
                <label className="text-xs font-black text-slate-700 block mb-2">طريقة تطبيق الإضافات:</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkItemModifierMode('APPEND')}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col gap-1 cursor-pointer ${
                      bulkItemModifierMode === 'APPEND'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 ring-1 ring-emerald-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">➕ إضافة ودمج</span>
                      {bulkItemModifierMode === 'APPEND' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 leading-tight">يضيف الإضافات ويحتفظ بالإضافات السابقة للأصناف</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkItemModifierMode('REPLACE')}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col gap-1 cursor-pointer ${
                      bulkItemModifierMode === 'REPLACE'
                        ? 'bg-amber-50 border-amber-300 text-amber-950 ring-1 ring-amber-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">🔄 استبدال شامل</span>
                      {bulkItemModifierMode === 'REPLACE' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 leading-tight">تكون هذه الإضافات فقط هي المرتبطة وتُحذف القديمة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkItemModifierMode('REMOVE')}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col gap-1 cursor-pointer ${
                      bulkItemModifierMode === 'REMOVE'
                        ? 'bg-rose-50 border-rose-300 text-rose-950 ring-1 ring-rose-300'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">➖ فك وإزالة</span>
                      {bulkItemModifierMode === 'REMOVE' && <Check className="w-3.5 h-3.5 text-rose-600" />}
                    </div>
                    <span className="text-[10px] text-slate-500 leading-tight">يزيل هذه الإضافات فقط من الأصناف المحددة</span>
                  </button>
                </div>
              </div>

              {/* قائمة مجموعات الإضافات */}
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="flex items-center justify-between mb-2 shrink-0">
                  <span className="text-xs font-black text-slate-700">
                    أقسام الإضافات ({modifierGroups.length}):
                  </span>
                  {modifierGroups.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBulkItemModifierGroupIds(modifierGroups.map(g => g.id))}
                        className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        تحديد الكل
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setBulkItemModifierGroupIds([])}
                        className="text-[11px] font-bold text-slate-400 hover:underline cursor-pointer"
                      >
                        إلغاء التحديد
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-y-auto no-scrollbar space-y-2 flex-1 pr-1">
                  {modifierGroups.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      لا توجد أقسام إضافات بعد. توجه لتبويب "أقسام الإضافات" لإنشائها أولاً.
                    </div>
                  ) : (
                    modifierGroups.map((group) => {
                      const isChecked = bulkItemModifierGroupIds.includes(group.id);
                      return (
                        <label
                          key={group.id}
                          className={`flex items-start gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-indigo-50/80 border-indigo-300 text-slate-900 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setBulkItemModifierGroupIds([...bulkItemModifierGroupIds, group.id]);
                              } else {
                                setBulkItemModifierGroupIds(bulkItemModifierGroupIds.filter(id => id !== group.id));
                              }
                            }}
                            className="mt-0.5 rounded text-indigo-600 focus:ring-0 w-4 h-4 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs">{group.title}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                  group.isRequired ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {group.isRequired ? 'إجباري' : 'اختياري'}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  (أقصى: {group.maxSelection})
                                </span>
                              </div>
                            </div>
                            {group.options && group.options.length > 0 && (
                              <div className="text-[11px] text-slate-500 mt-1 truncate">
                                {group.options.map((o: any) => o.name).join('، ')}
                              </div>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* زر التطبيق */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs text-slate-500">
                  محدد: <strong className="text-slate-800">{bulkItemModifierGroupIds.length}</strong> قسم إضافات
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkItemModifiersModal(false)}
                    disabled={submittingBulkItemModifiers}
                    className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submittingBulkItemModifiers || (bulkItemModifierGroupIds.length === 0 && bulkItemModifierMode !== 'REPLACE')}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {submittingBulkItemModifiers ? 'جاري التطبيق...' : `تطبيق على (${selectedItemIds.size}) صنف ⚡`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
