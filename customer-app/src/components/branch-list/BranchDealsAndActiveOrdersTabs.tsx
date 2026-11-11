import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Store, 
  Search, 
  MapPin, 
  Truck, 
  ShoppingBag, 
  Clock, 
  ArrowLeft, 
  PowerOff, 
  CheckCircle2, 
  Sparkles,
  UtensilsCrossed,
  ExternalLink,
  X,
  Heart,
  Star,
  Flame,
  Zap,
  Copy,
  Check,
  RotateCcw,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { api, getFullImageUrl, isBranchOpenByHours, sanitizePromoCodeValue } from '../../services/api';
import { notifyOrderStatusPush } from '../../services/notifications';
import {
  getDisplayAddress,
  CAMPUS_LANDMARKS,
  calculateDistanceMeters,
  extractCoordinatesFromAddress,
  DEFAULT_CAMPUS_RESTAURANT_COORDS,
  getNearestLocationName,
  isBranchInDeliveryZone,
  findBranchForBanner,
  getStoredClientCoords
} from '../../services/campusLocations';


const BANNER_GRADIENTS = [
  'from-amber-500 via-orange-500 to-red-600',
  'from-indigo-600 via-purple-600 to-pink-600',
  'from-emerald-600 via-teal-600 to-cyan-600',
  'from-rose-600 via-pink-600 to-orange-500',
  'from-blue-600 via-indigo-600 to-violet-700',
  'from-amber-600 via-amber-700 to-yellow-600'
];

const PROMO_BANNER_GRADIENTS = [
  'from-purple-950 via-indigo-900 to-blue-950',
  'from-indigo-950 via-purple-900 to-rose-950',
  'from-slate-950 via-indigo-950 to-blue-900',
  'from-emerald-950 via-teal-900 to-indigo-950',
  'from-rose-950 via-pink-900 to-purple-950'
];

const FOOD_EMOJIS = ['🍔', '🍕', '🌯', '🥪', '☕', '🍗', '🍟', '🥤', '🧇', '🍝'];

const formatFlashCountdown = (expiresAtIso?: string): string => {
  if (!expiresAtIso) return '02:00:00';
  const diffSec = Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const BranchCountdownBadge: React.FC<{ branch: any }> = ({ branch }) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!branch.closedUntil || branch.operationalStatus !== 'BUSY') return 0;
    const diff = Math.max(0, Math.floor((new Date(branch.closedUntil).getTime() - Date.now()) / 1000));
    return diff;
  });

  useEffect(() => {
    if (!branch.closedUntil || branch.operationalStatus !== 'BUSY') {
      setSecondsLeft(0);
      return;
    }

    const calc = () => Math.max(0, Math.floor((new Date(branch.closedUntil).getTime() - Date.now()) / 1000));
    setSecondsLeft(calc());

    const interval = setInterval(() => {
      setSecondsLeft(calc());
    }, 1000);

    return () => clearInterval(interval);
  }, [branch.closedUntil, branch.operationalStatus]);

  if (branch.isActive === false) {
    return (
      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-rose-900 text-white backdrop-blur-md shadow-sm border border-white/20 shrink-0 flex items-center gap-1">
        <PowerOff className="w-3 h-3" />
        <span>موقوف إدارياً</span>
      </span>
    );
  }

  if (branch.operationalStatus === 'CLOSED') {
    return (
      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-rose-600 text-white backdrop-blur-md shadow-sm border border-white/20 shrink-0 flex items-center gap-1">
        <PowerOff className="w-3 h-3" />
        <span>مغلق حالياً</span>
      </span>
    );
  }

  if (!isBranchOpenByHours(branch.openingTime, branch.closingTime, branch.isWithinWorkingHours)) {
    return (
      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-rose-600 text-white backdrop-blur-md shadow-sm border border-white/20 shrink-0 flex items-center gap-1">
        <Clock className="w-3 h-3" />
        <span>مغلق (خارج مواعيد العمل)</span>
      </span>
    );
  }

  if (branch.operationalStatus === 'BUSY' && secondsLeft > 0) {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    return (
      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-500 text-white backdrop-blur-md shadow-sm border border-white/20 shrink-0 flex items-center gap-1.5 animate-pulse">
        <Clock className="w-3.5 h-3.5" />
        <span>مغلق مؤقتاً • {timeStr}</span>
      </span>
    );
  }

  // فحص انقطاع الاتصال يظهر فقط إذا كان المطعم ضمن أوقات العمل ومفترض أن يكون مفتوحاً
  if (branch.isOnline !== true) {
    return (
      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-slate-800 text-rose-300 backdrop-blur-md shadow-sm border border-rose-500/30 shrink-0 flex items-center gap-1">
        <PowerOff className="w-3 h-3 text-rose-400" />
        <span>مغلق مؤقتاً (غير متصل)</span>
      </span>
    );
  }

  return (
    <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-600 text-white backdrop-blur-md shadow-sm border border-white/20 shrink-0 flex items-center gap-1.5">
      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
      <span>مفتوح للطلب</span>
    </span>
  );
};


export const BranchDealsAndActiveOrdersTabs: React.FC<any> = ({
  mainTab,
  setMainTab,
  dealsFilter,
  setDealsFilter,
  activeOrders,
  renderOrderTrackerCard,
  allFlashDeals,
  renderDealCard,
}) => {
  return (
    <>
      {mainTab === 'FLASH_DEALS' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Deals Hero Header */}
          <div className="bg-gradient-to-r from-rose-950 via-slate-900 to-indigo-950 rounded-3xl p-4 sm:p-5 text-white border border-rose-500/40 shadow-xl space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-1/4 w-48 h-20 bg-rose-500/15 blur-2xl pointer-events-none rounded-full" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-600/30 shrink-0">
                  <Flame className="w-6 h-6 animate-pulse text-amber-200 fill-amber-200" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-1.5">
                      <span>عروض الفلاش والبريك الموقوتة</span>
                      <span className="text-amber-400">🔥</span>
                    </h3>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-500/25 text-rose-300 border border-rose-400/30">
                      لفترة محدودة
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-medium mt-0.5">
                    خصومات حصرية وعروض توفيرية مميزة تنتهي قريباً
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-full bg-black/40 border border-white/10 text-xs font-bold text-amber-300 backdrop-blur-md flex items-center gap-1.5 shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{allFlashDeals.length} عروض حصرية متاحة</span>
                </span>
              </div>
            </div>

            {/* Sub-Filters for Deals */}
            <div className="flex items-center gap-2 pt-2 border-t border-white/10 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setDealsFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all shrink-0 ${
                  dealsFilter === 'ALL'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                الكل ({allFlashDeals.length})
              </button>
              <button
                type="button"
                onClick={() => setDealsFilter('COMBOS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all shrink-0 flex items-center gap-1 ${
                  dealsFilter === 'COMBOS'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                <span>🍔 وجبات وكومبوهات</span>
              </button>
              <button
                type="button"
                onClick={() => setDealsFilter('PROMOS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all shrink-0 flex items-center gap-1 ${
                  dealsFilter === 'PROMOS'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                <span>🎟️ كوبونات خصم</span>
              </button>
            </div>
          </div>

          {/* Deals Grid or Empty State */}
          {(() => {
            const filteredDeals = allFlashDeals.filter((deal: any) => {
              const isPromo = deal.type === 'PROMO_CODE' || deal.type === 'PROMO';
              if (dealsFilter === 'COMBOS') return !isPromo;
              if (dealsFilter === 'PROMOS') return isPromo;
              return true;
            });

            if (filteredDeals.length === 0) {
              return (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm space-y-3">
                  <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-3xl mx-auto">
                    🔥
                  </div>
                  <h4 className="text-base font-black text-slate-900">لا توجد عروض في هذا التصنيف حالياً</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    تابع هذا القسم يومياً لاقتناص أقوى العروض والتخفيضات الحصرية قبل نفاد الكمية!
                  </p>
                  <button
                    type="button"
                    onClick={() => setMainTab('RESTAURANTS')}
                    className="px-5 py-2.5 bg-indigo-600 text-white text-xs font-black rounded-2xl shadow-md hover:bg-indigo-700 transition-all inline-flex items-center gap-1.5"
                  >
                    <span>تصفح كافة المطاعم</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDeals.map((deal: any) => renderDealCard(deal))}
              </div>
            );
          })()}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: ACTIVE ORDERS (متابعة طلباتي الجارية)                   */}
      {/* ============================================================ */}
      {mainTab === 'ACTIVE_ORDERS' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Active Orders Header */}
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 rounded-3xl p-4 sm:p-5 text-white border border-emerald-500/30 shadow-xl flex items-center justify-between gap-3 relative overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30 shrink-0 text-xl">
                🛵
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-1.5">
                    <span>متابعة طلباتك الجارية</span>
                  </h3>
                  {activeOrders.length > 0 && (
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span>{activeOrders.length} {activeOrders.length === 1 ? 'طلب نشط' : 'طلبات نشطة'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 font-medium mt-0.5">
                  تتبع حي لمراحل تجهيز الوجبة وخط سير كابتن التوصيل لموقعك
                </p>
              </div>
            </div>
          </div>

          {activeOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-3xl mx-auto">
                🛵
              </div>
              <h4 className="text-base font-black text-slate-900">لا توجد طلبات جارية حالياً</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                عند إتمام أي طلب، ستتمكن من متابعة مراحله وموقع الكابتن هنا فوراً حتى وصول وجبتك.
              </p>
              <button
                type="button"
                onClick={() => setMainTab('RESTAURANTS')}
                className="px-5 py-2.5 bg-emerald-600 text-white text-xs font-black rounded-2xl shadow-md hover:bg-emerald-700 transition-all inline-flex items-center gap-1.5"
              >
                <span>اطلب وجبتك الآن من المطاعم 🍔</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeOrders.map((ord: any) => (
                <div key={ord.id} className="w-full">
                  {renderOrderTrackerCard(ord)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};
