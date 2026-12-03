import React from 'react';
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';

interface CheckoutCartItemsSectionProps {
  cart: any[];
  subtotal: number;
  editingItemNoteIdx: number | null;
  setEditingItemNoteIdx: (idx: number | null) => void;
  handleUpdateQuantity: (index: number, newQty: number) => void;
  handleRemoveItem: (index: number) => void;
  handleUpdateItemNote: (index: number, noteText: string) => void;
  onAddMoreItems: () => void;
}

/**
 * قسم سلة المشتريات الكامل داخل شاشة إتمام الطلب:
 * يسمح بزيادة/إنقاص الكميات، حذف أي صنف، وتعديل ملاحظة كل صنف، أو الرجوع للمنيو لإضافة أصناف أخرى.
 */
export const CheckoutCartItemsSection: React.FC<CheckoutCartItemsSectionProps> = ({
  cart,
  subtotal,
  editingItemNoteIdx,
  setEditingItemNoteIdx,
  handleUpdateQuantity,
  handleRemoveItem,
  handleUpdateItemNote,
  onAddMoreItems,
}) => {
  return (
    <div className="space-y-3">
      <div className="space-y-2.5">
        {(cart || []).map((item: any, idx: number) => {
          const itemNote = typeof item.notes === 'string' ? item.notes : '';
          const isEditingNote = editingItemNoteIdx === idx;
          const modsList: any[] = Array.isArray(item.selectedModifiers) ? item.selectedModifiers : [];

          return (
            <div
              key={`${item.menuItemId || item.id || idx}-${idx}`}
              className="p-3 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-slate-900">
                      {item.itemName || item.name}
                    </span>
                    {item.sizeName && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                        {item.sizeName}
                      </span>
                    )}
                  </div>

                  {modsList.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {modsList.map((m: any, mIdx: number) => (
                        <span
                          key={mIdx}
                          className="text-[10px] bg-white text-slate-600 border border-slate-200/80 px-1.5 py-0.5 rounded-md font-bold"
                        >
                          + {m.optionName || m.name} {m.price > 0 ? `(${m.price} ج.م)` : ''}
                        </span>
                      ))}
                    </div>
                  )}

                  {itemNote.trim() && !isEditingNote && (
                    <div className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-xl inline-block">
                      📝 {itemNote}
                    </div>
                  )}
                </div>

                <div className="text-left shrink-0 space-y-1">
                  <div className="text-xs sm:text-sm font-black text-indigo-700 font-mono">
                    {item.totalPrice} ج.م
                  </div>
                </div>
              </div>

              {/* شريط التحكم في الكمية والملاحظة والحذف */}
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-0.5">
                  <button
                    type="button"
                    onClick={() => handleUpdateQuantity(idx, (Number(item.quantity) || 1) + 1)}
                    className="w-7 h-7 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center transition-colors cursor-pointer"
                    title="زيادة الكمية"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-[24px] text-center text-xs font-black font-mono text-slate-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUpdateQuantity(idx, (Number(item.quantity) || 1) - 1)}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                    title="إنقاص الكمية"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingItemNoteIdx(isEditingNote ? null : idx)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition-colors cursor-pointer ${
                      isEditingNote || itemNote.trim()
                        ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{itemNote.trim() ? 'تعديل الملاحظة' : 'إضافة ملاحظة'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                    title="حذف الصنف من السلة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isEditingNote && (
                <div className="flex items-center gap-1.5 pt-1 animate-fadeIn">
                  <input
                    type="text"
                    placeholder="اكتب ملاحظة لهذا الصنف (مثال: بدون بصل، صوص زيادة...)"
                    value={itemNote}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      handleUpdateItemNote(idx, e.target.value)
                    }
                    className="flex-1 px-2.5 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setEditingItemNoteIdx(null)}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-[11px] font-black cursor-pointer"
                  >
                    حفظ
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* المجموع الفرعي وزر العودة لإضافة أصناف أخرى */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="text-xs font-bold text-slate-600">
          إجمالي الأصناف:{' '}
          <strong className="font-mono text-indigo-700 font-black">{subtotal} ج.م</strong>
        </div>
        <button
          type="button"
          onClick={onAddMoreItems}
          className="text-[11px] font-black text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200/80 flex items-center gap-1 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>إضافة أصناف من المنيو</span>
        </button>
      </div>
    </div>
  );
};
