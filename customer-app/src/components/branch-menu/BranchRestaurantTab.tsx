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
  AlertCircle,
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

import { CategoryCarousel } from './CategoryCarousel';
import { MarketStorefrontView } from './MarketStorefrontView';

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


export const BranchRestaurantTab: React.FC<any> = ({
  branch,
  categories,
  branchTab,
  activeCategoryId,
  setShowReviewsModal,
  setShowRecommenderModal,
  isWithinWorkingHours,
  isClosedByHours,
  isFullyClosed,
  isUnexpectedlyOffline,
  favItemIds,
  handleToggleFavItem,
  secondsLeft,
  formatCountdown,
  isBranchOpen,
  nonEmptyCategories,
  favoriteItemsInBranch,
  displayedCategories,
  categoryPillsRef,
  handleCategoryClick,
  zoneCheck,
  isOutOfDeliveryZone,
  handleItemSelection,
  avgRating,
  ratingsCount,
}) => {
  const isMarketMode = branch?.storeDisplayMode === 'MARKET';
  return (
    <>
      {branchTab === 'RESTAURANT' && (
        <div className="space-y-4 animate-fadeIn">
          {/* بطاقة هوية المطعم والشعار والبيانات */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-3.5">
            {/* الشعار والاسم والعنوان والتليفون */}
            <div className="flex items-center gap-3.5 sm:gap-4">
              {branch.logoUrl ? (
                <img
                  src={getFullImageUrl(branch.logoUrl)}
                  alt={branch.name}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-slate-200/80 shadow-xs shrink-0 bg-white p-0.5"
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                  <Store className="w-7 h-7" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug truncate">
                  {branch.name}
                </h2>

                {/* العنوان ورابط خرائط جوجل */}
                {(() => {
                  const safeCustomMapUrl =
                    typeof branch.googleMapsUrl === 'string' && /^https?:\/\//i.test(branch.googleMapsUrl.trim())
                      ? branch.googleMapsUrl.trim()
                      : null;
                  const mapUrl = safeCustomMapUrl || (branch.latitude && branch.longitude ? `https://www.google.com/maps/search/?api=1&query=${branch.latitude},${branch.longitude}` : null);
                  const addressText = getDisplayAddress(branch.address, 'موقع المطعم');
                  if (mapUrl) {
                    return (
                      <div className="mt-1">
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-bold hover:underline"
                          title="انقر لفتح موقع الفرع على خرائط جوجل"
                        >
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span className="truncate max-w-[200px] sm:max-w-xs">{addressText}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                        </a>
                      </div>
                    );
                  }
                  return (
                    <div className="flex items-center gap-1 text-xs text-slate-500 font-medium mt-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="truncate">{addressText}</span>
                    </div>
                  );
                })()}

                {/* التليفون ودعم أرقام متعددة للفرع */}
                {branch.phone && (
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    {String(branch.phone).split(/[,،/|]+/).map((num: string, idx: number) => {
                      const cleanNum = num.trim();
                      if (!cleanNum) return null;
                      return (
                        <a
                          key={idx}
                          href={`tel:${cleanNum.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-indigo-600 hover:text-indigo-800 transition-colors bg-indigo-50/70 hover:bg-indigo-100/70 px-2 py-0.5 rounded-lg border border-indigo-100"
                          title={`اتصال بالرقم: ${cleanNum}`}
                        >
                          <Phone className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span>{cleanNum}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* الصف 3: البطاقات (التقييم، الحالة التشغيلية ومواعيد العمل) - تم إلغاء مؤشر الازدحام */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 text-center select-none">
              {/* بطاقة التقييم الموثق */}
              <button
                type="button"
                onClick={() => setShowReviewsModal(true)}
                className="p-2 sm:p-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100/70 border border-amber-200/80 transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center shadow-2xs"
                title="انقر لعرض آراء وتقييمات العملاء"
              >
                <div className="text-amber-500 text-sm font-black flex items-center justify-center gap-1">
                  <Star className={`w-3.5 h-3.5 shrink-0 ${ratingsCount > 0 ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                  <span>{ratingsCount > 0 && avgRating > 0 ? avgRating : 'جديد'}</span>
                </div>
                <span className="text-[10px] text-amber-800 font-bold block mt-0.5 whitespace-nowrap">
                  {ratingsCount > 0 ? `${ratingsCount} تقييم موثق` : 'لا توجد تقييمات'}
                </span>
              </button>

              {/* بطاقة الحالة التشغيلية ومواعيد العمل */}
              <div
                className={`p-2 sm:p-2.5 rounded-2xl border flex flex-col items-center justify-center ${
                  !isBranchOpen
                    ? 'bg-rose-50 border-rose-200/80 text-rose-900'
                    : branch.operationalStatus === 'BUSY' && secondsLeft > 0
                    ? 'bg-amber-50 border-amber-200/80 text-amber-900 animate-pulse'
                    : 'bg-indigo-50/70 border-indigo-100 text-indigo-950'
                }`}
              >
                <div className="text-xs sm:text-sm font-black whitespace-nowrap">
                  {branch?.isActive === false
                    ? 'موقوف'
                    : isFullyClosed
                    ? 'مغلق'
                    : isClosedByHours
                    ? 'خارج المواعيد'
                    : branch.operationalStatus === 'BUSY' && secondsLeft > 0
                    ? 'استراحة'
                    : isUnexpectedlyOffline
                    ? 'غير متصل'
                    : 'مفتوح للطلب'}
                </div>
                <span className="text-[10px] font-bold text-slate-500 block mt-0.5 whitespace-nowrap">
                  {isFullyClosed
                    ? 'مغلق حالياً'
                    : isClosedByHours
                    ? (branch.openingTime ? `يفتح ${branch.openingTime}` : 'خارج وقت العمل')
                    : branch.operationalStatus === 'BUSY' && secondsLeft > 0
                    ? formatCountdown(secondsLeft)
                    : isUnexpectedlyOffline
                    ? 'انقطاع الاتصال'
                    : branch.closingTime
                    ? `حتى ${branch.closingTime}`
                    : 'متاح الآن'}
                </span>
              </div>
            </div>

            {/* إشعار انتهاء اشتراك المتجر / عدم استقبال الطلبات */}
            {branch?.subscriptionExpired && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 shadow-2xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="text-xs font-black">
                  غير متاح استقبال طلبات في الوقت الحالي
                </div>
              </div>
            )}

            {/* بانر الكاش باك للمطعم إذا كان مفعلاً */}
            {branch.cashbackEnabled && (branch.cashbackPercentage ?? 0) > 0 && (
              <div className="flex items-center justify-between gap-2.5 px-3 py-2 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-emerald-500/10 border border-amber-300/70 rounded-2xl shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 text-amber-950 flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                    💰
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-amber-950 flex items-center gap-1.5 truncate">
                      <span>كاش باك {branch.cashbackPercentage}% على كل طلب</span>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100/90 px-1.5 py-0.2 rounded-md shrink-0">نقاط بالمحفظة</span>
                    </div>
                    <p className="text-[10px] text-amber-800 truncate">
                      يرجع لك {branch.cashbackPercentage}% من قيمة طلبك كنقاط ولاء تستخدمها في خصومات طلباتك القادمة
                    </p>
                  </div>
                </div>
                <div className="shrink-0 bg-emerald-500 text-white text-[10px] font-black px-2 py-1 rounded-xl shadow-xs">
                  مكافأة ⚡
                </div>
              </div>
            )}

            {/* الصف 4: أقسام المنيو السلسة (Category Tabs Pills) - تظهر في واجهة المطعم فقط */}
            {!isMarketMode && nonEmptyCategories.length > 0 && (
              <div
                ref={categoryPillsRef}
                className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-slate-100 no-scrollbar select-none"
              >
                {branch?.recommenderEnabled !== false && (
                  <button
                    type="button"
                    id="pill-RECOMMENDER"
                    onClick={() => setShowRecommenderModal(true)}
                    className="px-3.5 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition-all shrink-0 flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 active:scale-95"
                  >
                    <span className="text-sm">🎲</span>
                    <span>مش عارف تختار؟</span>
                  </button>
                )}

                <button
                  id="pill-ALL"
                  onClick={() => handleCategoryClick('ALL')}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                    activeCategoryId === 'ALL'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 scale-[1.02]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  <span>كافة الأقسام</span>
                </button>

                {favoriteItemsInBranch.length > 0 && (
                  <button
                    id="pill-FAV"
                    onClick={() => handleCategoryClick('FAV')}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      activeCategoryId === 'FAV'
                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20 scale-[1.02]'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${activeCategoryId === 'FAV' ? 'fill-white' : 'fill-rose-500 text-rose-500'}`} />
                    <span>مفضلتي</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      activeCategoryId === 'FAV' ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {favoriteItemsInBranch.length}
                    </span>
                  </button>
                )}

                {nonEmptyCategories.map((cat: any) => {
                  const isActive = activeCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      id={`pill-${cat.id}`}
                      onClick={() => handleCategoryClick(cat.id)}
                      className={`px-3.5 py-2 rounded-2xl text-xs font-black whitespace-nowrap transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 scale-[1.02]'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isActive ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {cat.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* تنبيه إذا كان المطعم خارج نطاق التوصيل الجغرافي */}
          {isOutOfDeliveryZone && (
            <div className="bg-rose-50 border-2 border-rose-200 text-rose-900 p-4 rounded-3xl shadow-sm flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center shrink-0 text-rose-600 mt-0.5 sm:mt-0">
                <MapPinOff className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-xs sm:text-sm text-rose-700">المطعم خارج نطاق التوصيل لموقعك الحالي 📍</span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-200/70 text-rose-800">
                    المسافة: {zoneCheck.distKm.toFixed(1)} كم / أقصى نطاق: {zoneCheck.radiusKm} كم
                  </span>
                </div>
                <p className="text-[11px] text-rose-600 mt-1 leading-relaxed">
                  أنت تتصفح قائمة الطعام للاطلاع فقط؛ لا يمكن إضافة أصناف للسلة أو إرسال طلبات لهذا المطعم لأنك خارج نطاق التغطية.
                </p>
              </div>
            </div>
          )}

          {/* بانر انقطاع اتصال المطعم بالإنترنت أو إغلاق السيستم - يظهر فقط أثناء وقت العمل الرسمي */}
          {isUnexpectedlyOffline && (
            <div className="bg-slate-850 bg-slate-900 text-white p-4 rounded-3xl shadow-lg flex items-center gap-3 border border-slate-700">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
                <PowerOff className="w-5 h-5 text-rose-400" />
              </div>
              <div className="min-w-0">
                <span className="font-black text-xs sm:text-sm text-rose-200 block">
                  المطعم غير متصل بالإنترنت حالياً (مغلق مؤقتاً)
                </span>
                <span className="text-[11px] text-slate-300 block mt-0.5">
                  سيستم استقبال الطلبات لدى المطعم غير متصل حالياً (انقطاع إنترنت أو التطبيق غير مفتوح). سيعاد فتح الطلب تلقائياً فور عودة اتصال المطعم.
                </span>
              </div>
            </div>
          )}

          {/* بانر الإغلاق المؤقت بالعداد التنازلي الحي */}
          {branch.operationalStatus === 'BUSY' && secondsLeft > 0 && (
            <div className="bg-gradient-to-r from-amber-600 to-amber-500 text-white p-4 rounded-3xl shadow-lg flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-black/20 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-amber-200 animate-spin" />
                </div>
                <div className="min-w-0">
                  <span className="font-black text-xs sm:text-sm block">
                    المطعم في فترة إغلاق مؤقتة ({branch.closingReason || 'ضغط طلبات وتجهيز المطبخ'})
                  </span>
                  <span className="text-[11px] text-amber-100 block mt-0.5">
                    يمكنك استعراض المنيو، وسيعاد استقبال الطلبات تلقائياً فور انتهاء العداد
                  </span>
                </div>
              </div>
              <div className="text-center shrink-0 bg-black/25 px-3 py-1.5 rounded-2xl border border-amber-300/30 font-mono">
                <span className="text-[10px] text-amber-200 block font-sans">يعود بعد</span>
                <span className="text-sm sm:text-base font-black tracking-wider text-white">{formatCountdown(secondsLeft)}</span>
              </div>
            </div>
          )}

          {/* بانر الإغلاق العام */}
          {branch.operationalStatus === 'CLOSED' && (
            <div className="bg-rose-600 text-white p-4 rounded-3xl shadow-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-black/20 flex items-center justify-center shrink-0">
                <PowerOff className="w-5 h-5 text-rose-200" />
              </div>
              <div>
                <span className="font-black text-xs sm:text-sm block">المطعم مغلق حالياً حتى إشعار آخر</span>
                <span className="text-[11px] text-rose-100">لا يستقبل هذا الفرع طلبات جديدة في الوقت الحالي</span>
              </div>
            </div>
          )}

          {/* بانر انتهاء مواعيد العمل */}
          {branch.operationalStatus !== 'CLOSED' && !(branch.operationalStatus === 'BUSY' && secondsLeft > 0) && !isWithinWorkingHours && (
            <div className="bg-rose-600 text-white p-4 rounded-3xl shadow-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-black/20 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-rose-200" />
              </div>
              <div className="min-w-0">
                <span className="font-black text-xs sm:text-sm block">
                  المطعم مغلق حالياً لانتهاء مواعيد العمل الرسمية ({branch.openingTime || '08:00'} - {branch.closingTime || '22:00'})
                </span>
                <span className="text-[11px] text-rose-100 block mt-0.5">
                  يعود المطعم لاستقبال الطلبات في أوقات العمل المحددة ({formatWorkingDaysArabic(branch.workingDays)})
                </span>
              </div>
            </div>
          )}

          {/* أقسام المنيو وقوائم الأصناف والوجبات أو واجهة السوبر ماركت */}
          {isMarketMode ? (
            <MarketStorefrontView
              branch={branch}
              categories={categories}
              isBranchOpen={isBranchOpen}
              isOutOfDeliveryZone={isOutOfDeliveryZone}
              favItemIds={favItemIds}
              favoriteItemsInBranch={favoriteItemsInBranch}
              onToggleFavItem={handleToggleFavItem}
              onItemClick={handleItemSelection}
            />
          ) : displayedCategories.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-slate-200 shadow-sm">
              <UtensilsCrossed className="w-12 h-12 mx-auto mb-2 opacity-30 text-indigo-600" />
              <h4 className="text-sm font-bold text-slate-700">لا توجد أصناف متاحة حالياً في هذا القسم</h4>
              <p className="text-xs text-slate-500 mt-1">سيتم عرض الأصناف هنا فور إضافتها من إدارة المطعم</p>
            </div>
          ) : (
            <div id="menu-categories-top" className="space-y-6">
              {favoriteItemsInBranch.length > 0 && (
                <div
                  id="category-section-FAV"
                  data-category-id="FAV"
                  className="scroll-mt-24 sm:scroll-mt-28 bg-rose-50/50 p-3 rounded-3xl border border-rose-100"
                >
                  <CategoryCarousel
                    category={{ id: 'FAV', name: '❤️ وجباتي المفضلة في المطعم', items: favoriteItemsInBranch }}
                    isBranchOpen={isBranchOpen}
                    onItemClick={handleItemSelection}
                    favItemIds={favItemIds}
                    onToggleFavItem={handleToggleFavItem}
                    branchName={branch?.name}
                  />
                </div>
              )}

              {displayedCategories.map((category: any) => (
                <CategoryCarousel
                  key={category.id}
                  category={category}
                  isBranchOpen={isBranchOpen}
                  onItemClick={handleItemSelection}
                  favItemIds={favItemIds}
                  onToggleFavItem={handleToggleFavItem}
                  branchName={branch?.name}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};
