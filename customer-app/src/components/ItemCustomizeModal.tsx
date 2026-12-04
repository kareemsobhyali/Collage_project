import React, { useState, useMemo } from 'react';
import { X, Plus, Minus, Check, MessageSquare, Sparkles, ArrowRight } from 'lucide-react';
import { getFullImageUrl } from '../services/api';
import { getItemFallbackImage } from '../utils/foodImages';

interface ItemCustomizeModalProps {
  item: any;
  onAddToCart: (cartItem: any) => void;
  onClose: () => void;
}

interface ComboOffer {
  id: string;
  title: string;
  description?: string;
  price: number;
  badge?: string;
}

export const ItemCustomizeModal: React.FC<ItemCustomizeModalProps> = ({
  item,
  onAddToCart,
  onClose,
}) => {
  // الحجم الافتراضي
  const [selectedSize, setSelectedSize] = useState<any | null>(
    item.sizes && item.sizes.length > 0 ? item.sizes[0] : null
  );

  // الإضافات المختارة: Record<groupId, option[]>
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, any[]>>({});
  // كميات عروض الكومبو / Upsells المحددة بشكل مستقل عن كمية الصنف الأساسي
  const [comboQuantities, setComboQuantities] = useState<Record<string, number>>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  // الحد الأقصى المسموح به للكمية بناءً على المخزون المتاح ومخزون عرض الفلاش وحد الحساب الواحد
  const maxAllowedQuantity = useMemo(() => {
    let limit = 99;
    if (typeof item.stockQuantity === 'number') {
      limit = Math.min(limit, Math.max(0, item.stockQuantity));
    }
    if (item.flashDeal) {
      if (!item.flashDeal.isUnlimited && typeof item.flashDeal.remainingQuantity === 'number') {
        limit = Math.min(limit, Math.max(1, item.flashDeal.remainingQuantity));
      }
      if (typeof item.flashDeal.maxPerUser === 'number' && item.flashDeal.maxPerUser > 0) {
        limit = Math.min(limit, item.flashDeal.maxPerUser);
      }
    }
    return Math.max(1, limit);
  }, [item.flashDeal, item.stockQuantity]);

  // استخراج عروض الكومبو الخاصة بهذا الصنف إن وجدت
  const comboOffers: ComboOffer[] = useMemo(() => {
    if (!item.comboItems) return [];
    try {
      const parsed = typeof item.comboItems === 'string' ? JSON.parse(item.comboItems) : item.comboItems;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((c: any) => c && c.title)
        .map((c: any, idx: number) => ({
          id: c.id || `combo-${idx}`,
          title: String(c.title),
          description: c.description ? String(c.description) : undefined,
          price: Number(c.price) || 0,
          badge: c.badge ? String(c.badge) : undefined,
        }));
    } catch {
      return [];
    }
  }, [item.comboItems]);

  // حساب سعر الوحدة والكمية
  const basePrice = selectedSize ? selectedSize.price : item.basePrice;
  let modifiersExtra = 0;
  Object.values(selectedModifiers).forEach((opts) => {
    opts.forEach((opt) => {
      modifiersExtra += opt.price || 0;
    });
  });

  // إجمالي تكلفة عروض الـ Upsells تحسب بناءً على الكمية التي اختارها العميل لكل عرض دون إجباره على مضاعفتها مع الصنف الأساسي
  const totalCombosPrice = comboOffers.reduce((sum, c) => {
    const qty = comboQuantities[c.id] || 0;
    return sum + (c.price || 0) * qty;
  }, 0);

  const unitPrice = basePrice + modifiersExtra;
  const totalPrice = (unitPrice * quantity) + totalCombosPrice;

  // تبديل اختيار إضافة
  const handleToggleOption = (group: any, option: any) => {
    const current = selectedModifiers[group.id] || [];
    const exists = current.some((o) => o.id === option.id);

    if (exists) {
      setSelectedModifiers({
        ...selectedModifiers,
        [group.id]: current.filter((o) => o.id !== option.id),
      });
    } else {
      if (group.maxSelection === 1) {
        setSelectedModifiers({
          ...selectedModifiers,
          [group.id]: [option],
        });
      } else if (current.length < group.maxSelection) {
        setSelectedModifiers({
          ...selectedModifiers,
          [group.id]: [...current, option],
        });
      }
    }
  };

  const handleUpdateComboQty = (comboId: string, delta: number) => {
    setComboQuantities((prev) => {
      const current = prev[comboId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[comboId];
        return copy;
      }
      return { ...prev, [comboId]: next };
    });
  };

  const linkedGroups = item.modifierGroupLinks?.map((l: any) => l.group).filter(Boolean) || [];

  const isItemAvailable = item.isAvailable !== false && (!item.unavailableUntil || new Date() >= new Date(item.unavailableUntil));

  const handleAdd = () => {
    if (!isItemAvailable) {
      alert('عذراً، هذا الصنف غير متوفر حالياً بالمطعم.');
      return;
    }

    // التحقق من المجموعات الإجبارية
    for (const group of linkedGroups) {
      if (group.isRequired) {
        const chosen = selectedModifiers[group.id] || [];
        const minReq = Math.max(1, group.minSelection || 1);
        if (chosen.length < minReq) {
          alert(`يرجى اختيار (${group.title}) أولاً قبل إضافة الصنف للسلة.`);
          return;
        }
      }
    }

    // جمع كل الإضافات المختارة في مصفوفة واحدة
    const flatModifiers: any[] = [];
    Object.entries(selectedModifiers).forEach(([groupId, opts]) => {
      const link = item.modifierGroupLinks?.find((l: any) => l.groupId === groupId);
      const title = link?.group?.title || 'إضافة';
      opts.forEach((opt) => {
        flatModifiers.push({
          groupId,
          groupTitle: title,
          optionId: opt.id,
          optionName: opt.name,
          price: opt.price,
        });
      });
    });

    // إضافة عروض الكومبو المختارة مع كميتها المستقلة المحددة
    comboOffers.forEach((c) => {
      const qty = comboQuantities[c.id] || 0;
      if (qty > 0) {
        flatModifiers.push({
          groupId: 'combo',
          groupTitle: 'عروض إضافية (Upsell)',
          optionId: c.id,
          optionName: `${c.title} (×${qty})`,
          price: c.price * qty,
          quantity: qty,
        });
      }
    });

    onAddToCart({
      menuItemId: item.id,
      itemName: item.name,
      imageUrl: item.imageUrl,
      sizeName: selectedSize ? selectedSize.name : null,
      sizePrice: selectedSize ? selectedSize.price : null,
      selectedModifiers: flatModifiers,
      notes: notes.trim() || undefined,
      unitPrice,
      quantity,
      totalPrice,
      isDeal: Boolean(item.isDeal || item.flashDeal || item.category?.isDealsCategory || /عروض|عرض/i.test(item.category?.name || '')),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white w-full h-full overflow-hidden animate-fadeIn" dir="rtl">
      {/* Scrollable Container (Image + Details + Modifiers + Notes) */}
      <div className="flex-1 overflow-y-auto modal-scroll w-full">
        {/* Top Header - Image fills full container with zero side gaps */}
        <div className="relative w-full h-72 sm:h-96 overflow-hidden bg-slate-100 select-none">
          {(() => {
            const fallbackImg = getItemFallbackImage(item.name);
            const displayImg = item.imageUrl ? getFullImageUrl(item.imageUrl) : fallbackImg;
            return (
              <img
                src={displayImg}
                alt={item.name}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== fallbackImg) {
                    target.src = fallbackImg;
                  }
                }}
                className="w-full h-full object-cover object-center"
              />
            );
          })()}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 px-3.5 py-2 rounded-full bg-black/60 text-white hover:bg-black/80 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-md flex items-center gap-1.5"
            title="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
            <span className="text-xs font-black">رجوع</span>
          </button>
          <button
            onClick={onClose}
            className="absolute top-4 left-4 z-20 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/80 backdrop-blur-md transition-all active:scale-95 cursor-pointer shadow-md"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>

          {!isItemAvailable && (
            <div className="absolute top-4 right-24 z-20 bg-rose-600/95 backdrop-blur-md text-white px-3 py-1 rounded-xl text-xs font-black shadow-md border border-white/20">
              غير متوفر حالياً
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-5 max-w-2xl mx-auto w-full">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900">{item.name}</h3>
            {item.description && (
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {item.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <div className={`text-base font-black ${item.flashDeal || (item.originalBasePrice && item.originalBasePrice > item.basePrice) ? 'text-rose-600' : 'text-indigo-700'}`}>
                {item.sizes && item.sizes.length > 0 ? 'يبدأ من ' : 'السعر: '}{item.basePrice} ج.م
              </div>
              {item.originalBasePrice && item.originalBasePrice > item.basePrice && (
                <span className="text-xs text-slate-400 line-through font-bold">
                  {item.originalBasePrice} ج.م
                </span>
              )}
              {item.flashDeal && (
                <span className="text-[10px] font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span>🔥</span>
                  <span>{item.flashDeal.badgeText || 'عرض فلاش مؤقت'}</span>
                </span>
              )}
              {item.originalBasePrice && item.originalBasePrice > item.basePrice && (
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                  وفر {Math.round(item.originalBasePrice - item.basePrice)} ج.م
                </span>
              )}
            </div>
          </div>

          {/* Sizes Selection */}
          {item.sizes && item.sizes.length > 0 && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800">اختر الحجم</span>
                <span className="text-[11px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-bold">إجباري</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {item.sizes.map((size: any) => {
                  const isSelected = selectedSize?.id === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`p-3 rounded-2xl border text-right transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-200 text-indigo-900 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-black">{size.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className={size.originalPrice && size.originalPrice > size.price ? 'text-rose-600 font-bold' : ''}>
                            {size.price} ج.م
                          </span>
                          {size.originalPrice && size.originalPrice > size.price && (
                            <span className="text-[10px] text-slate-400 line-through">
                              {size.originalPrice} ج.م
                            </span>
                          )}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Linked Modifier Groups */}
          {linkedGroups.map((group: any) => {
            const currentSelected = selectedModifiers[group.id] || [];
            const availableOptions = (group.options || []).filter((o: any) => o.isAvailable !== false);

            if (availableOptions.length === 0) return null;

            return (
              <div key={group.id} className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-slate-800">{group.title}</span>
                    <span className="text-[11px] text-slate-400 block">
                      (الحد الأقصى: {group.maxSelection})
                    </span>
                  </div>
                  {group.isRequired ? (
                    <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-bold">إجباري</span>
                  ) : (
                    <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">اختياري</span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {availableOptions.map((opt: any) => {
                    const isChecked = currentSelected.some((o) => o.id === opt.id);

                    return (
                      <div
                        key={opt.id}
                        onClick={() => handleToggleOption(group, opt)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isChecked
                            ? 'bg-indigo-50/70 border-indigo-400 text-indigo-900 font-bold'
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                              isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3" />}
                          </div>
                          <span className="truncate">{opt.name}</span>
                        </div>
                        <span className="font-black text-indigo-700 shrink-0 whitespace-nowrap">
                          {opt.price > 0 ? `+${opt.price} ج.م` : 'مجاناً'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Dynamic Restaurant-Controlled Combo / Upsell Offers */}
          {comboOffers.length > 0 && (
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-800">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>عروض وتكملات خاصة مع هذه الوجبة (Upsell)</span>
                </div>
                <span className="text-[10px] text-slate-500 font-bold">اختر الكمية التي تريدها بحرية</span>
              </div>

              {comboOffers.map((combo) => {
                const qty = comboQuantities[combo.id] || 0;
                const isSelected = qty > 0;
                return (
                  <div
                    key={combo.id}
                    className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-amber-50/90 border-amber-500 shadow-sm'
                        : 'bg-gradient-to-r from-amber-50/40 to-orange-50/40 border-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div
                        onClick={() => handleUpdateComboQty(combo.id, isSelected ? -qty : 1)}
                        className={`w-5 h-5 mt-0.5 rounded-lg flex items-center justify-center border shrink-0 transition-all cursor-pointer ${
                          isSelected ? 'bg-amber-500 border-amber-500 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-black text-slate-900 leading-snug">
                            {combo.title}
                          </span>
                          {combo.badge && (
                            <span className="text-[10px] bg-amber-500 text-white px-2 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
                              {combo.badge}
                            </span>
                          )}
                        </div>
                        {combo.description && (
                          <span className="text-[11px] text-slate-600 block mt-1 leading-relaxed">
                            {combo.description}
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-amber-800 mt-1 inline-block">
                          {combo.price > 0 ? `+${combo.price} ج.م للقطعة` : 'مجاناً'}
                        </span>
                      </div>
                    </div>

                    {/* Quantity Selector for this Upsell */}
                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-100">
                      {isSelected ? (
                        <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-xl border border-amber-300 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => handleUpdateComboQty(combo.id, -1)}
                            className="w-6 h-6 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 flex items-center justify-center font-black transition-colors"
                            title="تقليل كمية العرض"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono font-black text-xs text-slate-900 min-w-[1.25rem] text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateComboQty(combo.id, 1)}
                            className="w-6 h-6 rounded-lg bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center font-black transition-colors"
                            title="زيادة كمية العرض"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-mono font-black text-xs text-amber-900 pr-1">
                            ({qty * combo.price} ج.م)
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpdateComboQty(combo.id, 1)}
                          className="px-3 py-1.5 bg-white hover:bg-amber-500 hover:text-white text-amber-800 border border-amber-300 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة للعرض</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Item Notes */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <span>ملاحظات خاصة بهذا الصنف (اختياري)</span>
            </div>
            <input
              type="text"
              placeholder="مثال: بدون بصل، صوص زيادة، العيش محمص، سبايسي خفيف..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-600 focus:bg-white focus:outline-none placeholder:text-slate-400 transition-all"
              maxLength={120}
            />
          </div>
        </div>
      </div>

      {/* Footer: Quantity & Add Button */}
      <div className="p-3 sm:p-4 border-t border-slate-200 bg-white/95 backdrop-blur-md sticky bottom-0 z-20 shadow-lg w-full shrink-0">
        <div className="max-w-2xl mx-auto flex items-center gap-3 pb-safe">
          {/* Quantity Selector */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3 bg-white px-3 py-2 rounded-2xl border border-slate-200 shadow-sm">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-black text-sm text-slate-800 w-4 text-center">{quantity}</span>
              <button
                disabled={quantity >= maxAllowedQuantity}
                onClick={() => {
                  if (quantity < maxAllowedQuantity) {
                    setQuantity(quantity + 1);
                  }
                }}
                className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                title={quantity >= maxAllowedQuantity ? `الحد الأقصى المتاح: ${maxAllowedQuantity}` : 'زيادة'}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {maxAllowedQuantity < 99 && (
              <span className="text-[10px] font-bold text-rose-600 text-center">
                أقصى حد: {maxAllowedQuantity}
              </span>
            )}
          </div>

          {/* Add to Cart button */}
          <button
            onClick={handleAdd}
            disabled={!isItemAvailable}
            className={`flex-1 py-3 px-4 rounded-2xl text-xs font-black transition-all flex items-center justify-between cursor-pointer ${
              !isItemAvailable
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 active:scale-95'
            }`}
          >
            <span>{isItemAvailable ? 'إضافة إلى السلة' : 'الصنف غير متوفر حالياً'}</span>
            {isItemAvailable && <span>{totalPrice} ج.م</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
