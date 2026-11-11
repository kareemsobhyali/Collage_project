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


export const BranchReviewsAndCartFloating: React.FC<any> = ({
  branch,
  categories,
  onSelectItem,
  onOpenCart,
  showReviewsModal,
  setShowReviewsModal,
  showRecommenderModal,
  setShowRecommenderModal,
  secondsLeft,
  formatCountdown,
  isBranchOpen,
  cartTotal,
  cartItemCount,
  zoneCheck,
  isOutOfDeliveryZone,
  branchReviews,
  avgRating,
  ratingsCount,
}) => {
  return (
    <>
      {showReviewsModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                <h3 className="font-black text-sm text-slate-900">تقييمات عملاء {branch.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewsModal(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto space-y-4">
              {/* Average summary */}
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-amber-900 block">متوسط التقييم العام</span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-3xl font-black text-slate-900 font-mono">
                      {avgRating > 0 ? avgRating : '5.0'}
                    </span>
                    <span className="text-xs font-bold text-amber-700">من 5 نجوم</span>
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-1">
                    بناءً على {ratingsCount} طلب وتقييم فعلي من العملاء
                  </span>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <Star
                      key={st}
                      className={`w-5 h-5 ${st <= Math.round(avgRating || 5) ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                    />
                  ))}
                </div>
              </div>

              {/* Reviews List */}
              {branchReviews.length === 0 ? (
                <div className="py-10 text-center text-slate-400 space-y-2">
                  <Star className="w-12 h-12 mx-auto text-amber-300 opacity-60" />
                  <h4 className="font-bold text-slate-700 text-sm">لا توجد تعليقات مكتوبة بعد</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    كن أول من يطلب من {branch.name} ويشارك تجربته وتقييمه مع الآخرين!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {branchReviews.map((rev: any) => (
                    <div
                      key={rev.id}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center">
                            {(rev.customerName || 'ع').charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-black text-slate-900">
                                {rev.customerName || 'عميل موثق'}
                              </span>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </div>
                            <span className="text-[10px] text-slate-400 block">
                              {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('ar-EG') : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span className="text-xs font-black text-amber-900 font-mono">{rev.rating}</span>
                        </div>
                      </div>

                      {rev.review && (
                        <p className="text-xs text-slate-700 font-medium leading-relaxed bg-white p-2.5 rounded-xl border border-slate-100">
                          "{rev.review}"
                        </p>
                      )}

                      {rev.itemsSummary && (
                        <div className="text-[10px] text-indigo-700 font-bold flex items-center gap-1 truncate">
                          <span>🍱 طلب:</span>
                          <span className="truncate">{rev.itemsSummary}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* زر السلة العائم في الشاشة على اليمين مع عداد بعدد الأصناف */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-5 sm:bottom-6 right-4 sm:right-6 z-40 pb-safe animate-fadeIn">
          <button
            type="button"
            onClick={() => {
              if (isOutOfDeliveryZone) {
                alert(`عذراً، هذا المطعم يقع خارج نطاق التوصيل لموقعك الحالي (${zoneCheck.distKm.toFixed(1)} كم • الحد الأقصى للنطاق: ${zoneCheck.radiusKm} كم). لا يمكن إتمام الطلب.`);
                return;
              }
              if (!isBranchOpen) {
                alert(
                  branch.operationalStatus === 'BUSY'
                    ? `عذراً، لا يمكن إتمام الطلب الآن لأن الفرع في فترة إغلاق مؤقتة.\nسيعاد الفتح تلقائياً بعد ${formatCountdown(secondsLeft)}.`
                    : 'المطعم مغلق حالياً'
                );
                return;
              }
              onOpenCart();
            }}
            className={`group flex items-center gap-2.5 pl-3.5 sm:pl-4 pr-2.5 py-2 sm:py-2.5 rounded-full shadow-[0_12px_32px_rgba(79,70,229,0.38)] border backdrop-blur-md active:scale-90 hover:scale-105 transition-all duration-200 cursor-pointer ${
              isOutOfDeliveryZone
                ? 'bg-gradient-to-r from-rose-950 via-rose-900 to-rose-950 border-rose-700/80 shadow-rose-950/40 text-white'
                : isBranchOpen
                ? 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-indigo-500/60 text-white hover:border-indigo-400'
                : 'bg-gradient-to-r from-slate-800 to-slate-900 border-slate-700/60 text-white'
            }`}
            title="عرض سلة الطلبات"
          >
            {/* أيقونة السلة مع العداد العائم */}
            <div className="relative shrink-0">
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white shadow-md transition-transform group-hover:rotate-6 ${
                  isOutOfDeliveryZone
                    ? 'bg-rose-600'
                    : isBranchOpen
                    ? 'bg-gradient-to-tr from-indigo-600 to-indigo-500'
                    : 'bg-amber-600'
                }`}
              >
                {isOutOfDeliveryZone ? <MapPinOff className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />}
              </div>

              {/* عداد بعدد الأصناف في السلة */}
              <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 bg-rose-500 text-white text-[11px] font-black rounded-full flex items-center justify-center border-2 border-slate-900 shadow-md">
                {cartItemCount}
              </span>
            </div>

            {/* تفاصيل السعر والأصناف */}
            <div className="text-right min-w-0 pr-0.5">
              <div className="text-[11px] font-bold text-slate-300 flex items-center gap-1 leading-tight">
                <span>السلة</span>
                <span className="text-[10px] text-indigo-300 font-bold font-mono">({cartItemCount})</span>
              </div>
              <div className="text-sm sm:text-base font-black text-white font-mono leading-tight mt-0.5">
                {cartTotal} ج.م
              </div>
            </div>

            {/* سهم / شارة إتمام الطلب */}
            <span
              className={`mr-1 px-2.5 py-1 text-[11px] font-black rounded-full flex items-center gap-1 transition-all shrink-0 shadow-2xs ${
                isOutOfDeliveryZone
                  ? 'bg-rose-600 text-white'
                  : isBranchOpen
                  ? 'bg-indigo-600 group-hover:bg-indigo-500 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              <span>{isOutOfDeliveryZone ? 'تنبيه' : isBranchOpen ? 'إتمام' : 'مغلق'}</span>
              <span className="text-xs transition-transform group-hover:-translate-x-0.5">←</span>
            </span>
          </button>
        </div>
      )}

      {/* نافذة الترشيح الذكي (مش عارف تختار إيه؟) */}
      {showRecommenderModal && (
        <SmartRecommenderModal
          branch={branch}
          categories={categories}
          onSelectItem={onSelectItem}
          onClose={() => setShowRecommenderModal(false)}
        />
      )}
    </>
  );
};
