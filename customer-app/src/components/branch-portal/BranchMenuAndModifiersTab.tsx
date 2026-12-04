import React from 'react';
import {
  UtensilsCrossed,
  Plus,
  Edit2,
  Trash2,
  Sliders,
  FolderTree,
  FolderPlus,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';
import { api, getFullImageUrl } from '../../services/api';

interface BranchMenuAndModifiersTabProps {
  activeTab: string;
  storeDisplayMode?: string;
  categories: any[];
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (id: string) => void;
  onOpenAddCategory: (defaultParentId?: string) => void;
  onOpenEditCategory: (cat: any) => void;
  onDeleteCategory: (cat: any) => void;
  quickUploadingCategoryId?: string | null;
  onQuickUploadCategoryImage?: (cat: any, e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenAddItem: () => void;
  onToggleItemStock: (itemId: string, currentAvail: boolean) => void;
  onOpenEditItem: (item: any) => void;
  onRefreshData: () => Promise<void>;
  modifierGroups: any[];
  onOpenAddModifierGroup: () => void;
  onOpenEditModifierGroup: (group: any) => void;
}

export const BranchMenuAndModifiersTab: React.FC<BranchMenuAndModifiersTabProps> = ({
  activeTab,
  storeDisplayMode,
  categories,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
  onOpenAddCategory,
  onOpenEditCategory,
  onDeleteCategory,
  quickUploadingCategoryId,
  onQuickUploadCategoryImage,
  onOpenAddItem,
  onToggleItemStock,
  onOpenEditItem,
  onRefreshData,
  modifierGroups,
  onOpenAddModifierGroup,
  onOpenEditModifierGroup,
}) => {
  if (activeTab === 'MENU') {
    const mainCategories = categories.filter((c) => !c.parentId);
    const subCategoriesByParent = new Map<string, any[]>();
    for (const c of categories) {
      if (c.parentId) {
        const list = subCategoriesByParent.get(c.parentId) || [];
        list.push(c);
        subCategoriesByParent.set(c.parentId, list);
      }
    }
    const categoryNameMap = new Map<string, string>(categories.map((c) => [c.id, c.name]));

    const visibleItems = categories
      .filter((cat) => {
        if (selectedCategoryFilter === 'ALL') return true;
        return cat.id === selectedCategoryFilter || cat.parentId === selectedCategoryFilter;
      })
      .flatMap((cat) => {
        const parentName = cat.parentId ? categoryNameMap.get(cat.parentId) : null;
        const label = parentName ? `${parentName} ← ${cat.name}` : cat.name;
        return (cat.items || []).map((item: any) => ({ ...item, categoryName: label }));
      });

    return (
      <div className="space-y-4">
        {/* Menu Header Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-2xl">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {storeDisplayMode === 'MARKET'
                  ? 'إدارة أقسام ومنتجات السوبر ماركت'
                  : 'إدارة منيو المطعم'}
              </h3>
              <p className="text-[11px] text-slate-500">
                إضافة وتعديل الأقسام الرئيسية والفرعية والأصناف والأسعار وحالة التوفر
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAddCategory('')}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة قسم رئيسي</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddItem}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة صنف جديد</span>
            </button>
          </div>
        </div>

        {/* Organized Main & Subcategories Hierarchy Manager */}
        {categories.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-black text-slate-900">
                  هيكل الأقسام الرئيسية والفرعية ({mainCategories.length} رئيسي)
                </span>
              </div>
              {storeDisplayMode === 'MARKET' && (
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200">
                  🛒 مفعل ككروت سوبر ماركت
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {mainCategories.map((mainCat: any) => {
                const subCats = subCategoriesByParent.get(mainCat.id) || [];
                const totalSubItems = subCats.reduce(
                  (acc: number, sc: any) => acc + (sc.items?.length || 0),
                  0
                );
                const isSelected = selectedCategoryFilter === mainCat.id;
                return (
                  <div
                    key={mainCat.id}
                    className={`p-3 rounded-2xl border transition-all space-y-2 ${
                      isSelected
                        ? 'border-purple-400 bg-purple-50/40'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCategoryFilter(isSelected ? 'ALL' : mainCat.id)
                        }
                        className="flex items-center gap-2.5 min-w-0 text-right cursor-pointer"
                      >
                        {mainCat.imageUrl ? (
                          <img
                            src={getFullImageUrl(mainCat.imageUrl)}
                            alt={mainCat.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-900 truncate">
                            {mainCat.name}
                          </div>
                          <div className="text-[10px] text-slate-500 font-bold">
                            {(mainCat.items?.length || 0) + totalSubItems} صنف •{' '}
                            {subCats.length} قسم فرعي
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {storeDisplayMode === 'MARKET' && onQuickUploadCategoryImage && (
                          <label
                            className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-black flex items-center gap-1 cursor-pointer"
                            title="رفع أو تغيير صورة كارت القسم"
                          >
                            <Upload className="w-3 h-3" />
                            <span>
                              {quickUploadingCategoryId === mainCat.id
                                ? 'جاري الرفع...'
                                : mainCat.imageUrl
                                  ? 'تغيير صورة'
                                  : 'رفع صورة'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={quickUploadingCategoryId === mainCat.id}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                onQuickUploadCategoryImage(mainCat, e)
                              }
                              className="hidden"
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAddCategory(mainCat.id)}
                          className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-black flex items-center gap-1 cursor-pointer"
                          title={`إضافة قسم فرعي تحت "${mainCat.name}"`}
                        >
                          <FolderPlus className="w-3 h-3" />
                          <span>فرعي</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEditCategory(mainCat)}
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg cursor-pointer"
                          title="تعديل القسم وصورته"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(mainCat)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="حذف القسم"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {subCats.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                        {subCats.map((sub: any) => {
                          const isSubSelected = selectedCategoryFilter === sub.id;
                          return (
                            <div
                              key={sub.id}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border text-[11px] font-bold ${
                                isSubSelected
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedCategoryFilter(isSubSelected ? 'ALL' : sub.id)
                                }
                                className="cursor-pointer flex items-center gap-1"
                              >
                                <span>{sub.name}</span>
                                <span className="opacity-70 font-mono text-[10px]">
                                  ({sub.items?.length || 0})
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenEditCategory(sub)}
                                className={`p-0.5 rounded cursor-pointer ${
                                  isSubSelected ? 'hover:bg-white/20' : 'hover:text-purple-600'
                                }`}
                                title="تعديل القسم الفرعي"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCategory(sub)}
                                className={`p-0.5 rounded cursor-pointer ${
                                  isSubSelected ? 'hover:bg-white/20' : 'hover:text-rose-600'
                                }`}
                                title="حذف القسم الفرعي"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Categories Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap cursor-pointer ${
              selectedCategoryFilter === 'ALL'
                ? 'bg-purple-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            جميع الأصناف
          </button>
          {categories.map((cat) => {
            const pName = cat.parentId ? categoryNameMap.get(cat.parentId) : null;
            return (
              <div key={cat.id} className="relative group shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    selectedCategoryFilter === cat.id
                      ? 'bg-purple-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{pName ? `${pName} ← ${cat.name}` : cat.name}</span>
                  <span className="text-[10px] opacity-70">({cat.items?.length || 0})</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {visibleItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-slate-200 p-3.5 space-y-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div className="flex items-start gap-3">
                  {item.imageUrl ? (
                    <img
                      src={getFullImageUrl(item.imageUrl)}
                      alt={item.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <UtensilsCrossed className="w-7 h-7" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-black text-slate-900 truncate">{item.name}</h4>
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md truncate">
                        {item.categoryName}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">{item.description}</p>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-black font-mono text-purple-700">
                        {item.basePrice} <span className="text-xs font-normal">ج.م</span>
                      </span>
                      {item.isDeal && item.originalPrice && (
                        <span className="text-xs text-slate-400 line-through font-mono">
                          {item.originalPrice} ج.م
                        </span>
                      )}
                      {storeDisplayMode === 'MARKET' &&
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

                {/* Stock Toggle & Edit Controls */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleItemStock(item.id, item.isAvailable !== false)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      item.isAvailable !== false
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.isAvailable !== false ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    <span>
                      {item.isAvailable !== false ? 'متوفر بالمطعم' : 'غير متوفر (نفد)'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenEditItem(item)}
                      className="p-1.5 text-slate-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                      title="تعديل الصنف"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (confirm(`هل أنت متأكد من حذف وجبة "${item.name}"؟`)) {
                          await api.deleteBranchItem(item.id);
                          await onRefreshData();
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="حذف الصنف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'MODIFIERS') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-2xl">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">أقسام إضافات وخيارات الوجبات</h3>
              <p className="text-[11px] text-slate-500">
                مثل إضافات الصوصات، الجبن، الخبز، أو الأحجام الإضافية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAddModifierGroup}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة قسم إضافات</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {modifierGroups.map((group) => (
            <div
              key={group.id}
              className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900">{group.title}</h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      group.isRequired
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {group.isRequired ? 'إلزامي للعميل' : 'اختياري'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenEditModifierGroup(group)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm(`حذف قسم الإضافات "${group.title}"؟`)) {
                        await api.deleteBranchModifierGroup(group.id);
                        await onRefreshData();
                      }
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs">
                {(group.options || []).map((opt: any) => (
                  <div key={opt.id} className="flex items-center justify-between text-slate-800">
                    <span>{opt.name}</span>
                    <span className="font-mono text-slate-600">+{opt.price} ج.م</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
};
