import React from 'react';
import {
  UtensilsCrossed,
  Plus,
  Edit2,
  Trash2,
  Sliders,
} from 'lucide-react';
import { api, getFullImageUrl } from '../../services/api';

interface BranchMenuAndModifiersTabProps {
  activeTab: string;
  categories: any[];
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (id: string) => void;
  onOpenAddCategory: () => void;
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
  categories,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
  onOpenAddCategory,
  onOpenAddItem,
  onToggleItemStock,
  onOpenEditItem,
  onRefreshData,
  modifierGroups,
  onOpenAddModifierGroup,
  onOpenEditModifierGroup,
}) => {
  if (activeTab === 'MENU') {
    return (
      <div className="space-y-4">
        {/* Menu Header Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-3xl border border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-2xl">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">إدارة منيو المطعم</h3>
              <p className="text-[11px] text-slate-500">
                إضافة وتعديل الأصناف، الأسعار، وحالة التوفر بالمطعم
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddCategory}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة قسم</span>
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
          {categories.map((cat) => (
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
                <span>{cat.name}</span>
                <span className="text-[10px] opacity-70">({cat.items?.length || 0})</span>
              </button>
            </div>
          ))}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {categories
            .filter((cat) => selectedCategoryFilter === 'ALL' || cat.id === selectedCategoryFilter)
            .flatMap((cat) =>
              (cat.items || []).map((item: any) => ({ ...item, categoryName: cat.name }))
            )
            .map((item) => (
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
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black font-mono text-purple-700">
                        {item.basePrice} <span className="text-xs font-normal">ج.م</span>
                      </span>
                      {item.isDeal && item.originalPrice && (
                        <span className="text-xs text-slate-400 line-through font-mono">
                          {item.originalPrice} ج.م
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
