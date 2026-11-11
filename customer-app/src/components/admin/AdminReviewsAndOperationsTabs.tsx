import React from 'react';
import {
  Star,
  RefreshCw,
  Award,
  MessageSquare,
  ThumbsUp,
  TrendingUp,
  Search,
  Info,
  Store,
  MapPin,
  ChevronDown,
  Eye,
  Phone,
  User,
  Trash2,
  Truck,
  CheckCircle,
  Sparkles,
  ShoppingBag,
  Plus,
  RotateCw,
  Edit2,
  CreditCard,
  Send,
  Timer,
  Clock,
  ChefHat,
  Image as ImageIcon,
  Tag,
  Flame,
} from 'lucide-react';
import { getFullImageUrl } from '../../services/api';
import { cleanAddressText } from '../../services/campusLocations';

export const AdminReviewsAndOperationsTabs: React.FC<any> = ({
  activeTab,
  reviews,
  reviewsLoading,
  fetchReviewsData,
  reviewsStats,
  reviewRatingFilter,
  setReviewRatingFilter,
  reviewSearchQuery,
  setReviewSearchQuery,
  reviewBranchFilter,
  setReviewBranchFilter,
  branches,
  reviewOnlyWithText,
  setReviewOnlyWithText,
  filteredReviews,
  expandedReviewOrderId,
  setExpandedReviewOrderId,
  setSelectedOrderDetails,
  handleOpenStudentWallet,
  deletingReviewId,
  handleDeleteReview,
  drivers,
  driverSearch,
  setDriverSearch,
  driverScopeFilter,
  setDriverScopeFilter,
  handleOpenAddDriver,
  driversLoading,
  filteredDrivers,
  togglingDriverId,
  handleToggleDriverActive,
  handleOpenEditDriver,
  deletingDriverId,
  handleDeleteDriver,
  studentSearch,
  setStudentSearch,
  filteredStudents,
  handleTestSendShiftReport,
  testingShiftReport,
  shiftReportTestMsg,
  stats,
  setShowAddBannerModal,
  banners,
  handleToggleBanner,
  handleOpenEditBanner,
  handleDeleteBanner,
  setShowAddPromoModal,
  promos,
  students,
  handleTogglePromoStatus,
  handleOpenEditPromo,
  handleDeletePromo,
  fetchFlashDeals,
  handleOpenAddFlashDeal,
  flashDealsList,
  handleToggleFlashDeal,
  handleOpenEditFlashDeal,
  handleDeleteFlashDeal,
}) => {
  return (
    <>
      {/* Tab: Customer Reviews & Ratings */}
      {activeTab === 'REVIEWS' && (
        <div className="space-y-6">
          {/* Header with Title and Refresh */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 shadow-inner">
                <Star className="w-5 h-5 fill-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>تقييمات وآراء العملاء</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-mono">
                    {reviews.length} تقييم
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  متابعة آراء وملاحظات العملاء على الطلبات والوجبات، والتعامل السريع مع ملاحظات الفروع
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={reviewsLoading}
                onClick={fetchReviewsData}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                title="تحديث قائمة التقييمات"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reviewsLoading ? 'animate-spin text-purple-400' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          {/* Summary Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Card 1: Average Rating */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-2">
                <span>متوسط التقييم العام</span>
                <Award className="w-4 h-4 text-amber-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                  {reviewsStats.averageRating || (reviews.length > 0 ? (reviews.reduce((a: number, b: any) => a + (b.rating || 0), 0) / reviews.length).toFixed(1) : '5.0')}
                </span>
                <span className="text-xs text-slate-500 font-mono">/ 5.0</span>
              </div>
              <div className="mt-2 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => {
                  const avg = reviewsStats.averageRating || (reviews.length > 0 ? (reviews.reduce((a: number, b: any) => a + (b.rating || 0), 0) / reviews.length) : 5);
                  return (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${s <= Math.round(avg) ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`}
                    />
                  );
                })}
                <span className="text-[10px] text-amber-400 font-bold mr-1">
                  {(reviewsStats.averageRating || 5) >= 4.5 ? 'ممتاز جداً 🌟' : (reviewsStats.averageRating || 5) >= 3.5 ? 'جيد جداً 👍' : 'متوسط ⚠️'}
                </span>
              </div>
            </div>

            {/* Card 2: Total Reviews */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-2">
                <span>إجمالي التقييمات</span>
                <Star className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
                {reviewsStats.totalReviews || reviews.length}
              </div>
              <span className="text-[11px] text-slate-500 mt-2 block">
                طلب تم تقييمه من قِبل العملاء
              </span>
            </div>

            {/* Card 3: Reviews with Written Feedback */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-2">
                <span>آراء وملاحظات مكتوبة</span>
                <MessageSquare className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">
                {reviews.filter((r: any) => r.review && r.review.trim()).length}
              </div>
              <span className="text-[11px] text-slate-500 mt-2 block">
                تحتوي على تعليق نصي مفصل
              </span>
            </div>

            {/* Card 4: Positive Satisfaction Rate */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-2">
                <span>نسبة الرضا العالي</span>
                <ThumbsUp className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-black text-blue-400 font-mono">
                {reviews.length > 0
                  ? `${Math.round((reviews.filter((r: any) => (r.rating || 0) >= 4).length / reviews.length) * 100)}%`
                  : '100%'}
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${reviews.length > 0 ? (reviews.filter((r: any) => (r.rating || 0) >= 4).length / reviews.length) * 100 : 100}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Star Distribution Breakdown */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 pb-2 border-b border-slate-200">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                <span>توزيع النجوم (اضغط على أي تقييم للفلترة السريعة):</span>
              </span>
              {reviewRatingFilter !== 'ALL' && (
                <button
                  onClick={() => setReviewRatingFilter('ALL')}
                  className="text-[11px] text-purple-400 hover:text-purple-700 underline"
                >
                  إلغاء فلترة النجوم
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-1">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = reviews.filter((r: any) => r.rating === stars).length;
                const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                const isSelected = reviewRatingFilter === String(stars);

                return (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => setReviewRatingFilter(isSelected ? 'ALL' : String(stars))}
                    className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-purple-50 border-purple-500 text-purple-900 ring-1 ring-purple-400/30'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1">
                        <span className="font-mono font-black text-xs text-slate-900">{stars}</span>
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      </div>
                      <span className="text-[10px] font-mono text-slate-600 font-bold">{count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          stars >= 4 ? 'bg-amber-400' : stars === 3 ? 'bg-amber-600' : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Query */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
              <input
                type="text"
                placeholder="ابحث باسم العميل، الهاتف، رقم الطلب، أو كلمات في الرأي..."
                value={reviewSearchQuery}
                onChange={e => setReviewSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Branch Filter */}
            <div className="w-full md:w-52">
              <select
                value={reviewBranchFilter}
                onChange={e => setReviewBranchFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">جميع المطاعم والفروع ({branches.length})</option>
                {branches.map((b: any) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            {/* Rating Filter */}
            <div className="w-full md:w-44">
              <select
                value={reviewRatingFilter}
                onChange={e => setReviewRatingFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">جميع النجوم (الكل)</option>
                <option value="5">⭐⭐⭐⭐⭐ 5 نجوم (ممتاز)</option>
                <option value="4">⭐⭐⭐⭐ 4 نجوم (جيد جداً)</option>
                <option value="3">⭐⭐⭐ 3 نجوم (متوسط)</option>
                <option value="2">⭐⭐ 2 نجوم (غير راضٍ)</option>
                <option value="1">⭐ 1 نجمة (سيئ)</option>
                <option value="LOW">⚠️ تقييمات منخفضة (1-3 نجوم)</option>
              </select>
            </div>

            {/* Only With Written Text Toggle */}
            <button
              type="button"
              onClick={() => setReviewOnlyWithText((prev: boolean) => !prev)}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border shrink-0 ${
                reviewOnlyWithText
                  ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/20'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>تعليقات مكتوبة فقط</span>
            </button>
          </div>

          {/* Results count & Active filters reset */}
          {(reviewBranchFilter !== 'ALL' || reviewRatingFilter !== 'ALL' || reviewOnlyWithText || reviewSearchQuery.trim()) && (
            <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
              <span>
                تم العثور على <strong className="text-slate-900 font-mono">{filteredReviews.length}</strong> تقييم مطابق للفلترة
              </span>
              <button
                type="button"
                onClick={() => {
                  setReviewBranchFilter('ALL');
                  setReviewRatingFilter('ALL');
                  setReviewOnlyWithText(false);
                  setReviewSearchQuery('');
                }}
                className="text-purple-400 hover:text-purple-700 font-bold"
              >
                إعادة ضبط الفلاتر ↺
              </button>
            </div>
          )}

          {/* Reviews Grid */}
          {filteredReviews.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl p-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-amber-400/60">
                <Star className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">لا توجد تقييمات مطابقة</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                لم يتم العثور على أي تقييمات تطابق معايير البحث والفلترة المحددة حالياً.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {filteredReviews.map((review: any) => {
                const ratingNum = review.rating || 5;
                const isExpanded = expandedReviewOrderId === review.id;
                const customerName = review.customerName || review.user?.name || 'عميل';
                const customerPhone = review.customerPhone || review.user?.phone || '';
                const branchName = review.branch?.name || 'المطعم';

                return (
                  <div
                    key={review.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover:border-slate-200 transition-all shadow-sm space-y-3.5 flex flex-col justify-between"
                  >
                    {/* Section 1: Customer Profile & Rating Bar */}
                    <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                      <div className="flex items-start gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200/50 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {customerName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-900">{customerName}</span>
                            {review.user?.isBlocked && (
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                                محظور 🚫
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono text-slate-500 block">{customerPhone}</span>

                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {review.user?.walletBalance !== undefined && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                                محفظة: {Number(review.user.walletBalance).toFixed(2)} ج.م
                              </span>
                            )}
                            {(review.user?.loyaltyPoints !== undefined || review.pointsEarned > 0) && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/40">
                                نقاط: {review.user?.loyaltyPoints ?? review.pointsEarned} 🪙
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0 text-left">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= ratingNum ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-100'
                              }`}
                            />
                          ))}
                          <span className="font-mono font-black text-xs text-slate-900 mr-1">
                            {ratingNum}/5
                          </span>
                        </div>

                        <span
                          className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            ratingNum === 5
                              ? 'bg-emerald-50 text-emerald-400 border-emerald-200'
                              : ratingNum === 4
                              ? 'bg-teal-50 text-teal-400 border-teal-200'
                              : ratingNum === 3
                              ? 'bg-amber-50 text-amber-400 border-amber-200/60'
                              : ratingNum === 2
                              ? 'bg-orange-50 text-orange-400 border-orange-200'
                              : 'bg-rose-50 text-rose-400 border-rose-200'
                          }`}
                        >
                          {ratingNum === 5
                            ? 'ممتاز جداً 🌟'
                            : ratingNum === 4
                            ? 'جيد جداً 👍'
                            : ratingNum === 3
                            ? 'متوسط 😐'
                            : ratingNum === 2
                            ? 'غير راضٍ 👎'
                            : 'تجربة سيئة ⚠️'}
                        </span>

                        <span className="text-[10px] text-slate-500 font-mono mt-1">
                          {new Date(review.createdAt).toLocaleDateString('ar-EG', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Section 2: Review Text */}
                    {review.review && review.review.trim() ? (
                      <div className="bg-purple-50 border border-purple-200/40 rounded-xl p-3.5 space-y-1 relative">
                        <div className="flex items-center gap-1.5 text-purple-700 text-[11px] font-bold">
                          <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                          <span>رأي وتعليق العميل:</span>
                        </div>
                        <p className="text-slate-900 text-xs sm:text-sm font-bold leading-relaxed whitespace-pre-wrap pr-1">
                          "{review.review.trim()}"
                        </p>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-[11px] flex items-center gap-2">
                        <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>قيّم العميل الطلب بالنجوم فقط بدون كتابة تعليق نصي إضافي.</span>
                      </div>
                    )}

                    {/* Section 3: Evaluated Order Details */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-xs text-purple-400 font-mono">
                            #{review.orderNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <Store className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-xs font-black text-slate-900">{branchName}</span>
                            </div>
                            <span className="text-[10px] text-slate-500">
                              {review.orderType === 'DELIVERY' ? '🛵 توصيل للعنوان' : '🛍️ استلام من الفرع'}
                              {review.deliveryZoneName ? ` • ${review.deliveryZoneName}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="text-left">
                          <span className="text-xs font-mono font-black text-emerald-400 block">
                            {Number(review.total).toFixed(2)} ج.م
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {review.paymentMethod === 'CASH' && 'نقداً عند الاستلام'}
                            {review.paymentMethod === 'VODAFONE_CASH' && 'فودافون كاش'}
                            {review.paymentMethod === 'INSTAPAY' && 'انستاباي'}
                            {review.paymentMethod === 'CARD' && 'فيزا / بطاقة'}
                          </span>
                        </div>
                      </div>

                      {review.addressText && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                          <MapPin className="w-3 h-3 text-purple-400 shrink-0" />
                          <span className="truncate">{cleanAddressText(review.addressText)}</span>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setExpandedReviewOrderId(isExpanded ? null : review.id)}
                            className="text-[11px] font-bold text-purple-400 hover:text-purple-700 flex items-center gap-1 transition-colors"
                          >
                            <span>أصناف الوجبة ({review.items?.length || 0} صنف)</span>
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedOrderDetails(review)}
                            className="text-[11px] font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1"
                            title="عرض تفاصيل الطلب الكاملة في نافذة منبثقة"
                          >
                            <Eye className="w-3 h-3" />
                            <span>تفاصيل كاملة</span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-2 space-y-1.5 pt-2 border-t border-slate-200">
                            {review.items?.map((it: any) => (
                              <div
                                key={it.id}
                                className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-200"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-md bg-purple-50 text-purple-700 font-mono text-[10px] flex items-center justify-center font-bold">
                                    {it.quantity}x
                                  </span>
                                  <span className="font-bold text-slate-800">{it.itemName}</span>
                                  {it.sizeName && (
                                    <span className="text-[10px] text-slate-500">({it.sizeName})</span>
                                  )}
                                </div>
                                <span className="font-mono text-slate-600 text-[11px]">
                                  {Number(it.totalPrice).toFixed(2)} ج.م
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Section 4: Actions Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://wa.me/20${customerPhone.replace(/^0+/, '')}?text=${encodeURIComponent(
                            `مرحباً أستاذ ${customerName}، تتواصل معك إدارة منصة UniFood للتوصيل بخصوص تقييمك (${ratingNum}/5 نجوم) للطلب رقم #${review.orderNumber} من مطعم ${branchName}...`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all active:scale-95"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                          <span>تواصل واتساب</span>
                        </a>

                        <a
                          href={`tel:${customerPhone}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all"
                        >
                          <Phone className="w-3.5 h-3.5 text-slate-500" />
                          <span>اتصال</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            const st = review.user || {
                              id: review.userId,
                              name: customerName,
                              phone: customerPhone,
                              walletBalance: 0,
                              loyaltyPoints: 0,
                              restaurantNotes: '',
                              isBlocked: false
                            };
                            handleOpenStudentWallet(st);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-900/60 text-purple-700 border border-purple-200/40 rounded-xl text-xs font-bold transition-all"
                        >
                          <User className="w-3.5 h-3.5 text-purple-400" />
                          <span>ملف العميل</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={deletingReviewId === review.id}
                        onClick={() => handleDeleteReview(review.id)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                        title="حذف هذا التقييم من سجل الطلب"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DRIVERS: Delivery Fleet Management */}
      {activeTab === 'DRIVERS' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 block">إجمالي كباتن التوصيل</span>
                <span className="text-xl font-black text-slate-900">{drivers.length}</span>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 block">الكباتن النشطون</span>
                <span className="text-xl font-black text-emerald-400">
                  {drivers.filter((d: any) => d.isActive).length}
                </span>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 block">طيارون عامون لكل المطاعم</span>
                <span className="text-xl font-black text-purple-400">
                  {drivers.filter((d: any) => d.isAllBranches).length}
                </span>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 block">إجمالي طلبات التوصيل</span>
                <span className="text-xl font-black text-amber-400">
                  {drivers.reduce((acc: number, d: any) => acc + (d._count?.orders || 0), 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Header Toolbar: Search, Filters & Add Driver Button */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
                <input
                  type="text"
                  placeholder="ابحث باسم الطيار، رقم الهاتف، أو اسم الدخول..."
                  value={driverSearch}
                  onChange={e => setDriverSearch(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => setDriverScopeFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    driverScopeFilter === 'ALL'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  الكل ({drivers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDriverScopeFilter('GENERAL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    driverScopeFilter === 'GENERAL'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  🌐 طيار عام ({drivers.filter((d: any) => d.isAllBranches).length})
                </button>
                <button
                  type="button"
                  onClick={() => setDriverScopeFilter('SPECIFIC')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    driverScopeFilter === 'SPECIFIC'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  🏪 مطاعم محددة ({drivers.filter((d: any) => !d.isAllBranches).length})
                </button>
                <button
                  type="button"
                  onClick={() => setDriverScopeFilter('INACTIVE')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    driverScopeFilter === 'INACTIVE'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  🚫 معطل ({drivers.filter((d: any) => !d.isActive).length})
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenAddDriver}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/30 transition-all active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة كابتن توصيل جديد</span>
            </button>
          </div>

          {/* Drivers List / Cards */}
          {driversLoading ? (
            <div className="py-20 text-center text-slate-500 space-y-3">
              <RotateCw className="w-8 h-8 mx-auto animate-spin text-purple-400" />
              <p className="text-xs font-bold">جاري تحميل بيانات أسطول التوصيل...</p>
            </div>
          ) : filteredDrivers.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 border border-slate-200 rounded-3xl space-y-3">
              <Truck className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-sm font-black text-slate-600">لا يوجد كباتن توصيل مطابقين</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                لم يتم العثور على أي كباتن توصيل تطابق معايير البحث أو التصفية الحالية.
              </p>
              <button
                type="button"
                onClick={handleOpenAddDriver}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة أول كابتن توصيل الآن</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDrivers.map((driver: any) => (
                <div
                  key={driver.id}
                  className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-all space-y-4 shadow-sm hover:shadow-md ${
                    driver.isActive
                      ? 'border-slate-200 hover:border-purple-300'
                      : 'border-rose-200 bg-rose-50/20 opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0 shadow-2xs ${
                          driver.isAllBranches
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}>
                          <Truck className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-black text-slate-900 truncate">{driver.name}</h4>
                            <button
                              type="button"
                              disabled={togglingDriverId === driver.id}
                              onClick={() => handleToggleDriverActive(driver.id)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                                driver.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                              }`}
                            >
                              {togglingDriverId === driver.id ? '...' : (driver.isActive ? 'نشط' : 'معطل')}
                            </button>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 block truncate" dir="ltr">
                            @{driver.username}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${driver.phone}`}
                        className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-mono transition-colors"
                        title="اتصال هاتفي"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-500" />
                        <span>{driver.phone}</span>
                      </a>
                      <a
                        href={`https://wa.me/20${driver.phone.replace(/^0+/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs transition-colors"
                        title="محادثة واتساب"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        نطاق استلام الطلبات:
                      </span>
                      {driver.isAllBranches ? (
                        <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200/50 text-purple-700 text-xs font-bold flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse shrink-0" />
                          <span>🌐 طيار عام لجميع المطاعم والفروع</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                            <Store className="w-3.5 h-3.5 text-indigo-600" />
                            <span>مطاعم محددة ({driver.servedBranches?.length || 0}):</span>
                          </div>
                          <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto custom-scrollbar">
                            {driver.servedBranches && driver.servedBranches.length > 0 ? (
                              driver.servedBranches.map((b: any) => (
                                <span
                                  key={b.id}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold flex items-center gap-1"
                                >
                                  <span>🏪</span>
                                  <span>{b.name}</span>
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-slate-500">لا يوجد فروع مخصصة</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <span>إجمالي الطلبات المنجزة:</span>
                      <span className="font-mono font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        {driver._count?.orders ?? 0} طلب
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEditDriver(driver)}
                      className="flex-1 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors border border-slate-200"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-purple-600" />
                      <span>تعديل النطاق والبيانات</span>
                    </button>

                    <button
                      type="button"
                      disabled={deletingDriverId === driver.id}
                      onClick={() => handleDeleteDriver(driver.id, driver.name)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-transparent hover:border-rose-200"
                      title="حذف الكابتن نهائياً"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. Tab 3: Registered Students */}
      {activeTab === 'STUDENTS' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
            <input
              type="text"
              placeholder="ابحث باسم العميل أو رقم الهاتف..."
              value={studentSearch}
              onChange={e => setStudentSearch(e.target.value)}
              className="w-full pr-10 pl-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredStudents.map((student: any) => (
              <div
                key={student.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                  student.isBlocked
                    ? 'bg-rose-50/50 border-rose-200'
                    : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-black border border-purple-200 shrink-0">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-bold text-slate-900 text-sm">{student.name}</h4>
                        {student.isVerified ? (
                          <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                            ✓ مفعل
                          </span>
                        ) : (
                          <span className="text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200/60 px-2 py-0.5 rounded-full animate-pulse">
                            ⏳ غير مفعل
                          </span>
                        )}
                        {student.isBlocked && (
                          <span className="text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full">
                            🚫 موقوف
                          </span>
                        )}
                      </div>
                      <a href={`tel:${student.phone}`} className="font-mono text-xs text-purple-400 hover:text-purple-700 hover:underline block">
                        📞 {student.phone}
                      </a>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                          student.branch?.name
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {student.branch?.name ? `🏪 ${student.branch.name}` : '🌐 حساب عام'}
                        </span>
                        <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-mono">
                          المحفظة: {(student.walletBalance ?? 0).toFixed(0)} ج.م
                        </span>
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/60 px-2 py-0.5 rounded-full font-mono">
                          ★ {student.loyaltyPoints ?? 0} نقطة
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      onClick={() => handleOpenStudentWallet(student)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-purple-50 hover:bg-purple-900 text-purple-700 border border-purple-200/70 rounded-xl text-[10px] font-black transition-all active:scale-95"
                      title="إدارة المحفظة والملاحظات وحالة الحساب"
                    >
                      <CreditCard className="w-3 h-3" />
                      <span>إدارة الحساب</span>
                    </button>
                    <div className="text-center px-2.5 py-1 bg-slate-50 rounded-lg border border-slate-200 font-mono w-full">
                      <span className="text-[10px] text-purple-400 font-black">{student._count?.orders ?? 0} </span>
                      <span className="text-[9px] text-slate-500 font-sans">طلبات</span>
                    </div>
                  </div>
                </div>

                {student.restaurantNotes && (
                  <div className="p-2 bg-purple-50 border border-purple-200/50 rounded-xl text-[11px] text-purple-700">
                    <span className="font-black text-purple-400">📌 ملاحظة: </span>
                    <span>{student.restaurantNotes}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Tab 4: Analytics & Financial breakdown */}
      {activeTab === 'ANALYTICS' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>التقارير المالية ومؤشرات الأداء العام</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                إحصائيات تفصيلية لحجم المبيعات وطرق الدفع وسرعة توصيل المطاعم
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleTestSendShiftReport('ALL')}
                disabled={testingShiftReport}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-50"
                title="إرسال التقرير المالي الشامل لكافة فروع اليوم إلى الواتساب"
              >
                {testingShiftReport ? (
                  <>
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري إرسال التقرير...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال التقرير المالي للواتساب 📲</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {shiftReportTestMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{shiftReportTestMsg}</span>
            </div>
          )}

          {/* Kitchen & Delivery Timings SLA Analytics */}
          <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="font-black text-sm text-slate-900 flex items-center gap-2">
                <Timer className="w-4 h-4 text-amber-400" />
                <span>مؤشرات سرعة إنجاز الطلبات والمطابخ (Kitchen & Delivery SLAs)</span>
              </h4>
              <span className="text-[10px] text-slate-500 font-mono">متوسطات الأداء التشغيلي</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>سرعة قبول الطلب</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono text-slate-900">
                    {stats?.timingStats?.avgAcceptanceMins ?? 0}
                  </span>
                  <span className="text-[11px] text-slate-500">دقيقة</span>
                </div>
                <p className="text-[10px] text-slate-500">متوسط استجابة المطعم لبدء التنفيذ</p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-blue-400 text-xs font-bold">
                  <ChefHat className="w-3.5 h-3.5" />
                  <span>وقت تجهيز الوجبة</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono text-slate-900">
                    {stats?.timingStats?.avgPrepMins ?? 0}
                  </span>
                  <span className="text-[11px] text-slate-500">دقيقة</span>
                </div>
                <p className="text-[10px] text-slate-500">متوسط وقت الطهي والإعداد بالمطبخ</p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-purple-400 text-xs font-bold">
                  <Truck className="w-3.5 h-3.5" />
                  <span>وقت التوصيل / التسليم</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono text-slate-900">
                    {stats?.timingStats?.avgDeliveryMins ?? 0}
                  </span>
                  <span className="text-[11px] text-slate-500">دقيقة</span>
                </div>
                <p className="text-[10px] text-slate-500">متوسط وقت التوصيل</p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>دورة الطلب الكاملة</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black font-mono text-slate-900">
                    {stats?.timingStats?.avgTotalMins ?? 0}
                  </span>
                  <span className="text-[11px] text-slate-500">دقيقة</span>
                </div>
                <p className="text-[10px] text-slate-500">من إرسال العميل حتى الاستلام</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Payment Methods Breakdown */}
            <div className="p-5 bg-white border border-slate-200 rounded-2xl">
              <h4 className="font-black text-sm text-slate-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-purple-400" />
                <span>توزيع المبيعات المكتملة حسب طرق الدفع</span>
              </h4>
              <div className="space-y-3">
                {stats?.paymentMethods && stats.paymentMethods.length > 0 ? (
                  stats.paymentMethods.map((pm: any) => {
                    const methodNames: any = {
                      CASH: 'كاش عند الاستلام',
                      VODAFONE_CASH: 'فودافون كاش',
                      INSTAPAY: 'إنستاباي',
                      CARD: 'بطاقات دفع',
                    };
                    return (
                      <div key={pm.paymentMethod} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <span className="font-bold text-xs text-slate-600">
                          {methodNames[pm.paymentMethod] || pm.paymentMethod}
                        </span>
                        <div className="text-left font-mono">
                          <span className="font-black text-sm text-slate-900">{pm._sum.total || 0} ج.م</span>
                          <span className="block text-[10px] text-slate-500">({pm._count.id} طلب)</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500">لا توجد عمليات مكتملة حتى الآن لتحليل طرق الدفع</p>
                )}
              </div>
            </div>

            {/* Top Branches Performance */}
            <div className="p-5 bg-white border border-slate-200 rounded-2xl">
              <h4 className="font-black text-sm text-slate-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>الفروع الأكثر طلباً على المنصة</span>
              </h4>
              <div className="space-y-3">
                {stats?.branchPerformance && stats.branchPerformance.length > 0 ? (
                  stats.branchPerformance.map((bp: any, idx: number) => (
                    <div key={bp.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-50 text-purple-700 text-xs font-black flex items-center justify-center font-mono">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-xs text-slate-800">{bp.name}</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-purple-400">
                        {bp._count.orders} طلب
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">لا توجد بيانات متاحة حالياً</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Tab 5: Banners Management */}
      {activeTab === 'BANNERS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">الإعلانات والبانرات الترويجية</h3>
              <p className="text-xs text-slate-500">تظهر في الصفحة الرئيسية لتطبيق العملاء للترويج للعروض والشراكات</p>
            </div>

            <button
              onClick={() => setShowAddBannerModal(true)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة بانر إعلاني جديد</span>
            </button>
          </div>

          {banners.length === 0 ? (
            <div className="p-12 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
              <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-30 text-purple-400" />
              <p className="text-xs font-bold text-slate-600">لا توجد إعلانات نشطة حالياً</p>
              <p className="text-[11px] text-slate-500 mt-1">اضغط على زر إضافة بانر لإنشاء أول إعلان يظهر للعملاء</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {banners.map((b: any) => (
                <div key={b.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-lg flex flex-col justify-between">
                  <div>
                    {b.imageUrl ? (
                      <div className="h-36 w-full overflow-hidden bg-slate-50 relative">
                        <img
                          src={getFullImageUrl(b.imageUrl)}
                          alt={b.title}
                          className="w-full h-full object-cover"
                        />
                        {b.badgeText && (
                          <span className="absolute top-2 right-2 text-[10px] font-black bg-purple-600/90 text-white px-2.5 py-0.5 rounded-full shadow">
                            {b.badgeText}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="h-28 w-full bg-gradient-to-r from-purple-800 to-indigo-800 flex items-center justify-center p-4 relative">
                        {b.badgeText && (
                          <span className="absolute top-2 right-2 text-[10px] font-black bg-white/20 text-white px-2.5 py-0.5 rounded-full">
                            {b.badgeText}
                          </span>
                        )}
                        <span className="text-2xl font-black text-white/50">UniFood Ads</span>
                      </div>
                    )}

                    <div className="p-4 space-y-1">
                      <h4 className="font-black text-sm text-slate-900">{b.title}</h4>
                      {b.subtitle && <p className="text-xs text-slate-500">{b.subtitle}</p>}
                      {b.linkUrl && (
                        <p className="text-[10px] text-purple-600 font-mono truncate pt-1" dir="ltr">
                          🔗 {b.linkUrl}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-4 pt-2 border-t border-slate-200 flex items-center justify-between">
                    <button
                      onClick={() => handleToggleBanner(b.id, b.isActive)}
                      className={`text-[10px] font-black px-2.5 py-1 rounded-full border transition-all ${
                        b.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {b.isActive ? 'مفعل ويظهر للعملاء' : 'معطل ومخفي'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditBanner(b)}
                        className="p-1.5 text-slate-500 hover:text-purple-700 hover:bg-purple-50/50 rounded-lg transition-colors"
                        title="تعديل البانر"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteBanner(b.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-50 rounded-lg transition-colors"
                        title="حذف البانر"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. Tab 6: Promo Codes Management */}
      {activeTab === 'PROMOS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">كوبونات وأكواد الخصم</h3>
              <p className="text-xs text-slate-500">إنشاء وتعديل أكواد الخصم مع تحديد الحد الأقصى لعدد مرات الاستخدام</p>
            </div>

            <button
              onClick={() => setShowAddPromoModal(true)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>إنشاء كوبون جديد</span>
            </button>
          </div>

          {promos.length === 0 ? (
            <div className="p-12 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
              <Tag className="w-12 h-12 mx-auto mb-2 opacity-30 text-purple-400" />
              <p className="text-xs font-bold text-slate-600">لا توجد كوبونات خصم حالياً</p>
              <p className="text-[11px] text-slate-500 mt-1">اضغط على زر إنشاء كوبون جديد لإنشاء كود خصم للعملاء</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {promos.map((p: any) => {
                const isExhausted = p.maxUses && (p.usedCount || 0) >= p.maxUses;
                const boundStudent = p.assignedUserId ? students.find((s: any) => s.id === p.assignedUserId) : null;
                const hasBoundCustomer = Boolean(p.assignedUserId || p.assignedUserPhone);
                const boundLabel = [
                  p.assignedUserName || boundStudent?.name,
                  p.assignedUserPhone || boundStudent?.phone,
                ].filter(Boolean).join(' • ');

                return (
                  <div key={p.id} className="p-4 bg-white border border-slate-200 rounded-2xl flex items-start justify-between shadow-lg gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-black text-base text-purple-700 tracking-wider bg-purple-50 px-2.5 py-0.5 rounded-lg border border-purple-200">
                          {p.code}
                        </span>
                        <button
                          onClick={() => handleTogglePromoStatus(p.id, p.isActive !== false)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${
                            p.isActive !== false && !isExhausted
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              : 'text-rose-600 bg-rose-50 border-rose-200'
                          }`}
                        >
                          {isExhausted ? 'مكتمل العدد' : p.isActive !== false ? 'نشط' : 'معطل'}
                        </button>
                        {p.autoApply && (
                          <span className="text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full font-black">
                            ⚡ تطبيق تلقائي بالدفع
                          </span>
                        )}
                        {p.oncePerUser && (
                          <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-full font-bold">
                            مرة واحدة للعميل
                          </span>
                        )}
                        {p.showInDeals === false ? (
                          <span className="text-[10px] text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full font-bold">
                            🔒 مخفي من العروض
                          </span>
                        ) : (
                          <span className="text-[10px] text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full font-bold">
                            🎟️ يظهر في العروض
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-800 font-bold">
                        قيمة الخصم: {p.value} {p.discountType === 'PERCENT' || p.discountType === 'PERCENTAGE' ? '%' : 'ج.م'}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono flex-wrap">
                        <span>
                          الاستخدام: <strong className="text-slate-900">{p.usedCount ?? 0}</strong> / {p.maxUses ? p.maxUses : '∞ غير محدود'}
                        </span>
                        {p.minOrder > 0 && (
                          <span>• حد أدنى: {p.minOrder} ج.م</span>
                        )}
                      </div>

                      {hasBoundCustomer && (
                        <div className="flex items-center gap-1.5 text-[11px] text-rose-800 bg-rose-50 border border-rose-200/80 px-2.5 py-1 rounded-lg w-fit mt-1 font-bold">
                          <span>👤</span>
                          <span>مخصص حصرياً لـ: {boundLabel || 'عميل محدد'}</span>
                        </div>
                      )}

                      {(() => {
                        let branchNames: string[] = [];
                        if (p.applicableBranchIds) {
                          try {
                            const ids: string[] = typeof p.applicableBranchIds === 'string' ? JSON.parse(p.applicableBranchIds) : p.applicableBranchIds;
                            if (Array.isArray(ids) && ids.length > 0) {
                              branchNames = ids.map((id: string) => branches.find((b: any) => b.id === id)?.name || id);
                            }
                          } catch {
                            branchNames = String(p.applicableBranchIds).split(',').map(s => s.trim()).filter(Boolean);
                          }
                        }
                        if (branchNames.length > 0) {
                          return (
                            <div className="flex items-center gap-1.5 text-[11px] text-purple-700 bg-purple-50 border border-purple-200/50 px-2 py-0.5 rounded-lg w-fit mt-1">
                              <span>🏪</span>
                              <span className="font-medium">مخصص لـ: {branchNames.join('، ')}</span>
                            </div>
                          );
                        }
                        return (
                          <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-lg w-fit mt-1">
                            <span>🌐</span>
                            <span className="font-medium">متاح لكافة الفروع والمطاعم</span>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleOpenEditPromo(p)}
                        className="p-2 text-slate-500 hover:text-purple-700 hover:bg-purple-50/50 rounded-xl transition-colors"
                        title="تعديل الكوبون"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeletePromo(p.id)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-50 rounded-xl transition-colors"
                        title="حذف الكوبون"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Flash Deals Tab */}
      {activeTab === 'FLASH_DEALS' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-rose-50 via-white to-amber-50 border border-rose-200/40 rounded-3xl p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-black mb-2">
                  <Flame className="w-3.5 h-3.5 animate-pulse text-rose-500" />
                  <span>عروض البريك الموقوتة والصفقات السريعة</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">إدارة عروض الفلاش (Flash Deals)</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
                  أنشئ عروضاً مؤقتة مع عداد تنازلي مباشر يظهر لجميع العملاء أعلى واجهة التطبيق. يمكنك ربط العرض بفرع وصنف معين أو كود خصم، وتحديد عدد الوجبات ووقت الانتهاء.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={fetchFlashDeals}
                  className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl border border-slate-200 transition-colors"
                  title="تحديث القائمة"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleOpenAddFlashDeal}
                  className="px-5 py-3 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-rose-600/30 transition-all flex items-center gap-2 active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة عرض فلاش جديد</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-200">
              <div className="bg-slate-100 rounded-2xl p-3.5 border border-slate-200">
                <span className="text-[11px] text-slate-500 font-bold block">إجمالي العروض</span>
                <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">{flashDealsList.length}</span>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-3.5 border border-emerald-200/40">
                <span className="text-[11px] text-emerald-400 font-bold block">العروض النشطة</span>
                <span className="text-xl font-black text-emerald-700 font-mono mt-0.5 block">
                  {flashDealsList.filter((d: any) => d.isActive && (!d.expiresAt || new Date(d.expiresAt).getTime() > Date.now())).length}
                </span>
              </div>
              <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-200/40">
                <span className="text-[11px] text-amber-400 font-bold block">المنتهية أو المغلقة</span>
                <span className="text-xl font-black text-amber-800 font-mono mt-0.5 block">
                  {flashDealsList.filter((d: any) => !d.isActive || (d.expiresAt && new Date(d.expiresAt).getTime() <= Date.now())).length}
                </span>
              </div>
              <div className="bg-purple-50 rounded-2xl p-3.5 border border-purple-200/40">
                <span className="text-[11px] text-purple-700 font-bold block">إجمالي الطلبات المباعة</span>
                <span className="text-xl font-black text-purple-700 font-mono mt-0.5 block">
                  {flashDealsList.reduce((acc: number, d: any) => acc + (d.soldQuantity || 0), 0)}
                </span>
              </div>
            </div>
          </div>

          {flashDealsList.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto text-2xl border border-rose-500/20">
                🔥
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">لا توجد عروض فلاش مضافة حتى الآن</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  أنشئ أول عرض فلاش موقوت مع عد تنازلي لجذب العملاء وزيادة المبيعات والعروض الخاصة!
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddFlashDeal}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black shadow-lg shadow-rose-600/30 transition-all inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>إنشاء أول عرض فلاش</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {flashDealsList.map((deal: any) => {
                const isExpired = deal.expiresAt ? new Date(deal.expiresAt).getTime() <= Date.now() : false;
                const branch = branches.find((b: any) => b.id === deal.branchId);
                const discountPct = deal.discountPercent || (
                  deal.originalPrice && deal.discountPrice
                    ? Math.round(((deal.originalPrice - deal.discountPrice) / deal.originalPrice) * 100)
                    : null
                );

                return (
                  <div
                    key={deal.id}
                    className={`relative bg-white border rounded-3xl p-5 flex flex-col justify-between transition-all group overflow-hidden shadow-sm hover:shadow-md ${
                      !deal.isActive || isExpired
                        ? 'border-slate-200 opacity-75'
                        : 'border-slate-200 hover:border-rose-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                          <Flame className="w-3 h-3 text-rose-500" />
                          <span>{deal.badgeText || 'عرض البريك 🔥'}</span>
                        </span>

                        <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          {deal.dealType === 'COMBO' ? 'وجبة / كومبو' : deal.dealType === 'PROMO' ? 'كود خصم' : 'عرض مخصص'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFlashDeal(deal.id)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-colors flex items-center gap-1 shrink-0 ${
                          deal.isActive && !isExpired
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                        title={deal.isActive ? 'العرض مفعل - اضغط للتعطيل' : 'العرض معطل - اضغط للتفعيل'}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${deal.isActive && !isExpired ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                        <span>{deal.isActive && !isExpired ? 'نشط' : isExpired ? 'منتهي' : 'معطل'}</span>
                      </button>
                    </div>

                    <div className="flex items-start gap-3 mb-4">
                      {deal.imageUrl ? (
                        <img
                          src={getFullImageUrl(deal.imageUrl)}
                          alt={deal.title}
                          className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-200 bg-slate-100"
                          onError={e => { (e.currentTarget as any).src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=120'; }}
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-50 to-slate-100 border border-rose-200/30 flex items-center justify-center text-2xl shrink-0">
                          🍔
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-black text-slate-900 truncate" title={deal.title}>{deal.title}</h4>
                        {deal.subtitle && (
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{deal.subtitle}</p>
                        )}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-600 mt-1">
                          <Store className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <span className="truncate">{branch ? branch.name : 'كافة المطاعم'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 mb-3 space-y-2">
                      {deal.discountPrice ? (
                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline gap-2">
                            <span className="text-base font-black text-rose-600 font-mono">{deal.discountPrice} ج.م</span>
                            {deal.originalPrice && (
                              <span className="text-xs text-slate-500 line-through font-mono">{deal.originalPrice} ج.م</span>
                            )}
                          </div>
                          {discountPct && (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                              خصم {discountPct}%
                            </span>
                          )}
                        </div>
                      ) : deal.promoCode ? (
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-500 font-bold">كود الخصم:</span>
                          <span className="px-2 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 font-mono font-black text-xs tracking-wider">
                            {deal.promoCode}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-amber-800 font-bold">عرض خاص وموقوت</span>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-200">
                        <div className="flex items-center gap-1">
                          <Timer className="w-3 h-3 text-amber-600 shrink-0" />
                          <span>ينتهي:</span>
                        </div>
                        <span className={`font-mono font-bold ${isExpired ? 'text-rose-600' : 'text-slate-700'}`}>
                          {deal.expiresAt ? new Date(deal.expiresAt).toLocaleString('ar-EG', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'مستمر'}
                        </span>
                      </div>

                      {deal.maxQuantity && (
                        <div className="space-y-1 pt-1 border-t border-slate-200">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-slate-500 font-bold">الكمية المباعة:</span>
                            <span className="text-slate-600 font-mono font-black">{deal.soldQuantity || 0} من {deal.maxQuantity}</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full"
                              style={{ width: `${Math.min(100, Math.round(((deal.soldQuantity || 0) / deal.maxQuantity) * 100))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {deal.createdAt ? new Date(deal.createdAt).toLocaleDateString('ar-EG') : ''}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditFlashDeal(deal)}
                          className="p-2 text-slate-500 hover:text-purple-700 hover:bg-purple-50 rounded-xl transition-colors border border-transparent hover:border-purple-200"
                          title="تعديل العرض"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFlashDeal(deal.id)}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-transparent hover:border-rose-200"
                          title="حذف العرض"
                        >
                          <Trash2 className="w-4 h-4" />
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
    </>
  );
};
