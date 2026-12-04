import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, Minus, Trash2, RefreshCw, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { api } from '../../services/api';
import { toast } from '../../utils/toast';
import { useLockBodyScroll } from '../../utils/scrollLock';

interface OrderModifyItemsModalProps {
  order: any | null;
  categories?: any[];
  onClose: () => void;
  onSuccess: (updatedOrder: any) => void;
}

type ItemDraftState = {
  mode: 'KEEP' | 'REMOVE' | 'REPLACE';
  quantity: number;
  markUnavailable: boolean;
  replacementMenuItemId: string;
  replacementSizeName: string;
};

export const OrderModifyItemsModal: React.FC<OrderModifyItemsModalProps> = ({
  order,
  categories: passedCategories,
  onClose,
  onSuccess,
}) => {
  useLockBodyScroll(Boolean(order));
  const [categories, setCategories] = useState<any[]>(passedCategories || []);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, ItemDraftState>>({});
  const [reason, setReason] = useState('نفاد أحد أصناف الطلب من المتجر');
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!order) return;
    const init: Record<string, ItemDraftState> = {};
    for (const it of order.items || []) {
      init[it.id] = {
        mode: 'KEEP',
        quantity: Number(it.quantity) || 1,
        markUnavailable: false,
        replacementMenuItemId: '',
        replacementSizeName: '',
      };
    }
    setDrafts(init);
    setReason('نفاد أحد أصناف الطلب من المتجر');
    setSearchTerm('');

    if (passedCategories && passedCategories.length > 0) {
      setCategories(passedCategories);
    } else {
      setLoadingMenu(true);
      api
        .getMenu()
        .then((res) => {
          setCategories(res?.categories || []);
        })
        .catch(() => {})
        .finally(() => setLoadingMenu(false));
    }
  }, [order, passedCategories]);

  const availableMenuItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list: any[] = [];
    for (const cat of categories) {
      if (cat?.isAvailable === false) continue;
      for (const it of cat?.items || []) {
        if (!it || it.isAvailable === false) continue;
        if (q && !String(it.name || '').toLowerCase().includes(q)) continue;
        list.push({ ...it, categoryName: cat.name });
      }
    }
    return list;
  }, [categories, searchTerm]);

  const menuItemMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const cat of categories) {
      for (const it of cat?.items || []) {
        if (it?.id) map.set(it.id, it);
      }
    }
    return map;
  }, [categories]);

  const previewSummary = useMemo(() => {
    if (!order) return { remainingCount: 0, newSubtotal: 0, estimatedTotal: 0, diff: 0 };
    let remainingCount = 0;
    let newSubtotal = 0;

    for (const it of order.items || []) {
      const d = drafts[it.id];
      if (!d || d.mode === 'REMOVE') continue;
      remainingCount++;
      if (d.mode === 'REPLACE' && d.replacementMenuItemId) {
        const rep = menuItemMap.get(d.replacementMenuItemId);
        let unit = Number(rep?.basePrice || 0);
        if (rep?.sizes?.length > 0) {
          const sz = rep.sizes.find((s: any) => s.name === d.replacementSizeName) || rep.sizes[0];
          unit = Number(sz?.price || unit);
        }
        newSubtotal += unit * d.quantity;
      } else {
        newSubtotal += Number(it.unitPrice || 0) * d.quantity;
      }
    }

    const delivery = Number(order.deliveryFee || 0);
    const prevDiscount = Math.min(newSubtotal, Number(order.discount || 0));
    const preWallet = Math.max(0, newSubtotal + delivery - prevDiscount);
    const usedWallet = Math.min(preWallet, Number(order.walletDiscount || 0));
    const estimatedTotal = Math.max(0, Number((preWallet - usedWallet).toFixed(2)));
    const diff = Number((estimatedTotal - Number(order.total || 0)).toFixed(2));
    return {
      remainingCount,
      newSubtotal: Number(newSubtotal.toFixed(2)),
      estimatedTotal,
      diff,
    };
  }, [order, drafts, menuItemMap]);

  if (!order) return null;

  const updateDraft = (itemId: string, patch: Partial<ItemDraftState>) => {
    setDrafts((prev) => ({
      ...prev,
      [itemId]: { ...(prev[itemId] || { mode: 'KEEP', quantity: 1, markUnavailable: false, replacementMenuItemId: '', replacementSizeName: '' }), ...patch },
    }));
  };

  const handleSubmit = async () => {
    const actions: any[] = [];
    for (const it of order.items || []) {
      const d = drafts[it.id];
      if (!d) continue;
      if (d.mode === 'REMOVE') {
        actions.push({
          type: 'REMOVE',
          orderItemId: it.id,
          markUnavailable: d.markUnavailable,
        });
      } else if (d.mode === 'REPLACE') {
        if (!d.replacementMenuItemId) {
          toast.warning(`يرجى اختيار الصنف البديل لـ "${it.itemName}"`);
          return;
        }
        actions.push({
          type: 'REPLACE',
          orderItemId: it.id,
          replacementMenuItemId: d.replacementMenuItemId,
          replacementSizeName: d.replacementSizeName || null,
          quantity: d.quantity,
          markOriginalUnavailable: d.markUnavailable,
        });
      } else if (d.quantity !== Number(it.quantity)) {
        actions.push({
          type: 'UPDATE_QTY',
          orderItemId: it.id,
          quantity: d.quantity,
        });
      }
    }

    if (actions.length === 0) {
      toast.info('لم تقم بإجراء أي تعديل على أصناف الطلب');
      return;
    }

    if (previewSummary.remainingCount === 0) {
      toast.error('لا يمكن حذف جميع أصناف الطلب؛ يمكنك إلغاء الطلب بدلاً من ذلك');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.modifyOrderItems(order.id, {
        actions,
        reason: reason.trim() || undefined,
      });
      if (res?.walletRefundAmount > 0) {
        toast.success(`تم تعديل الطلب واسترداد ${res.walletRefundAmount} ج.م لمحفظة العميل تلقائياً ✅`);
      } else {
        toast.success('تم تعديل أصناف الطلب وتحديث الفاتورة بنجاح ✅');
      }
      onSuccess(res.order);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'فشل تعديل أصناف الطلب');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden" dir="rtl">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-black text-slate-900">
              تعديل أصناف الطلب #{order.orderNumber} (نفاد صنف / استبدال)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              يمكنك حذف الصنف النافد أو استبداله بصنف آخر أو تعديل الكمية مع إعادة حساب الفاتورة تلقائياً
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث عن صنف بديل في المنيو (اختياري)..."
              className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-3">
            {(order.items || []).map((it: any) => {
              const d = drafts[it.id] || {
                mode: 'KEEP',
                quantity: Number(it.quantity) || 1,
                markUnavailable: false,
                replacementMenuItemId: '',
                replacementSizeName: '',
              };
              const selectedRep = d.replacementMenuItemId ? menuItemMap.get(d.replacementMenuItemId) : null;
              return (
                <div
                  key={it.id}
                  className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                    d.mode === 'REMOVE'
                      ? 'bg-rose-50/60 border-rose-200'
                      : d.mode === 'REPLACE'
                        ? 'bg-indigo-50/60 border-indigo-200'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                        <span>{it.itemName}</span>
                        {it.sizeName && (
                          <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-bold">
                            {it.sizeName}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        السعر الحالي: {it.unitPrice} ج.م × {it.quantity}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {d.mode !== 'REMOVE' && (
                        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => updateDraft(it.id, { quantity: Math.max(1, d.quantity - 1) })}
                            className="w-6 h-6 rounded-lg bg-white text-slate-700 flex items-center justify-center shadow-2xs hover:bg-slate-50"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-mono font-black text-slate-900">{d.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateDraft(it.id, { quantity: Math.min(100, d.quantity + 1) })}
                            className="w-6 h-6 rounded-lg bg-white text-slate-700 flex items-center justify-center shadow-2xs hover:bg-slate-50"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => updateDraft(it.id, { mode: d.mode === 'REPLACE' ? 'KEEP' : 'REPLACE' })}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 border transition-colors ${
                          d.mode === 'REPLACE'
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>استبدال بصنف</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateDraft(it.id, { mode: d.mode === 'REMOVE' ? 'KEEP' : 'REMOVE' })}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 border transition-colors ${
                          d.mode === 'REMOVE'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{d.mode === 'REMOVE' ? 'تراجع عن الحذف' : 'حذف (نفد)'}</span>
                      </button>
                    </div>
                  </div>

                  {d.mode === 'REPLACE' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-indigo-200/70">
                      <select
                        value={d.replacementMenuItemId}
                        onChange={(e) => {
                          const rep = menuItemMap.get(e.target.value);
                          updateDraft(it.id, {
                            replacementMenuItemId: e.target.value,
                            replacementSizeName: rep?.sizes?.[0]?.name || '',
                          });
                        }}
                        className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl text-xs font-bold text-slate-900"
                      >
                        <option value="">{loadingMenu ? 'جاري تحميل المنيو...' : 'اختر الصنف البديل...'}</option>
                        {availableMenuItems.map((mi) => (
                          <option key={mi.id} value={mi.id}>
                            {mi.name} ({mi.basePrice} ج.م) — {mi.categoryName}
                          </option>
                        ))}
                      </select>

                      {selectedRep?.sizes && selectedRep.sizes.length > 0 && (
                        <select
                          value={d.replacementSizeName}
                          onChange={(e) => updateDraft(it.id, { replacementSizeName: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-xl text-xs font-bold text-slate-900"
                        >
                          {selectedRep.sizes.map((sz: any) => (
                            <option key={sz.id || sz.name} value={sz.name}>
                              {sz.name} ({sz.price} ج.م)
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {(d.mode === 'REMOVE' || d.mode === 'REPLACE') && it.menuItemId && (
                    <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={d.markUnavailable}
                        onChange={(e) => updateDraft(it.id, { markUnavailable: e.target.checked })}
                        className="rounded text-rose-600 focus:ring-0"
                      />
                      <span>إيقاف الصنف الأصلي ({it.itemName}) كغير متوفر في المنيو تلقائياً</span>
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">سبب التعديل (يظهر في ملاحظات الفاتورة)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: نفاد الصنف الأصلي وتم الاتفاق مع العميل على البديل"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs space-y-0.5">
              <div className="text-slate-300">الإجمالي السابق: <span className="font-mono font-bold line-through">{order.total} ج.م</span></div>
              <div className="font-black text-sm flex items-center gap-2">
                <span>الإجمالي الجديد التقريبي:</span>
                <span className="font-mono text-emerald-400">{previewSummary.estimatedTotal} ج.م</span>
                {previewSummary.diff !== 0 && (
                  <span className={`text-[11px] px-2 py-0.5 rounded-md font-mono ${previewSummary.diff > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                    {previewSummary.diff > 0 ? `+${previewSummary.diff}` : previewSummary.diff} ج.م
                  </span>
                )}
              </div>
            </div>
            {previewSummary.remainingCount === 0 && (
              <div className="flex items-center gap-1 text-xs font-bold text-rose-300">
                <AlertTriangle className="w-4 h-4" />
                <span>يجب إبقاء صنف واحد على الأقل</span>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={submitting || previewSummary.remainingCount === 0}
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{submitting ? 'جاري الحفظ...' : 'اعتماد التعديل وتحديث الفاتورة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
