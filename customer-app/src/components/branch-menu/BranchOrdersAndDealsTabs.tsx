import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MapPin, 
  MapPinOff,
  Phone, 
  Plus, 
  ShoppingBag, 
  Store,
  Clock,
  PowerOff,
  ChevronRight,
  ChevronLeft,
  UtensilsCrossed,
  Heart,
  Star,
  X,
  CheckCircle2,
  Copy,
  Check,
  Flame,
  Zap,
  Truck,
  ChefHat,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Download,
  User,
  LogOut,
  ShieldCheck,
  Tag,
  Ticket,
  ImageIcon,
  ExternalLink
} from 'lucide-react';
import { api, getFullImageUrl, isBranchOpenByHours, sanitizePromoCodeValue } from '../../services/api';
import { notifyOrderStatusPush } from '../../services/notifications';
import { getDisplayAddress, getStoredClientCoords, isBranchInDeliveryZone } from '../../services/campusLocations';
import { getItemFallbackImage } from '../../utils/foodImages';
import { SmartRecommenderModal } from '../SmartRecommenderModal';


const DAY_NAMES_AR: Record<string, string> = {
  SUN: 'الأحد',
  MON: 'الإثنين',
  TUE: 'الثلاثاء',
  WED: 'الأربعاء',
  THU: 'الخميس',
  FRI: 'الجمعة',
  SAT: 'السبت',
};

function formatWorkingDaysArabic(workingDays?: string | null): string {
  if (!workingDays) return 'يومياً';
  const parts = workingDays
    .split(',')
    .map((d) => d.trim().toUpperCase())
    .filter(Boolean);
  if (parts.length === 0 || parts.length >= 7) {
    return 'طوال أيام الأسبوع';
  }
  return parts.map((p) => DAY_NAMES_AR[p] || p).join('، ');
}


export const BranchOrdersAndDealsTabs: React.FC<any> = ({
  categories,
  user,
  onTrackOrder,
  onQuickReorder,
  onRequireAuth,
  branchTab,
  setBranchTab,
  flashDeals,
  branchBanners,
  branchPromos,
  copiedPromoCode,
  setCopiedPromoCode,
  activeOrders,
  totalOffersCount,
  displayedCategories,
  handleItemSelection,
  handleBannerClick,
}) => {
  return (
    <>
      {branchTab === 'ORDERS' && (
        <div className="space-y-4 animate-fadeIn">
          {!user ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 space-y-3">
              <Clock className="w-12 h-12 text-indigo-400 mx-auto" />
              <h3 className="text-base font-black text-slate-900">سجّل دخولك لمتابعة طلباتك</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                قم بتسجيل الدخول للاطلاع على حالة طلباتك الحالية وتتبع خط سير الكابتن وإعادة الطلب بلمسة واحدة.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs rounded-xl shadow-md cursor-pointer transition-all inline-flex items-center gap-1.5"
              >
                <span>تسجيل الدخول الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          ) : activeOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 space-y-3">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-black text-slate-900">لا توجد طلبات جارية حالياً</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                اختر وجبتك المفضلة من منيو المطعم واطلبها الآن لتتابع مراحل التجهيز والتوصيل مباشرة!
              </p>
              <button
                type="button"
                onClick={() => setBranchTab('RESTAURANT')}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs rounded-xl shadow-md cursor-pointer transition-all inline-flex items-center gap-1.5"
              >
                <span>تصفح المنيو واطلب الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>طلباتك الحالية والمباشرة ({activeOrders.length})</span>
                </h3>
              </div>

              {activeOrders.map((order: any) => {
                const isDelivery = order.orderType === 'DELIVERY';
                const status = order.status;

                let currentStep = 0;
                if (status === 'PREPARING' || status === 'ACCEPTED') currentStep = 1;
                else if (status === 'READY') currentStep = 2;
                else if (status === 'COMPLETED') currentStep = 3;

                const steps = [
                  { label: 'في انتظار القبول', icon: Clock },
                  { label: 'جاري التجهيز', icon: ChefHat },
                  { label: isDelivery ? 'في التوصيل' : 'جاهز للاستلام', icon: isDelivery ? Truck : ShoppingBag },
                  { label: 'مكتمل', icon: CheckCircle2 },
                ];

                const itemsSummary = (order.items || [])
                  .map((it: any) => `${it.quantity}× ${it.itemName || it.name}`)
                  .join(' ، ');

                return (
                  <div
                    key={order.id}
                    onClick={() => onTrackOrder?.(order)}
                    className="bg-white rounded-3xl p-4 sm:p-5 border border-indigo-100 shadow-md hover:shadow-lg transition-all cursor-pointer relative overflow-hidden select-none space-y-3"
                  >
                    {/* خط ملون يحدد الحالة في أعلى البطاقة */}
                    <div
                      className={`absolute top-0 left-0 right-0 h-1.5 ${
                        status === 'COMPLETED'
                          ? 'bg-emerald-500'
                          : status === 'READY'
                          ? 'bg-sky-500'
                          : status === 'PREPARING' || status === 'ACCEPTED'
                          ? 'bg-indigo-600'
                          : 'bg-amber-500'
                      }`}
                    />

                    {/* تفاصيل رأس الطلب */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                          #{order.orderNumber}
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          {isDelivery ? '🛵 توصيل مباشر' : '🛍️ استلام من الفرع'}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                        <span>مباشر</span>
                      </span>
                    </div>

                    {/* شريط المراحل الأربعة (Progress Stepper) */}
                    <div className="py-2">
                      <div className="relative flex items-center justify-between">
                        <div className="absolute top-4 right-7 left-7 h-1 bg-slate-200 z-0 rounded-full" />
                        <div
                          className="absolute top-4 right-7 h-1 bg-gradient-to-l from-indigo-600 to-emerald-500 z-0 rounded-full transition-all duration-700"
                          style={{
                            width: `${(currentStep / 3) * 100}%`,
                            maxWidth: 'calc(100% - 56px)',
                          }}
                        />

                        {steps.map((st, idx) => {
                          const Icon = st.icon;
                          const isDone = idx < currentStep;
                          const isActive = idx === currentStep;

                          return (
                            <div key={idx} className="flex flex-col items-center relative z-10 text-center w-1/4">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                                  isDone
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : isActive
                                    ? 'bg-indigo-600 text-white shadow-md ring-4 ring-indigo-100 scale-110'
                                    : 'bg-slate-100 text-slate-400 border border-slate-200'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <span
                                className={`text-[10px] mt-1.5 whitespace-nowrap ${
                                  isActive
                                    ? 'font-black text-indigo-700'
                                    : isDone
                                    ? 'font-bold text-emerald-700'
                                    : 'font-medium text-slate-400'
                                }`}
                              >
                                {st.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* ملخص الوجبات والإجراءات */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 font-medium truncate" title={itemsSummary}>
                          🍱 {itemsSummary || 'وجبة'}
                        </p>
                        <span className="text-xs font-mono font-black text-slate-900">
                          {order.total} ج.م
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onQuickReorder && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickReorder(order);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>إعادة الطلب</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTrackOrder?.(order);
                          }}
                          className="px-3.5 py-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 active:scale-95 text-white rounded-xl text-xs font-black shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span>تتبع الطلب</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: العروض (DEALS) - صفقات الفلاش، البانرات الترويجية، وكوبونات الخصم */}
      {/* ========================================================================= */}
      {branchTab === 'DEALS' && (
        <div className="space-y-6 animate-fadeIn">
          {totalOffersCount === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 space-y-3">
              <Flame className="w-12 h-12 text-amber-400 mx-auto" />
              <h3 className="text-base font-black text-slate-900">لا توجد عروض نشطة حالياً لهذا المطعم</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                يتم تحديث العروض والبانرات والصفقات الخاطفة باستمرار؛ تصفح قائمة الطعام للاستمتاع بأشهى الوجبات!
              </p>
              <button
                type="button"
                onClick={() => setBranchTab('RESTAURANT')}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs rounded-xl shadow-md cursor-pointer transition-all inline-flex items-center gap-1.5"
              >
                <span>تصفح المنيو الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. قسم البانرات الإعلانية الترويجية للمطعم */}
              {branchBanners.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-purple-600" />
                      <span>بانرات وعروض حصرية ({branchBanners.length})</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5">
                    {branchBanners.map((banner: any, bIdx: number) => (
                      <div
                        key={banner.id || `banner-${bIdx}`}
                        className="group relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white shadow-lg border border-purple-500/20 p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
                      >
                        {banner.imageUrl && (
                          <div className="w-full sm:w-48 h-32 rounded-2xl overflow-hidden shrink-0 border border-white/10 bg-black/40">
                            <img
                              src={getFullImageUrl(banner.imageUrl)}
                              alt={banner.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}

                        <div className="flex-1 space-y-1.5 text-right w-full">
                          {banner.badgeText && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 mb-1">
                              <Sparkles className="w-3 h-3" />
                              <span>{banner.badgeText}</span>
                            </span>
                          )}
                          <h4 className="text-base font-black text-white leading-snug">
                            {banner.title}
                          </h4>
                          {banner.subtitle && (
                            <p className="text-xs text-purple-200/80 leading-relaxed font-medium">
                              {banner.subtitle}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleBannerClick(banner)}
                          className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 shrink-0 active:scale-95 cursor-pointer"
                        >
                          <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
                          <span>اطلب العرض الآن</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. قسم عروض الفلاش والكومبو الموقوتة */}
              {flashDeals.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-rose-500" />
                      <span>عروض وتخفيضات خاصة بالمطعم ({flashDeals.length})</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {flashDeals.map((deal: any, dIdx: number) => {
                      const rawCode = sanitizePromoCodeValue(deal.promoCode || deal.code);
                      const isPromo = Boolean(rawCode && (deal.type === 'PROMO' || !deal.menuItemId));
                      const isCopied = Boolean(rawCode && copiedPromoCode && copiedPromoCode === rawCode);

                      // استخراج الصنف المرتبط بالعرض
                      const linkedItem = deal.item || (() => {
                        const targetId = deal.menuItemId || deal.itemId;
                        if (!targetId) return null;
                        for (const cat of displayedCategories || categories || []) {
                          const it = (cat.items || []).find((i: any) => i.id === targetId);
                          if (it) return it;
                        }
                        return null;
                      })();

                      return (
                        <div
                          key={deal.id || `deal-${dIdx}`}
                          className="bg-white rounded-3xl p-4 border border-rose-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 select-none"
                        >
                          <div>
                            {/* Header: Deal Badge */}
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-rose-500" />
                                <span>{deal.badgeText || (isPromo ? 'كوبون خصم' : 'صفقة خاطفة 🔥')}</span>
                              </span>

                              {deal.expiresAt && (
                                <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>مؤقت</span>
                                </span>
                              )}
                            </div>

                            {/* Deal Image if available */}
                            {(deal.imageUrl || linkedItem?.imageUrl) && (
                              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-100 mb-2.5">
                                <img
                                  src={getFullImageUrl(deal.imageUrl || linkedItem?.imageUrl)}
                                  alt={deal.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}

                            <h4 className="font-black text-sm text-slate-900 leading-snug">
                              {deal.title}
                            </h4>

                            {deal.subtitle && (
                              <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                                {deal.subtitle}
                              </p>
                            )}

                            {/* Price Details */}
                            {deal.discountPrice && (
                              <div className="flex items-baseline gap-2 mt-2 pt-2 border-t border-slate-100">
                                <span className="text-base font-black text-rose-600 font-mono">
                                  {deal.discountPrice} ج.م
                                </span>
                                {deal.originalPrice && (
                                  <span className="text-xs text-slate-400 line-through font-mono">
                                    {deal.originalPrice} ج.م
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Action Button */}
                          <div className="pt-1">
                            {isPromo ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!rawCode) return;
                                  if (navigator.clipboard) {
                                    navigator.clipboard.writeText(rawCode);
                                    try {
                                      localStorage.setItem('unifood_auto_promo', rawCode);
                                    } catch {}
                                    setCopiedPromoCode(rawCode);
                                    setTimeout(() => setCopiedPromoCode(null), 2500);
                                  }
                                }}
                                className="w-full py-2 px-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-4 h-4 text-emerald-300" />
                                    <span>{`تم نسخ الكود (${rawCode}) ✓`}</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4" />
                                    <span>{`نسخ كود الخصم (${rawCode})`}</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const itemToOrder = linkedItem || (deal.menuItemId ? {
                                    id: deal.menuItemId,
                                    name: deal.title,
                                    basePrice: deal.discountPrice || deal.price || 0,
                                    originalBasePrice: deal.originalPrice,
                                    imageUrl: deal.imageUrl,
                                    isAvailable: true,
                                  } : null);

                                  if (itemToOrder) {
                                    handleItemSelection(itemToOrder);
                                  } else {
                                    setBranchTab('RESTAURANT');
                                  }
                                }}
                                className="w-full py-2 px-3 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-md shadow-rose-600/20 cursor-pointer"
                              >
                                <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                                <span>اطلب العرض الآن</span>
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. قسم كوبونات الخصم وقسائم التوفير للمطعم */}
              {branchPromos.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-emerald-600" />
                      <span>كوبونات وقسائم الخصم ({branchPromos.length})</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {branchPromos.map((promo: any, pIdx: number) => {
                      const isCopied = copiedPromoCode === promo.code;
                      return (
                        <div
                          key={promo.id || `promo-${pIdx}`}
                          className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-black text-sm text-emerald-900 bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300">
                                {promo.code}
                              </span>
                              <span className="text-[11px] font-black text-emerald-700">
                                {promo.discountType === 'PERCENT' || promo.discountType === 'PERCENTAGE'
                                  ? `خصم ${promo.value}%`
                                  : `خصم ${promo.value} ج.م`}
                              </span>
                            </div>
                            {promo.minOrder > 0 && (
                              <p className="text-[10px] text-slate-500">
                                الحد الأدنى للطلب: {promo.minOrder} ج.م
                              </p>
                            )}
                            {promo.description && (
                              <p className="text-[10px] text-slate-600 font-medium">
                                {promo.description}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const cleanPromo = sanitizePromoCodeValue(promo.code);
                              if (!cleanPromo) return;
                              if (navigator.clipboard) {
                                navigator.clipboard.writeText(cleanPromo);
                                try {
                                  localStorage.setItem('unifood_auto_promo', cleanPromo);
                                } catch {}
                                setCopiedPromoCode(cleanPromo);
                                setTimeout(() => setCopiedPromoCode(null), 2500);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shrink-0 ${
                              isCopied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-600/10 text-emerald-800 hover:bg-emerald-600/20'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>تم النسخ ✓</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ الكود</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
