import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Phone, 
  User,
  ArrowLeft, 
  Store, 
  ArrowRight, 
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Plus, 
  Power, 
  LogOut,
  Key, 
  CreditCard, 
  Settings, 
  TrendingUp, 
  CheckCircle, 
  CheckCircle2,
  Battery,
  X, 
  Save, 
  RotateCw,
  MapPin,
  Compass,
  Trash2,
  Edit2,
  ShoppingBag,
  Users,
  DollarSign,
  Filter,
  Search,
  Clock,
  Eye,
  EyeOff,
  Check,
  Building,
  Smartphone,
  Info,
  Upload,
  UserX,
  Unlock,
  Image as ImageIcon,
  Tag,
  Timer,
  ChefHat,
  Truck,
  Share2,
  Link as LinkIcon,
  MessageSquare,
  RefreshCw,
  Gift,
  Sparkles,
  Send,
  MoreHorizontal,
  Star,
  ChevronDown,
  Award,
  ThumbsUp,
  Volume2,
  VolumeX,
  Music,
  BellRing,
  Calendar,
  FileSpreadsheet,
  Download,
  Wallet,
  Coins,
  Navigation,
  Utensils,
  Headphones,
  LifeBuoy,
  MessageCircle,
  Flame,
  Zap,
  Copy,
  ExternalLink,
  Crosshair,
  ArrowUpDown,
  Megaphone,
  FileUp
} from 'lucide-react';
import * as XLSX from 'xlsx';


import { io } from 'socket.io-client';
import { API_BASE_URL, api, getFullImageUrl } from '../../services/api';
import { isRunningInNativeApk, openExternalLink } from '../../services/notifications';
import { Logo } from '../Logo';
import { cleanAddressText, getDisplayAddress, extractCoordinatesFromAddress, formatAddressWithCoordinates, CAMPUS_LANDMARKS, setStoredRestaurantCoords, type CampusLandmark, extractZoneGeo, cleanZoneName, formatZoneWithGeo, type DirectionalCoverage, formatDistance, isCustomerWithinZoneGeo } from '../../services/campusLocations';
import { LocationPickerModal } from '../LocationPickerModal';
import { BulkMenuImportModal } from '../BulkMenuImportModal';
import { AdminMenuReorderModal } from '../AdminMenuReorderModal';
const QUICK_ADMIN_CANCEL_REASONS = [
  'المطعم مغلق حالياً',
  'نفاد الكمية في المطعم',
  'العميل طلب إلغاء الطلب',
  'عدم توفر كابتن توصيل متاح',
  'العنوان غير مدعوم أو خارج نطاق التوصيل',
  'تأخر تحضير الطلب في المطعم',
];

const DAYS_OF_WEEK = [
  { key: 'SAT', label: 'السبت' },
  { key: 'SUN', label: 'الأحد' },
  { key: 'MON', label: 'الإثنين' },
  { key: 'TUE', label: 'الثلاثاء' },
  { key: 'WED', label: 'الأربعاء' },
  { key: 'THU', label: 'الخميس' },
  { key: 'FRI', label: 'الجمعة' },
];


export const AdminMobileNav: React.FC<any> = ({
  activeTab,
  setActiveTab,
  smsOverview,
  supportTickets,
  whatsAppStatus,
  showMobileMoreMenu,
  setShowMobileMoreMenu,
  branches,
  students,
  banners,
  promos,
  reviews,
  stats,
  loading,
  flashDealsList,
  drivers,
  fetchDashboardData,
  handleLogout,
  handleReturnToStudentStore,
  aggregatedZones,
}) => {
  return (
    <>
      {/* Mobile Bottom Navigation Bar */}
      <nav 
        aria-label="التنقل السريع في لوحة الإدارة"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200/80 backdrop-blur-xl px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      >
        <div className="grid grid-cols-5 gap-1 items-center max-w-lg mx-auto">
          {/* 1. Branches */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('BRANCHES');
              setShowMobileMoreMenu(false);
            }}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all relative ${
              activeTab === 'BRANCHES' && !showMobileMoreMenu
                ? 'text-purple-600 font-black'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <div className="relative">
              <Building className="w-5 h-5 mb-0.5" />
              {branches.length > 0 && (
                <span className="absolute -top-1 -right-2 text-[9px] font-mono font-bold px-1 py-0.2 bg-slate-100 text-slate-600 rounded-full border border-slate-200 leading-none">
                  {branches.length}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-tight">الفروع</span>
            {activeTab === 'BRANCHES' && !showMobileMoreMenu && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-0.5" />
            )}
          </button>

          {/* 2. Orders */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('ORDERS');
              setShowMobileMoreMenu(false);
            }}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all relative ${
              activeTab === 'ORDERS' && !showMobileMoreMenu
                ? 'text-purple-600 font-black'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5 mb-0.5" />
              {(stats?.pendingOrders ?? 0) > 0 && (
                <span className="absolute -top-1 -right-2 text-[9px] font-mono font-black px-1.5 py-0.2 bg-amber-500 text-slate-950 rounded-full animate-bounce shadow-sm shadow-amber-500/50 leading-none">
                  {stats?.pendingOrders}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-tight">الطلبات</span>
            {activeTab === 'ORDERS' && !showMobileMoreMenu && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-0.5" />
            )}
          </button>

          {/* 3. Students */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('STUDENTS');
              setShowMobileMoreMenu(false);
            }}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all relative ${
              activeTab === 'STUDENTS' && !showMobileMoreMenu
                ? 'text-purple-600 font-black'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <div className="relative">
              <Users className="w-5 h-5 mb-0.5" />
              {students.length > 0 && (
                <span className="absolute -top-1 -right-2 text-[9px] font-mono font-bold px-1 py-0.2 bg-slate-100 text-slate-600 rounded-full border border-slate-200 leading-none">
                  {students.length}
                </span>
              )}
            </div>
            <span className="text-[10px] leading-tight">العملاء</span>
            {activeTab === 'STUDENTS' && !showMobileMoreMenu && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-0.5" />
            )}
          </button>

          {/* 4. Finance */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('FINANCE');
              setShowMobileMoreMenu(false);
            }}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all relative ${
              activeTab === 'FINANCE' && !showMobileMoreMenu
                ? 'text-emerald-600 font-black'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <Coins className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] leading-tight">المالية</span>
            {activeTab === 'FINANCE' && !showMobileMoreMenu && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-0.5" />
            )}
          </button>

          {/* 5. More / المزيد */}
          <button
            type="button"
            onClick={() => setShowMobileMoreMenu((prev: any) => !prev)}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all relative ${
              showMobileMoreMenu || ['DELIVERY_ZONES', 'BANNERS', 'PROMOS', 'WHATSAPP', 'SETTINGS', 'REVIEWS', 'DRIVERS', 'ANALYTICS'].includes(activeTab)
                ? 'text-purple-600 font-black'
                : 'text-slate-500 hover:text-slate-800 font-medium'
            }`}
          >
            <div className="relative">
              <MoreHorizontal className="w-5 h-5 mb-0.5" />
              {whatsAppStatus?.isConnected && (
                <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse ring-2 ring-white" />
              )}
            </div>
            <span className="text-[10px] leading-tight">المزيد</span>
            {(showMobileMoreMenu || ['DELIVERY_ZONES', 'BANNERS', 'PROMOS', 'WHATSAPP', 'SETTINGS', 'REVIEWS', 'DRIVERS', 'ANALYTICS'].includes(activeTab)) && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-0.5" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile "المزيد" Bottom Sheet Drawer */}
      {showMobileMoreMenu && (
        <div className="sm:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div 
            onClick={() => setShowMobileMoreMenu(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm animate-fadeIn" 
          />

          {/* Sheet */}
          <div className="relative z-10 bg-white border-t border-slate-200 rounded-t-3xl p-5 pb-safe space-y-4 max-h-[85vh] overflow-y-auto custom-scrollbar animate-slideUp shadow-2xl">
            {/* Grab Handle */}
            <div className="w-12 h-1.5 bg-slate-700/80 rounded-full mx-auto" />

            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <span>أقسام الإدارة والخدمات الإضافية</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowMobileMoreMenu(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Grid for Secondary Tabs */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* DELIVERY_ZONES */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('DELIVERY_ZONES');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 col-span-2 ${
                  activeTab === 'DELIVERY_ZONES'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-mono text-purple-600 font-bold">{aggregatedZones.length} منطقة</span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">مناطق ونطاقات التوصيل المركزية</span>
                  <span className="text-[10px] text-slate-500 block">إضافة وربط المناطق وتخصيص أسعار التوصيل لكل مطعم</span>
                </div>
              </button>

              {/* ANALYTICS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('ANALYTICS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'ANALYTICS'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-mono text-purple-600 font-bold">إحصاءات</span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">التقارير والمخططات</span>
                  <span className="text-[10px] text-slate-500 block">رسوم بيانية للأداء التاريخي</span>
                </div>
              </button>

              {/* DRIVERS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('DRIVERS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'DRIVERS'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-600 flex items-center justify-center">
                    <Truck className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                    {drivers.length}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">كباتن التوصيل (الطيارين)</span>
                  <span className="text-[10px] text-slate-500 block">إدارة الطيارين ونطاق المطاعم</span>
                </div>
              </button>
              {/* REVIEWS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('REVIEWS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'REVIEWS'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                    {reviews.length}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">تقييمات وآراء العملاء</span>
                  <span className="text-[10px] text-slate-500 block">آراء وملاحظات الطلبات</span>
                </div>
              </button>

              {/* BANNERS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('BANNERS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'BANNERS'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 flex items-center justify-center">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                    {banners.length}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">البانرات والإعلانات</span>
                  <span className="text-[10px] text-slate-500 block">واجهة تطبيق العملاء</span>
                </div>
              </button>

              {/* PROMOS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('PROMOS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'PROMOS'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center">
                    <Tag className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                    {promos.length}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">كوبونات الخصم</span>
                  <span className="text-[10px] text-slate-500 block">خصومات الفروع والعامة</span>
                </div>
              </button>

              {/* FLASH DEALS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('FLASH_DEALS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'FLASH_DEALS'
                    ? 'bg-rose-50 border-rose-500 text-rose-900 shadow-sm ring-1 ring-rose-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-600 flex items-center justify-center">
                    <Flame className="w-4 h-4 fill-rose-500" />
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                    {flashDealsList.length}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">عروض الفلاش والبريك 🔥</span>
                  <span className="text-[10px] text-slate-500 block">عروض موقوتة وكومبوهات</span>
                </div>
              </button>

              {/* WHATSAPP */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('WHATSAPP');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'WHATSAPP'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm ring-1 ring-emerald-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <span className={`w-2.5 h-2.5 rounded-full ${whatsAppStatus?.isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">بوت الواتساب و OTP</span>
                  <span className="text-[10px] text-slate-500 block">
                    {whatsAppStatus?.isConnected ? 'متصل بنجاح ✅' : 'بانتظار المسح ⚠️'}
                  </span>
                </div>
              </button>

              {/* SMS GATEWAY */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('SMS_GATEWAY');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'SMS_GATEWAY'
                    ? 'bg-sky-50 border-sky-500 text-sky-900 shadow-sm ring-1 ring-sky-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-600 flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <span className={`w-2.5 h-2.5 rounded-full ${smsOverview?.device?.isOnline ? 'bg-sky-500 animate-pulse' : 'bg-rose-500'}`} />
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">بوابة SMS (هاتفك)</span>
                  <span className="text-[10px] text-slate-500 block">
                    {smsOverview?.device?.isOnline ? 'الهاتف متصل 🟢' : 'الهاتف غير متصل 🔴'}
                  </span>
                </div>
              </button>

              {/* SETTINGS */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('SETTINGS');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                  activeTab === 'SETTINGS'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-purple-600 flex items-center justify-center">
                    <Settings className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] text-purple-600 font-mono font-bold">سيرفر</span>
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">إعدادات النظام والأمان</span>
                  <span className="text-[10px] text-slate-500 block">التنبيهات وتصفير المنظومة</span>
                </div>
              </button>
              {/* SUPPORT */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('SUPPORT');
                  setShowMobileMoreMenu(false);
                }}
                className={`p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 col-span-2 ${
                  activeTab === 'SUPPORT'
                    ? 'bg-rose-50 border-rose-500 text-rose-900 shadow-sm ring-1 ring-rose-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                    <Headphones className="w-4 h-4" />
                  </div>
                  {supportTickets.filter((t: any) => t.status === 'OPEN').length > 0 && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white font-mono animate-pulse">
                      {supportTickets.filter((t: any) => t.status === 'OPEN').length} بلاغات جديدة
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-xs font-black block text-slate-900">الدعم الفني والشكاوى</span>
                  <span className="text-[10px] text-slate-500 block">رسائل وبلاغات العملاء والمشاكل</span>
                </div>
              </button>
            </div>

            {/* Quick Actions Row */}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowMobileMoreMenu(false);
                  fetchDashboardData();
                }}
                disabled={loading}
                className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-400' : ''}`} />
                <span>تحديث البيانات</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMobileMoreMenu(false);
                  handleReturnToStudentStore();
                }}
                className="flex-1 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/30"
              >
                <Store className="w-4 h-4" />
                <span>تطبيق العملاء</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="w-10 h-10 flex items-center justify-center text-rose-400 bg-rose-50 border border-rose-200 rounded-xl transition-colors hover:bg-rose-100 shrink-0"
                title="تسجيل الخروج"
              >
                <Power className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
