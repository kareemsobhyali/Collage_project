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


export const BranchRestaurantsTab: React.FC<any> = ({
  branches,
  onSelectBranch,
  search,
  setSearch,
  activeFilter,
  setActiveFilter,
  mainTab,
  favBranchIds,
  toggleFavoriteBranch,
  clientCoords,
  clientPlaceName,
  isDetectingGps,
  detectClientGps,
  activeBannerIdx,
  bannerScrollRef,
  visibleBanners,
  handleBannerScroll,
  handleTouchStart,
  handleTouchMove,
  handleTouchEnd,
  handleMouseDown,
  handleMouseMove,
  handleMouseUpOrLeave,
  handlePrevBanner,
  handleNextBanner,
  handleDotClick,
  handleBannerCardClick,
  totalVisibleBranchesCount,
  openBranchesCount,
  favBranchesCount,
  deliveryBranchesCount,
  pickupBranchesCount,
  sortedFilteredBranches,
}) => {
  return (
    <>
      {mainTab === 'RESTAURANTS' && (
        <div className="space-y-4 animate-fadeIn">
          {/* 1. Dynamic or Default UniFood Campus Banner Carousel (يدعم السكرول والسحب يمين وشمال) */}
      {visibleBanners.length > 0 ? (
        <div className="relative group select-none">
          {/* Horizontal Scrollable Carousel Container */}
          <div
            ref={bannerScrollRef}
            onScroll={handleBannerScroll}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            className="flex overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-smooth w-full rounded-3xl cursor-grab active:cursor-grabbing"
            style={{
              scrollSnapType: 'x mandatory',
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-x pan-y',
            }}
          >
            {visibleBanners.map((banner: any, idx: any) => (
              <div
                key={banner.id || idx}
                data-banner-slide="true"
                id={`banner-slide-${idx}`}
                onClick={() => handleBannerCardClick(banner)}
                className={`w-full min-w-full shrink-0 snap-center relative overflow-hidden rounded-3xl bg-gradient-to-r ${PROMO_BANNER_GRADIENTS[idx % PROMO_BANNER_GRADIENTS.length]} text-white p-4 sm:p-6 shadow-md transition-all duration-300 ${
                  banner.linkUrl ? 'cursor-pointer hover:shadow-xl' : ''
                }`}
                title={banner.linkUrl ? `اضغط لفتح: ${banner.linkUrl}` : undefined}
              >
                {banner.imageUrl && (
                  <div className="absolute inset-0 z-0 opacity-25 group-hover:opacity-35 transition-opacity">
                    <img
                      src={getFullImageUrl(banner.imageUrl)}
                      alt={banner.title}
                      className="w-full h-full object-cover pointer-events-none"
                      loading="lazy"
                    />
                  </div>
                )}

                <div className="relative z-10 pb-7 sm:pb-5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 text-white px-2.5 py-0.5 rounded-full backdrop-blur-md flex items-center gap-1 shadow-2xs">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>{banner.badgeText || 'إعلان حصري ⚡'}</span>
                    </span>

                    {banner.linkUrl && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-black/40 hover:bg-black/60 px-2.5 py-1 rounded-full backdrop-blur-md transition-all shadow-sm">
                        <span>فتح الرابط</span>
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg sm:text-xl font-black mb-1 group-hover:text-amber-200 transition-colors">
                    {banner.title}
                  </h2>
                  {banner.subtitle && (
                    <p className="text-xs text-indigo-100 max-w-md line-clamp-2">
                      {banner.subtitle}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Navigation Controls: Arrows and Dots if visibleBanners.length > 1 */}
          {visibleBanners.length > 1 && (
            <>
              {/* Prev / Next Arrows for Desktop & Quick Navigation */}
              <button
                type="button"
                onClick={handlePrevBanner}
                aria-label="الإعلان السابق"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/75 backdrop-blur-md text-white items-center justify-center transition-all opacity-0 group-hover:opacity-100 shadow-lg active:scale-90 border border-white/10"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleNextBanner}
                aria-label="الإعلان التالي"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/75 backdrop-blur-md text-white items-center justify-center transition-all opacity-0 group-hover:opacity-100 shadow-lg active:scale-90 border border-white/10"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Bottom Overlay: Dots & Slide Counter */}
              <div className="absolute bottom-2.5 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
                <div className="flex items-center gap-1.5 pointer-events-auto bg-black/35 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 shadow-sm">
                  {visibleBanners.map((_: any, idx: any) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => handleDotClick(e, idx)}
                      aria-label={`انتقال للإعلان ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === activeBannerIdx ? 'w-5 bg-amber-400 shadow-xs' : 'w-1.5 bg-white/40 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>

                <div className="pointer-events-auto bg-black/35 backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-mono font-bold text-white/90 border border-white/10 shadow-sm flex items-center gap-1">
                  <span>{activeBannerIdx + 1}</span>
                  <span className="text-white/40">/</span>
                  <span>{visibleBanners.length}</span>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white p-4 sm:p-6 shadow-md">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 text-white px-2.5 py-0.5 rounded-full backdrop-blur-md flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>UniFood توصيل سريع</span>
              </span>
              <span className="text-[10px] font-bold text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded-full">
                ⚡ توصيل فوري لموقعك
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-black mb-1">
              وجبتك السخنة لحد عندك في ثواني! 🍔
            </h2>
            <p className="text-xs text-indigo-200 max-w-md">
              اطلب من أفضل المطاعم والكافيهات بسهولة، مع توصيل سريع حتى باب بيتك أو استلام فوراً بدون انتظار
            </p>
          </div>

          {/* Decorative Watermark */}
          <div className="absolute left-3 -bottom-4 text-7xl opacity-15 select-none pointer-events-none">
            🍔🍕
          </div>
        </div>
      )}

      {/* 2. Client Live GPS Location Bar (Auto Delivery Radius Geofence) */}
      <div className="bg-gradient-to-r from-emerald-50/90 via-teal-50/80 to-indigo-50/90 border border-emerald-200/70 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-600/30">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black text-slate-900">موقعك الحالي:</span>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-200 px-2 py-0.5 rounded-md truncate max-w-[180px] sm:max-w-xs">
                {isDetectingGps ? (
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    جارٍ تحديد موقعك...
                  </span>
                ) : clientPlaceName ? (
                  clientPlaceName
                ) : clientCoords ? (
                  `GPS: ${clientCoords.lat.toFixed(4)}, ${clientCoords.lng.toFixed(4)}`
                ) : (
                  'لم يتم تفعيل الـ GPS'
                )}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              {clientCoords
                ? 'يتم عرض المطاعم المتاحة بنطاق توصيل يغطي موقعك الحالي فقط'
                : 'اضغط تحديث لتحديد موقعك تلقائياً وعرض المطاعم التي تغطي نطاقك'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={detectClientGps}
          disabled={isDetectingGps}
          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-emerald-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 text-xs font-bold transition-all shadow-xs flex items-center gap-1 shrink-0 active:scale-95 disabled:opacity-50"
          title="تحديث موقعك الحالي عبر GPS"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin text-emerald-600' : 'text-emerald-700'}`} />
          <span className="hidden sm:inline">تحديث الموقع</span>
        </button>
      </div>

      {/* 3. Search & Quick Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          <input
            type="text"
            placeholder="ابحث عن مطعم أو مبنى كلية (مثل: برجر، بيتزا، كلية العلوم)..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pr-10 pl-9 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute left-3 top-3 p-0.5 rounded-full hover:bg-slate-100 text-slate-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-bold no-scrollbar">
          <button
            onClick={() => setActiveFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 text-xs ${
              activeFilter === 'ALL'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>الكل ({totalVisibleBranchesCount})</span>
          </button>

          <button
            onClick={() => setActiveFilter('FAVORITES')}
            className={`px-3.5 py-1.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 text-xs ${
              activeFilter === 'FAVORITES'
                ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/30'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-rose-50 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${activeFilter === 'FAVORITES' ? 'fill-white text-white' : 'text-rose-500'}`} />
            <span>المفضلة ({favBranchesCount})</span>
          </button>

          <button
            onClick={() => setActiveFilter('OPEN')}
            className={`px-3.5 py-1.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 text-xs ${
              activeFilter === 'OPEN'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>مفتوح الآن ({openBranchesCount})</span>
          </button>

          <button
            onClick={() => setActiveFilter('DELIVERY')}
            className={`px-3.5 py-1.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 text-xs ${
              activeFilter === 'DELIVERY'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>توصيل للمباني ({deliveryBranchesCount})</span>
          </button>

          <button
            onClick={() => setActiveFilter('PICKUP')}
            className={`px-3.5 py-1.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 text-xs ${
              activeFilter === 'PICKUP'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>استلام من الفرع ({pickupBranchesCount})</span>
          </button>
        </div>
      </div>

      {/* 3. Restaurant Cards Section */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <span>أفضل المطاعم والكافيهات</span>
              <span className="text-xs font-mono font-black text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
                {sortedFilteredBranches.length}
              </span>
            </h3>
          </div>
          <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
            ⚡ توصيل سريع حتى باب بيتك
          </span>
        </div>

        {sortedFilteredBranches.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-slate-200 shadow-sm">
            <Store className="w-14 h-14 mx-auto mb-2 opacity-30 text-indigo-600" />
            <h4 className="text-sm font-bold text-slate-700">
              {activeFilter === 'FAVORITES'
                ? 'لم تقم بإضافة أي مطعم للمفضلة بعد ❤️'
                : clientCoords && branches.length > 0 && !search
                ? 'لا توجد مطاعم تغطي نطاق موقعك الحالي حالياً 📍'
                : 'لا توجد مطاعم مطابقة للبحث'}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              {activeFilter === 'FAVORITES'
                ? 'اضغط على علامة القلب ❤️ أعلى أي مطعم لحفظه في مفضلتك للوصول السريع'
                : clientCoords && branches.length > 0 && !search
                ? 'أنت خارج نطاق التوصيل المحدد للمطاعم المتاحة، يرجى اختيار موقع آخر أو تحديث موقعك الحالي'
                : 'جرب البحث بكلمة أخرى أو تغيير الفلتر'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedFilteredBranches.map((branch: any, idx: any) => {
              const payment = branch.paymentConfig;
              const gradientClass = BANNER_GRADIENTS[idx % BANNER_GRADIENTS.length];
              const emoji = FOOD_EMOJIS[idx % FOOD_EMOJIS.length];
              const isClosedByHours = !isBranchOpenByHours(branch.openingTime, branch.closingTime, branch.isWithinWorkingHours);
              const isClosed = branch.operationalStatus === 'CLOSED';
              const isBusy = branch.operationalStatus === 'BUSY';
              const isUnexpectedlyOffline = !isClosedByHours && !isClosed && branch.isOnline !== true;
              const isOpenNow = !isUnexpectedlyOffline && !isClosed && !isBusy && !isClosedByHours;
              const isFav = favBranchIds.includes(branch.id);
              const crowdLevel = branch.crowdLevel || 'LOW';
              const estimatedPrep = branch.estimatedPrepMins || '15-25 د';

              // حساب مسافة الفرع بالنسبة لموقع العميل الحالي
              let bLat = typeof branch.latitude === 'number' && !isNaN(branch.latitude) ? branch.latitude : null;
              let bLng = typeof branch.longitude === 'number' && !isNaN(branch.longitude) ? branch.longitude : null;
              if (bLat === null || bLng === null) {
                const coords = extractCoordinatesFromAddress(branch.address);
                if (coords) {
                  bLat = coords.lat;
                  bLng = coords.lng;
                } else {
                  bLat = DEFAULT_CAMPUS_RESTAURANT_COORDS.lat;
                  bLng = DEFAULT_CAMPUS_RESTAURANT_COORDS.lng;
                }
              }
              const branchDistMeters = clientCoords ? calculateDistanceMeters(bLat, bLng, clientCoords.lat, clientCoords.lng) : null;
              const branchDistKm = branchDistMeters !== null ? branchDistMeters / 1000 : null;

              return (
                <div
                  key={branch.id}
                  onClick={() => onSelectBranch(branch)}
                  className={`bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between overflow-hidden ${
                    isClosed ? 'opacity-80' : ''
                  }`}
                >
                  <div>
                    {/* A. Cover Header Banner (Zero internal clipping for badges) */}
                    <div className={`relative h-24 w-full bg-gradient-to-r ${gradientClass} p-3 flex items-start justify-between rounded-t-3xl overflow-hidden select-none`}>
                      {/* Watermark emoji */}
                      <span className="absolute -left-2 -bottom-3 text-6xl opacity-20 pointer-events-none transform -rotate-12">
                        {emoji}
                      </span>
                      <div className="absolute inset-0 bg-black/10" />

                      {/* Right: Operational Status */}
                      <div className="relative z-10 flex items-center gap-1.5">
                        <BranchCountdownBadge branch={branch} />
                      </div>

                      {/* Left: Time Estimate + Favorite Heart Button */}
                      <div className="relative z-10 flex items-center gap-1.5">
                        <div className="flex items-center gap-1 bg-black/40 text-white font-bold text-[11px] px-2.5 py-1 rounded-full backdrop-blur-md border border-white/20">
                          <Clock className="w-3 h-3 text-amber-300" />
                          <span>{estimatedPrep}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => toggleFavoriteBranch(e, branch.id)}
                          title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                          className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 ${
                            isFav
                              ? 'bg-rose-500 text-white border-rose-300 shadow-sm'
                              : 'bg-black/35 text-white hover:bg-black/55 border-white/25'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* B. Floating Sibling Bar (OVERLAPS BANNER WITH ZERO CLIPPING!) */}
                    <div className="px-4 -mt-7 relative z-20 flex items-end justify-between pointer-events-none">
                      {/* Full Logo Avatar */}
                      <div className="w-16 h-16 rounded-2xl bg-white p-1 shadow-md border-2 border-white ring-1 ring-slate-200/60 flex items-center justify-center shrink-0 pointer-events-auto">
                        {branch.logoUrl ? (
                          <img
                            src={getFullImageUrl(branch.logoUrl)}
                            alt={branch.name}
                            className="w-full h-full object-cover rounded-xl bg-slate-50"
                          />
                        ) : (
                          <div className="w-full h-full rounded-xl bg-gradient-to-br from-indigo-50 to-indigo-100 flex items-center justify-center text-indigo-600 font-black">
                            <Store className="w-7 h-7" />
                          </div>
                        )}
                      </div>

                      {/* Rating Badge + Delivery Fee Pill */}
                      <div className="flex items-center gap-1.5 pointer-events-auto">
                        {branch.ratingsCount > 0 ? (
                          <div className="bg-amber-50 text-amber-900 text-[11px] font-black px-2.5 py-1.5 rounded-full shadow-md border border-amber-200 flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                            <span>{branch.avgRating}</span>
                            <span className="text-[10px] text-amber-700 font-bold">({branch.ratingsCount})</span>
                          </div>
                        ) : (
                          <div className="bg-amber-50/90 text-amber-800 text-[10px] font-bold px-2.5 py-1.5 rounded-full shadow-sm border border-amber-200/80 flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                            <span>جديد</span>
                          </div>
                        )}

                        <div className="bg-white text-indigo-700 text-xs font-black px-3 py-1.5 rounded-full shadow-md border border-slate-200/80 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>{branch.deliveryFee > 0 ? `${branch.deliveryFee} ج.م توصيل` : 'توصيل مجاني'}</span>
                        </div>

                        {branch.cashbackEnabled && (branch.cashbackPercentage ?? 0) > 0 && (
                          <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[11px] font-black px-2.5 py-1.5 rounded-full shadow-md border border-amber-400 flex items-center gap-1 shrink-0">
                            <Sparkles className="w-3 h-3 fill-amber-200 text-amber-200 shrink-0" />
                            <span>كاش باك {branch.cashbackPercentage}%</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* C. Card Details */}
                    <div className="pt-2.5 px-4 pb-3 space-y-2">
                      {/* Title & Verified Partner */}
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-black text-base text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                            {branch.name}
                          </h4>
                          <span title="فرع موثق ومعتمد">
                            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                          </span>
                          {branch.storeDisplayMode === 'MARKET' && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 shrink-0">
                              🛒 سوبر ماركت
                            </span>
                          )}
                        </div>

                        {/* Location */}
                        <div className="flex items-center justify-between gap-1 text-xs text-slate-500 mt-0.5">
                          <div className="flex items-center gap-1 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="line-clamp-1">{getDisplayAddress(branch.address, 'موقع المطعم')}</span>
                          </div>
                          {branchDistKm !== null && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.2 rounded-md shrink-0">
                              يبعد {branchDistKm < 1 ? `${branchDistMeters} م` : `${branchDistKm.toFixed(1)} كم`}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Cashback banner pill if enabled */}
                      {branch.cashbackEnabled && (branch.cashbackPercentage ?? 0) > 0 && (
                        <div className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 text-[11px] font-black text-amber-900 flex items-center justify-between gap-1 shadow-2xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs">💰</span>
                            <span className="truncate">كاش باك {branch.cashbackPercentage}% نقاط فورية لمحفظتك</span>
                          </div>
                          <span className="text-[10px] text-amber-700 font-bold shrink-0 bg-amber-100/80 px-1.5 py-0.5 rounded-md">
                            مكافأة ⚡
                          </span>
                        </div>
                      )}

                      {/* Live Kitchen Crowd Radar 🚦 (مؤشر زحمة المطبخ الحي) */}
                      {isOpenNow && (
                        <div
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 ${
                            crowdLevel === 'HIGH'
                              ? 'bg-rose-50/90 border-rose-200 text-rose-800'
                              : crowdLevel === 'MEDIUM'
                              ? 'bg-amber-50/90 border-amber-200 text-amber-900'
                              : 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                crowdLevel === 'HIGH'
                                  ? 'bg-rose-500 animate-ping'
                                  : crowdLevel === 'MEDIUM'
                                  ? 'bg-amber-500 animate-pulse'
                                  : 'bg-emerald-500'
                              }`}
                            />
                            <span>
                              {crowdLevel === 'HIGH'
                                ? '🔴 ضغط عالي وقت البريك'
                                : crowdLevel === 'MEDIUM'
                                ? '🟡 متوسط الازدحام بالمطبخ'
                                : '🟢 المطبخ هادئ • تجهيز سريع'}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] font-black opacity-85">
                            ~{estimatedPrep}
                          </span>
                        </div>
                      )}

                      {/* Temporary notice if busy or closed */}
                      {isBusy && (
                        <div className="p-2 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-center gap-1.5 font-bold">
                          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="line-clamp-1">{branch.closingReason || 'استراحة وتجهيز طلبات'}</span>
                        </div>
                      )}

                      {isUnexpectedlyOffline && (
                        <div className="p-2 bg-slate-100 rounded-xl border border-slate-300 text-[11px] text-slate-800 flex items-center gap-1.5 font-bold">
                          <PowerOff className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>مغلق مؤقتاً (سيستم استقبال الطلبات غير متصل حالياً)</span>
                        </div>
                      )}

                      {isClosed && (
                        <div className="p-2 bg-rose-50 rounded-xl border border-rose-200 text-[11px] text-rose-900 flex items-center gap-1.5 font-bold">
                          <PowerOff className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>المطعم مغلق حالياً حتى إشعار آخر</span>
                        </div>
                      )}

                      {!isClosed && isClosedByHours && (
                        <div className="p-2 bg-rose-50 rounded-xl border border-rose-200 text-[11px] text-rose-900 flex items-center gap-1.5 font-bold">
                          <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>مغلق لانتهاء مواعيد العمل ({branch.openingTime || '08:00'} - {branch.closingTime || '22:00'})</span>
                        </div>
                      )}

                      {/* Feature Chips */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-0.5">
                        {branch._count?.items ? (
                          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-bold">
                            {branch._count.items} صنف متاح
                          </span>
                        ) : null}

                        {branch.allowDelivery && (
                          <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-lg font-bold flex items-center gap-1">
                            <Truck className="w-3 h-3" />
                            <span>توصيل للمباني</span>
                          </span>
                        )}

                        {branch.allowPickup && (
                          <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-lg font-bold flex items-center gap-1">
                            <ShoppingBag className="w-3 h-3" />
                            <span>استلام من الفرع</span>
                          </span>
                        )}
                      </div>

                      {/* Payment Methods */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-bold">طرق الدفع:</span>
                        <div className="flex items-center gap-1 font-bold text-slate-700">
                          {payment?.cashEnabled && <span className="bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">كاش</span>}
                          {payment?.vodafoneCashEnabled && <span className="bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded border border-rose-200 text-[10px]">محفظة</span>}
                          {payment?.instapayEnabled && <span className="bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200 text-[10px]">إنستاباي</span>}
                          {payment?.cardEnabled && <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200 text-[10px]">فيزا</span>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* D. Bottom Action Button Strip */}
                  <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-indigo-600 font-bold text-xs group-hover:bg-indigo-50/60 transition-colors">
                    <span className="group-hover:text-indigo-700 font-black">تصفح المنيو واطلب</span>
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform text-indigo-600" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>
      )}
    </>
  );
};
