import React from 'react';
import {
  Store,
  ExternalLink,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Star,
  Sliders,
  Flame,
  Award,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  TrendingUp,
} from 'lucide-react';
import { getFullImageUrl } from '../../services/api';

interface BranchOverviewTabProps {
  branch: any;
  stats: any;
  flashDeals: any[];
  spinWheelEnabled: boolean;
  pendingOrdersCount: number;
  orders: any[];
  customers: any[];
  reviews: any[];
  categories: any[];
  onToggleOperationalStatus: (status: 'OPEN' | 'BUSY' | 'CLOSED') => void;
  onSelectTab: (tab: any) => void;
}

export const BranchOverviewTab: React.FC<BranchOverviewTabProps> = ({
  branch,
  stats,
  flashDeals,
  spinWheelEnabled,
  pendingOrdersCount,
  orders,
  customers,
  reviews,
  categories,
  onToggleOperationalStatus,
  onSelectTab,
}) => {
  return (
    <div className="space-y-6">
      {/* 1. Header Executive Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden border border-purple-500/20">
        <div className="absolute -left-12 -top-12 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-1 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
              {branch?.logoUrl ? (
                <img
                  src={getFullImageUrl(branch.logoUrl)}
                  alt={branch.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <Store className="w-8 h-8 text-white" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black">
                  {branch?.name || 'لوحة تحكم المتجر'}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                    branch?.operationalStatus === 'OPEN' || branch?.isOpen !== false
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : branch?.operationalStatus === 'BUSY'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  }`}
                >
                  {branch?.operationalStatus === 'OPEN' || branch?.isOpen !== false
                    ? '🟢 متاح لاستقبال الطلبات'
                    : branch?.operationalStatus === 'BUSY'
                      ? '🟡 في وضع ضغط عمل'
                      : '🔴 المتجر مغلق حالياً'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-purple-200 mt-1 flex-wrap">
                <span>رابط المتجر المباشر:</span>
                <a
                  href={`/${branch?.slug || branch?.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-white font-bold underline hover:text-purple-300 flex items-center gap-1"
                >
                  <span>unifood.store/{branch?.slug || branch?.id}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Instant Operational Status Switcher */}
          <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 w-full sm:w-auto justify-between sm:justify-start">
            <span className="text-[11px] text-white/60 font-bold px-2 hidden sm:inline">
              الحالة التشغيلية:
            </span>
            <button
              type="button"
              onClick={() => onToggleOperationalStatus('OPEN')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                (branch?.operationalStatus === 'OPEN' || branch?.isOpen !== false) &&
                branch?.operationalStatus !== 'BUSY'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              مفتوح
            </button>
            <button
              type="button"
              onClick={() => onToggleOperationalStatus('BUSY')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                branch?.operationalStatus === 'BUSY'
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              مشغول
            </button>
            <button
              type="button"
              onClick={() => onToggleOperationalStatus('CLOSED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                branch?.operationalStatus === 'CLOSED' || branch?.isOpen === false
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              مغلق
            </button>
          </div>
        </div>
      </div>

      {/* 1.5 Read-Only Store Subscription Status Card */}
      {(() => {
        const subStatus = branch?.subscriptionStatus;
        const plan = branch?.subscriptionPlan || 'FREE';
        const planNames: Record<string, string> = {
          FREE: 'تجريبي / مجاني',
          MONTHLY: 'باقة شهرية',
          QUARTERLY: 'باقة ربع سنوية',
          YEARLY: 'باقة سنوية',
          COMMISSION: 'نظام العمولة',
          CUSTOM: 'باقة مخصصة',
        };
        const expiresAt = branch?.subscriptionExpiresAt ? new Date(branch.subscriptionExpiresAt) : null;
        const status = subStatus?.status || (expiresAt ? (expiresAt.getTime() <= Date.now() ? 'EXPIRED' : 'ACTIVE') : 'UNLIMITED');
        const daysLeft = subStatus?.daysRemaining;
        const isWarn = status === 'EXPIRING_SOON' || status === 'EXPIRED';

        return (
          <div
            className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
              status === 'EXPIRED'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : status === 'EXPIRING_SOON'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  status === 'EXPIRED'
                    ? 'bg-rose-100 text-rose-700'
                    : status === 'EXPIRING_SOON'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-purple-50 text-purple-700'
                }`}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black flex items-center gap-2 flex-wrap">
                  <span>اشتراك المتجر: {planNames[plan] || plan}</span>
                  {status === 'UNLIMITED' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200">
                      مفتوح بدون تاريخ انتهاء
                    </span>
                  )}
                  {status === 'ACTIVE' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200">
                      ساري • متبقي {daysLeft} يوم
                    </span>
                  )}
                  {status === 'EXPIRING_SOON' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-200 text-amber-950 font-black animate-pulse">
                      ⚠️ قرب الانتهاء • متبقي {daysLeft} {daysLeft === 1 ? 'يوم' : 'أيام'}
                    </span>
                  )}
                  {status === 'EXPIRED' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-200 text-rose-950 font-black">
                      ⛔ منتهي — يرجى التواصل للتجديد
                    </span>
                  )}
                  {Number(branch?.commissionRate || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-50 text-indigo-800 border border-indigo-200">
                      عمولة المنصة: {branch.commissionRate}%
                    </span>
                  )}
                </div>
                <p className={`text-[11px] mt-0.5 ${isWarn ? 'font-bold' : 'text-slate-500'}`}>
                  {expiresAt
                    ? `تاريخ الانتهاء: ${expiresAt.toLocaleDateString('ar-EG')} • ${branch?.subscriptionAutoSuspend !== false ? 'يتم إرسال تنبيه قبل التجديد بـ 3 أيام وتعليق تلقائي عند الانتهاء' : 'بدون إيقاف تلقائي'}`
                    : 'الحساب مفعّل على نظام المنصة دون مدة انتهاء محددة'}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Key Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold">إجمالي المبيعات</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-emerald-600">
            {stats?.totalRevenue ?? 0} <span className="text-xs font-normal">ج.م</span>
          </div>
          <span className="text-[11px] text-slate-500 block">
            اليوم: {stats?.todayRevenue ?? 0} ج.م
          </span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold">الطلبات المكتملة</span>
            <CheckCircle2 className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-purple-700">
            {stats?.completedOrdersCount ?? 0} <span className="text-xs font-normal">طلب</span>
          </div>
          <span className="text-[11px] text-slate-500 block">
            اليوم: {stats?.todayCompletedCount ?? 0} مكتمل
          </span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold">الطلبات الملغاة</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-rose-600">
            {stats?.cancelledOrdersCount ?? 0} <span className="text-xs font-normal">طلب</span>
          </div>
          <span className="text-[11px] text-rose-500 font-bold block">
            نسبة الإلغاء: {stats?.cancellationRate ?? 0}%
          </span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold">التقييم العام</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-amber-500">
            {stats?.averageRating ?? 5.0} <span className="text-xs font-normal">/ 5</span>
          </div>
          <span className="text-[11px] text-slate-500 block">
            {stats?.totalReviewsCount ?? 0} تقييم مسجل
          </span>
        </div>
      </div>

      {/* 3. Executive Control Cards Grid (8 Core Management Pillars) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-purple-600" />
            <span>خصائص وأقسام إدارة المتجر</span>
          </h3>
          <span className="text-xs text-slate-500">تحكم كامل ومباشر في جميع وظائف المطعم</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Deals & Offers */}
          <div
            onClick={() => onSelectTab('DEALS')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-purple-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-purple-50 text-purple-700 rounded-2xl group-hover:scale-110 transition-transform">
                <Flame className="w-6 h-6 text-purple-600" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800">
                {flashDeals.filter((d) => d.isActive).length} عرض نشط
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-purple-700 transition-colors">
                العروض والتخفيضات (Flash Deals)
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                إنشاء وتعديل العروض الترويجية وخصومات البريك وتحديد الكميات وصلاحية كل عرض.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-purple-700 flex items-center gap-1">
              <span>إدارة العروض الآن</span>
              <span>←</span>
            </div>
          </div>

          {/* 2. Spin The Wheel */}
          <div
            onClick={() => onSelectTab('WHEEL')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-amber-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-amber-50 text-amber-700 rounded-2xl group-hover:scale-110 transition-transform">
                <Award className="w-6 h-6 text-amber-600" />
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  spinWheelEnabled
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {spinWheelEnabled ? 'مفعلة بالمتجر' : 'متوقفة'}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                عجلة الحظ ومكافآت المتجر
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                تحديد نسب الجوائز والخصومات والوجبات الهدية وصلاحية الكوبونات التي يربحها العميل.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-amber-700 flex items-center gap-1">
              <span>تعديل جوائز العجلة</span>
              <span>←</span>
            </div>
          </div>

          {/* 3. Orders History & Statuses */}
          <div
            onClick={() => onSelectTab('ORDERS')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-blue-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl group-hover:scale-110 transition-transform">
                <ShoppingBag className="w-6 h-6 text-blue-600" />
              </div>
              {pendingOrdersCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                  {pendingOrdersCount} طلب جديد
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800">
                  {orders.length} طلب إجمالي
                </span>
              )}
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-blue-700 transition-colors">
                سجل الطلبات والتحكم فيها
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                استعراض الطلبات الناجحة، الملغاة وأسبابها، والطلبات الجارية وتفاصيل الفاتورة والعميل.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-blue-700 flex items-center gap-1">
              <span>فتح سجل الأوردرات</span>
              <span>←</span>
            </div>
          </div>

          {/* 4. Blocked & CRM Customers */}
          <div
            onClick={() => onSelectTab('CUSTOMERS')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-rose-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-rose-50 text-rose-700 rounded-2xl group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-rose-600" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">
                {customers.filter((c) => c.isBlocked).length} محظور
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-rose-700 transition-colors">
                العملاء والعملاء المحظورون
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                سجل العملاء وإجمالي مشترياتهم، حظر العملاء المسيئين، وكتابة ملاحظات CRM خاصة بالفرع.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-rose-700 flex items-center gap-1">
              <span>إدارة العملاء والحظر</span>
              <span>←</span>
            </div>
          </div>

          {/* 5. Reviews & Complaints */}
          <div
            onClick={() => onSelectTab('REVIEWS')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-amber-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-amber-50 text-amber-700 rounded-2xl group-hover:scale-110 transition-transform">
                <Star className="w-6 h-6 text-amber-500" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                {reviews.length} تقييم
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                التقييمات وشكاوى العملاء
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                متابعة آراء العملاء في الوجبات، التقييمات بالنجوم، وحل أي بلاغ أو شكوى دعم فني.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-amber-700 flex items-center gap-1">
              <span>عرض التقييمات والشكاوى</span>
              <span>←</span>
            </div>
          </div>

          {/* 6. Menu & Items */}
          <div
            onClick={() => onSelectTab('MENU')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-emerald-50 text-emerald-700 rounded-2xl group-hover:scale-110 transition-transform">
                <UtensilsCrossed className="w-6 h-6 text-emerald-600" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                {categories.reduce((acc, c) => acc + (c.items?.length || 0), 0)} صنف
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-700 transition-colors">
                المنيو والأقسام والأصناف
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                إضافة وتعديل الوجبات والأسعار، وإيقاف أو تشغيل أي صنف فوراً عند نفاد الكمية.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-emerald-700 flex items-center gap-1">
              <span>تعديل المنيو والأصناف</span>
              <span>←</span>
            </div>
          </div>

          {/* 7. Finance & Sales */}
          <div
            onClick={() => onSelectTab('FINANCE')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-indigo-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-indigo-50 text-indigo-700 rounded-2xl group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6 text-indigo-600" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800">
                تقارير مالية
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-indigo-700 transition-colors">
                التقارير والمبيعات والأرباح
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                تحليل المبيعات اليومية والشهرية، الإيرادات النقدية والإلكترونية، ومتوسط قيمة الفاتورة.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-indigo-700 flex items-center gap-1">
              <span>فتح التقارير المالية</span>
              <span>←</span>
            </div>
          </div>

          {/* 8. Store Settings */}
          <div
            onClick={() => onSelectTab('SETTINGS')}
            className="bg-white p-4 rounded-3xl border border-slate-200 hover:border-slate-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 bg-slate-100 text-slate-700 rounded-2xl group-hover:scale-110 transition-transform">
                <Store className="w-6 h-6 text-slate-700" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-200 text-slate-800">
                إعدادات الفرع
              </span>
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-slate-700 transition-colors">
                بيانات وإعدادات الفرع
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                اللوجو، اسم المطعم، الهاتف، مواعيد العمل، رسوم التوصيل، ومناطق التوصيل وطرق الدفع.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1">
              <span>تعديل بيانات المتجر</span>
              <span>←</span>
            </div>
          </div>
        </div>
      </div>

      {/* 1.5 Read-Only Store Subscription Status Card */}
      {(() => {
        const subStatus = branch?.subscriptionStatus;
        const plan = branch?.subscriptionPlan || 'FREE';
        const planNames: Record<string, string> = {
          FREE: 'تجريبي / مجاني',
          MONTHLY: 'باقة شهرية',
          QUARTERLY: 'باقة ربع سنوية',
          YEARLY: 'باقة سنوية',
          COMMISSION: 'نظام العمولة',
          CUSTOM: 'باقة مخصصة',
        };
        const expiresAt = branch?.subscriptionExpiresAt ? new Date(branch.subscriptionExpiresAt) : null;
        const status = subStatus?.status || (expiresAt ? (expiresAt.getTime() <= Date.now() ? 'EXPIRED' : 'ACTIVE') : 'UNLIMITED');
        const daysLeft = subStatus?.daysRemaining;
        const isWarn = status === 'EXPIRING_SOON' || status === 'EXPIRED';

        return (
          <div
            className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
              status === 'EXPIRED'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : status === 'EXPIRING_SOON'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  status === 'EXPIRED'
                    ? 'bg-rose-100 text-rose-700'
                    : status === 'EXPIRING_SOON'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-purple-50 text-purple-700'
                }`}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black flex items-center gap-2 flex-wrap">
                  <span>اشتراك المتجر: {planNames[plan] || plan}</span>
                  {status === 'UNLIMITED' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200">
                      مفتوح بدون تاريخ انتهاء
                    </span>
                  )}
                  {status === 'ACTIVE' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200">
                      ساري • متبقي {daysLeft} يوم
                    </span>
                  )}
                  {status === 'EXPIRING_SOON' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-200 text-amber-950 font-black animate-pulse">
                      ⚠️ قرب الانتهاء • متبقي {daysLeft} {daysLeft === 1 ? 'يوم' : 'أيام'}
                    </span>
                  )}
                  {status === 'EXPIRED' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-200 text-rose-950 font-black">
                      ⛔ منتهي — يرجى التواصل للتجديد
                    </span>
                  )}
                  {Number(branch?.commissionRate || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-50 text-indigo-800 border border-indigo-200">
                      عمولة المنصة: {branch.commissionRate}%
                    </span>
                  )}
                </div>
                <p className={`text-[11px] mt-0.5 ${isWarn ? 'font-bold' : 'text-slate-500'}`}>
                  {expiresAt
                    ? `تاريخ الانتهاء: ${expiresAt.toLocaleDateString('ar-EG')} • ${branch?.subscriptionAutoSuspend !== false ? 'يتم إرسال تنبيه قبل التجديد بـ 3 أيام وتعليق تلقائي عند الانتهاء' : 'بدون إيقاف تلقائي'}`
                    : 'الحساب مفعّل على نظام المنصة دون مدة انتهاء محددة'}
                </p>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
