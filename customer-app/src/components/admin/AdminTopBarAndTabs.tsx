import React from 'react';
import {
  Building,
  ShoppingBag,
  Clock,
  TrendingUp,
  Users,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Coins,
  Truck,
  Star,
  Image as ImageIcon,
  Tag,
  Flame,
  MessageSquare,
  Smartphone,
  Settings,
  Headphones,
} from 'lucide-react';

export const AdminTopBarAndTabs: React.FC<any> = ({
  activeTab,
  setActiveTab,
  stats,
  students,
  scrollTabs,
  tabsContainerRef,
  branches,
  aggregatedZones,
  orders,
  drivers,
  reviews,
  banners,
  promos,
  flashDealsList,
  whatsAppStatus,
  smsOverview,
  supportTickets,
}) => {
  return (
    <>
        {/* 2. Top Analytics Metric Cards (Only shown on Branches tab) */}
        {activeTab === 'BRANCHES' && stats && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-4">
            <div className="p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 text-slate-500 mb-1">
                <span className="text-[11px] font-bold">الفروع النشطة</span>
                <Building className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-2xl font-black text-emerald-400">{stats.activeBranches}</span>
                <span className="text-xs text-slate-500 font-mono">/ {stats.totalBranches}</span>
              </div>
            </div>

            <div className="p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 text-slate-500 mb-1">
                <span className="text-[11px] font-bold">إجمالي الطلبات</span>
                <ShoppingBag className="w-3.5 h-3.5 text-indigo-400/80 shrink-0" />
              </div>
              <span className="text-xl sm:text-2xl font-black text-indigo-400">{stats.totalOrders}</span>
            </div>

            <div className="p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 text-slate-500 mb-1">
                <span className="text-[11px] font-bold">قيد التنفيذ</span>
                <Clock className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
              </div>
              <span className="text-xl sm:text-2xl font-black text-amber-400 animate-pulse">{stats.pendingOrders ?? 0}</span>
            </div>

            <div className="p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 text-slate-500 mb-1">
                <span className="text-[11px] font-bold">المبيعات</span>
                <TrendingUp className="w-3.5 h-3.5 text-purple-400/80 shrink-0" />
              </div>
              <span className="text-xl sm:text-2xl font-black text-purple-400">{stats.totalSales} <span className="text-xs font-normal">ج.م</span></span>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1 text-slate-500 mb-1">
                <span className="text-[11px] font-bold">العملاء المسجلين</span>
                <Users className="w-3.5 h-3.5 text-sky-400/80 shrink-0" />
              </div>
              <span className="text-xl sm:text-2xl font-black text-sky-400">{stats.totalStudents ?? students.length}</span>
            </div>
          </div>
        )}

        {/* 3. Navigation Tabs Bar */}
        <div className="hidden sm:block border-b border-slate-200 pb-2">
          {/* Scroll Navigation Buttons for Desktop / Tablet */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => scrollTabs('right')}
              className="hidden sm:flex items-center justify-center w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0 shadow-sm transition-all active:scale-95"
              title="تمرير لليمين"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div 
              ref={tabsContainerRef}
              className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto custom-scrollbar pb-1.5 flex-1 scroll-smooth"
            >
              <button
                onClick={() => setActiveTab('BRANCHES')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'BRANCHES'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Building className="w-4 h-4 shrink-0" />
                <span>الفروع والمطاعم</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'BRANCHES' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {branches.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('DELIVERY_ZONES')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'DELIVERY_ZONES'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0 text-purple-400" />
                <span>مناطق ونطاقات التوصيل</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'DELIVERY_ZONES' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {aggregatedZones.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('ORDERS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'ORDERS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>مراقبة طلبات التوصيل</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'ORDERS' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {orders.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('FINANCE')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'FINANCE'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Coins className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>المالية والشيفتات</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'FINANCE' ? 'bg-emerald-800/80 text-white' : 'bg-emerald-500/20 text-emerald-700'}`}>
                  جديد
                </span>
              </button>

              <button
                onClick={() => setActiveTab('DRIVERS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'DRIVERS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Truck className="w-4 h-4 shrink-0 text-indigo-400" />
                <span>كباتن التوصيل (الطيارين)</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'DRIVERS' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {drivers.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('REVIEWS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'REVIEWS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Star className="w-4 h-4 shrink-0 text-amber-400 fill-amber-400" />
                <span>تقييمات وآراء العملاء</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'REVIEWS' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {reviews.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('STUDENTS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'STUDENTS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>دليل العملاء</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'STUDENTS' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {students.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('ANALYTICS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'ANALYTICS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>التقارير المالية</span>
              </button>

              <button
                onClick={() => setActiveTab('BANNERS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'BANNERS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span>الإعلانات والبانرات</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'BANNERS' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {banners.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('PROMOS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'PROMOS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Tag className="w-4 h-4 shrink-0" />
                <span>كوبونات الخصم</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'PROMOS' ? 'bg-purple-800/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {promos.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('FLASH_DEALS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'FLASH_DEALS'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md shadow-rose-600/25 ring-1 ring-rose-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0 text-amber-400 fill-amber-400 animate-pulse" />
                <span>عروض الفلاش والبريك 🔥</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${activeTab === 'FLASH_DEALS' ? 'bg-rose-900/80 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'}`}>
                  {flashDealsList.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('WHATSAPP')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'WHATSAPP'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <MessageSquare className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>بوت الواتساب و OTP</span>
                {whatsAppStatus?.isConnected && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('SMS_GATEWAY')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'SMS_GATEWAY'
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-600/25 ring-1 ring-sky-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Smartphone className="w-4 h-4 shrink-0 text-sky-400" />
                <span>بوابة رسائل SMS (هاتفك)</span>
                {smsOverview?.device?.isOnline && (
                  <span className="w-2 h-2 rounded-full bg-sky-300 animate-pulse shrink-0" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('SETTINGS')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'SETTINGS'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 ring-1 ring-purple-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0 text-purple-400" />
                <span>إعدادات النظام والأمان</span>
              </button>

              <button
                onClick={() => setActiveTab('SUPPORT')}
                className={`h-9 sm:h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl text-xs font-black transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'SUPPORT'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25 ring-1 ring-rose-400/40'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-white border border-slate-200 shadow-2xs'
                }`}
              >
                <Headphones className="w-4 h-4 shrink-0 text-rose-400" />
                <span>الدعم الفني والشكاوى</span>
                {supportTickets.filter((t: any) => t.status === 'OPEN').length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-rose-500 text-white font-bold animate-pulse">
                    {supportTickets.filter((t: any) => t.status === 'OPEN').length}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => scrollTabs('left')}
              className="hidden sm:flex items-center justify-center w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0 shadow-sm transition-all active:scale-95"
              title="تمرير لليسار"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
    </>
  );
};
