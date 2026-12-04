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


export const AdminBranchModals: React.FC<any> = ({
  phone,
  password,
  branches,
  showAddBranchModal,
  setShowAddBranchModal,
  editingBranch,
  setEditingBranch,
  editingPaymentBranch,
  setEditingPaymentBranch,
  editingCredentialsBranch,
  setEditingCredentialsBranch,
  viewingBlockedBranch,
  setViewingBlockedBranch,
  branchBlockedList,
  loadingBranchBlocked,
  unblockingBranchUserId,
  bulkImportBranch,
  setBulkImportBranch,
  reorderMenuBranch,
  setReorderMenuBranch,
  newName,
  setNewName,
  newSlug,
  setNewSlug,
  newPhone,
  setNewPhone,
  newAddress,
  setNewAddress,
  newLat,
  setNewLat,
  newLng,
  setNewLng,
  detectingNewGps,
  setLocationPickerTarget,
  newLogoUrl,
  uploadingNewLogo,
  newDeliveryFee,
  setNewDeliveryFee,
  newUsername,
  setNewUsername,
  newPassword,
  setNewPassword,
  newManagerUsername,
  setNewManagerUsername,
  newManagerPassword,
  setNewManagerPassword,
  newSettingsPassword,
  setNewSettingsPassword,
  newVerificationMode,
  setNewVerificationMode,
  newStoreDisplayMode,
  setNewStoreDisplayMode,
  newRecommenderEnabled,
  setNewRecommenderEnabled,
  newSupportPhone,
  setNewSupportPhone,
  newSubscriptionPlan,
  setNewSubscriptionPlan,
  newSubscriptionPrice,
  setNewSubscriptionPrice,
  newCommissionRate,
  setNewCommissionRate,
  newSubscriptionExpiresAt,
  setNewSubscriptionExpiresAt,
  newSubscriptionAutoSuspend,
  setNewSubscriptionAutoSuspend,
  newSubscriptionNotes,
  setNewSubscriptionNotes,
  editName,
  setEditName,
  editPosUsername,
  setEditPosUsername,
  editPosPassword,
  setEditPosPassword,
  editManagerUsername,
  setEditManagerUsername,
  editManagerPassword,
  setEditManagerPassword,
  editSettingsPassword,
  editVerificationMode,
  setEditVerificationMode,
  editStoreDisplayMode,
  setEditStoreDisplayMode,
  editRecommenderEnabled,
  setEditRecommenderEnabled,
  editSupportPhone,
  setEditSupportPhone,
  editSubscriptionPlan,
  setEditSubscriptionPlan,
  editSubscriptionPrice,
  setEditSubscriptionPrice,
  editCommissionRate,
  setEditCommissionRate,
  editSubscriptionExpiresAt,
  setEditSubscriptionExpiresAt,
  editSubscriptionAutoSuspend,
  setEditSubscriptionAutoSuspend,
  editSubscriptionNotes,
  setEditSubscriptionNotes,
  globalVerificationEnabled,
  setEditSettingsPassword,
  editCashbackEnabled,
  setEditCashbackEnabled,
  editCashbackPercentage,
  setEditCashbackPercentage,
  editSlug,
  setEditSlug,
  editPhone,
  setEditPhone,
  editAddress,
  setEditAddress,
  editLat,
  setEditLat,
  editLng,
  setEditLng,
  detectingEditGps,
  editLogoUrl,
  uploadingEditLogo,
  editDeliveryFee,
  setEditDeliveryFee,
  editDeliveryRadiusKm,
  setEditDeliveryRadiusKm,
  editDeliveryType,
  setEditDeliveryType,
  editDeliveryZones,
  setEditDeliveryZones,
  newZoneName,
  setNewZoneName,
  newZoneFee,
  setNewZoneFee,
  newZoneLat,
  setNewZoneLat,
  newZoneLng,
  setNewZoneLng,
  newZoneRadius,
  setNewZoneRadius,
  newZoneDirections,
  setNewZoneDirections,
  newZoneIsDirectional,
  setNewZoneIsDirectional,
  showZoneGeoSettings,
  setShowZoneGeoSettings,
  zoneGpsLoading,
  editingZoneIndex,
  setEditingZoneIndex,
  isZonesDropdownOpen,
  setIsZonesDropdownOpen,
  zoneSearchFilter,
  setZoneSearchFilter,
  handleCaptureZoneGps,
  editAllowDelivery,
  setEditAllowDelivery,
  editAllowPickup,
  setEditAllowPickup,
  editOpeningTime,
  setEditOpeningTime,
  editClosingTime,
  setEditClosingTime,
  editWorkingDays,
  setEditWorkingDays,
  editOperationalStatus,
  setEditOperationalStatus,
  vodafoneCashEnabled,
  setVodafoneCashEnabled,
  vodafoneCashNumber,
  setVodafoneCashNumber,
  instapayEnabled,
  setInstapayEnabled,
  instapayHandle,
  setInstapayHandle,
  cardEnabled,
  setCardEnabled,
  requirePaymentProof,
  setRequirePaymentProof,
  paymentProofMode,
  setPaymentProofMode,
  credPosUsername,
  setCredPosUsername,
  credPosPassword,
  setCredPosPassword,
  credManagerUsername,
  setCredManagerUsername,
  credManagerPassword,
  setCredManagerPassword,
  credSettingsPassword,
  setCredSettingsPassword,
  fetchDashboardData,
  handleDetectGpsForNewBranch,
  handleDetectGpsForEditBranch,
  handleUploadNewLogo,
  handleUploadEditLogo,
  handleCreateBranch,
  handleSaveEditBranch,
  handleSavePaymentSettings,
  handleSaveCredentials,
  handleAdminUnblockCustomer,
}) => {
  const renderSubscriptionSection = (opts: {
    plan: string;
    setPlan?: (v: string) => void;
    price: string;
    setPrice?: (v: string) => void;
    commissionRate: string;
    setCommissionRate?: (v: string) => void;
    expiresAt: string;
    setExpiresAt?: (v: string) => void;
    autoSuspend: boolean;
    setAutoSuspend?: (v: boolean) => void;
    notes: string;
    setNotes?: (v: string) => void;
  }) => {
    const applyQuickDays = (days: number | null) => {
      if (days === null) {
        opts.setExpiresAt?.('');
        return;
      }
      const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      opts.setExpiresAt?.(d.toISOString().slice(0, 10));
    };
    return (
      <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-purple-600 shrink-0" />
            <span>إدارة الاشتراك والباقة (SaaS Billing)</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">نوع الباقة</label>
            <select
              value={opts.plan || 'FREE'}
              onChange={(e) => opts.setPlan?.(e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-purple-200 rounded-xl text-xs font-bold text-slate-900"
            >
              <option value="FREE">تجريبي / مجاني</option>
              <option value="MONTHLY">باقة شهرية</option>
              <option value="QUARTERLY">باقة ربع سنوية</option>
              <option value="YEARLY">باقة سنوية</option>
              <option value="COMMISSION">نظام العمولة</option>
              <option value="CUSTOM">باقة مخصصة</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">سعر الاشتراك (ج.م)</label>
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={opts.price ?? ''}
              onChange={(e) => opts.setPrice?.(e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-purple-200 rounded-xl text-xs font-mono font-bold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">نسبة العمولة %</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              placeholder="0"
              value={opts.commissionRate ?? '0'}
              onChange={(e) => opts.setCommissionRate?.(e.target.value)}
              className="w-full px-2.5 py-2 bg-white border border-purple-200 rounded-xl text-xs font-mono font-bold text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-600 mb-1">
            تاريخ انتهاء الاشتراك (اتركه فارغاً لحساب مفتوح بدون انتهاء)
          </label>
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            {[
              { label: '+30 يوم', days: 30 },
              { label: '+90 يوم', days: 90 },
              { label: '+180 يوم', days: 180 },
              { label: '+365 يوم', days: 365 },
              { label: 'مفتوح بدون انتهاء', days: null },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyQuickDays(preset.days)}
                className="px-2 py-1 rounded-lg bg-white hover:bg-purple-100 text-purple-800 border border-purple-200 text-[10px] font-black cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={opts.expiresAt || ''}
            onChange={(e) => opts.setExpiresAt?.(e.target.value)}
            className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-xl text-xs font-mono text-slate-900"
          />
        </div>

        <label className="flex items-center justify-between gap-2 text-[11px] font-bold text-purple-950 cursor-pointer pt-1">
          <span>🔒 تنبيه واتساب قبل 3 أيام وتعليق تلقائي عند انتهاء الباقة</span>
          <input
            type="checkbox"
            checked={opts.autoSuspend !== false}
            onChange={(e) => opts.setAutoSuspend?.(e.target.checked)}
            className="w-4 h-4 text-purple-600 rounded"
          />
        </label>

        <input
          type="text"
          value={opts.notes || ''}
          onChange={(e) => opts.setNotes?.(e.target.value)}
          placeholder="ملاحظات الاشتراك / الباقة (اختياري)"
          className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-xl text-xs text-slate-900"
        />
      </div>
    );
  };

  return (
    <>
      {/* A. Add Branch Modal */}
      {showAddBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 shrink-0">
              <h3 className="font-black text-sm sm:text-base text-slate-900 truncate">إضافة فرع مطعم جديد</h3>
              <button 
                type="button"
                onClick={() => setShowAddBranchModal(false)} 
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors shrink-0"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBranch} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overflow-x-hidden flex-1 custom-scrollbar">
              {/* لوجو المطعم */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {newLogoUrl ? (
                    <img
                      src={getFullImageUrl(newLogoUrl)}
                      alt="لوجو"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-100"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">لوجو المطعم</span>
                    <span className="text-[10px] text-slate-500">صورة واضحة تظهر للعملاء في القائمة</span>
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-700 border border-purple-500/30 rounded-xl text-xs font-bold transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingNewLogo ? 'جاري الرفع...' : (newLogoUrl ? 'تغيير' : 'رفع لوجو')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingNewLogo}
                    onChange={handleUploadNewLogo}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">اسم المطعم / الفرع *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="مثال: شاورما ومشاوي الأصيل"
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  معرف الرابط المباشر للمطعم (Slug / Endpoint)
                </label>
                <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-purple-500" dir="ltr">
                  <span className="text-xs font-mono font-bold text-purple-600 select-none whitespace-nowrap shrink-0">unifood.store/</span>
                  <input
                    type="text"
                    value={newSlug}
                    onChange={e => setNewSlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, ''))}
                    placeholder="shawarma-elreem"
                    className="w-full bg-transparent text-xs text-slate-900 focus:outline-none font-mono"
                    dir="ltr"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">الرابط المباشر للمطعم (مثال: unifood.store/divado أو divado.unifood.store)</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">عنوان أو موقع الفرع</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={newAddress}
                      onChange={e => setNewAddress(e.target.value)}
                      placeholder="مثال: شارع النصر، الشيخ زايد"
                      className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">رقم هاتف الفرع</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={newPhone}
                      onChange={e => setNewPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* تحديد موقع الفرع بالـ GPS */}
              <div className="p-3.5 bg-gradient-to-r from-cyan-50 to-slate-50 border border-cyan-200 rounded-2xl space-y-2.5">
                <div>
                  <span className="text-xs font-bold text-cyan-800 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-cyan-600" />
                    <span>إحداثيات وموقع المطعم بالـ GPS 🛰️</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    تحدد دبوس المطعم في خريطة التتبع المباشر وحساب مسافة التوصيل
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => setLocationPickerTarget('NEW_BRANCH')}
                    className="w-full py-2.5 px-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-xl text-[11px] sm:text-xs font-black shadow-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">تحديد من الخريطة</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDetectGpsForNewBranch}
                    disabled={detectingNewGps}
                    className="w-full py-2.5 px-2 bg-cyan-600 hover:bg-cyan-700 active:scale-95 text-white rounded-xl text-[11px] sm:text-xs font-black shadow-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Navigation className={`w-3.5 h-3.5 shrink-0 ${detectingNewGps ? 'animate-spin' : ''}`} />
                    <span className="truncate">{detectingNewGps ? 'جاري السحب...' : 'سحب الموقع الحالي'}</span>
                  </button>
                </div>

                {/* Coordinate inputs */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">خط العرض (Lat)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={newLat ?? ''}
                      onChange={e => setNewLat(e.target.value ? parseFloat(e.target.value) : null)}
                      placeholder="30.026200"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">خط الطول (Lng)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={newLng ?? ''}
                      onChange={e => setNewLng(e.target.value ? parseFloat(e.target.value) : null)}
                      placeholder="31.208800"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                {newLat && newLng ? (
                  <div className="pt-2 border-t border-cyan-200/80 flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-emerald-700 font-bold text-[11px] flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>تم ربط الإحداثيات: {newLat.toFixed(4)}, {newLng.toFixed(4)}</span>
                    </span>
                    <div className="flex items-center gap-1.5 mr-auto">
                      <button
                        type="button"
                        onClick={() => setLocationPickerTarget('NEW_BRANCH')}
                        className="px-2 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                      >
                        تعديل الخريطة 🗺️
                      </button>
                      <button
                        type="button"
                        onClick={() => { setNewLat(null); setNewLng(null); }}
                        className="px-1.5 py-0.5 text-slate-500 hover:text-rose-600 rounded-lg text-[10px] font-bold transition-colors"
                      >
                        مسح
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">رسوم التوصيل المحددة (ج.م)</label>
                <div className="relative">
                  <Coins className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    value={newDeliveryFee}
                    onChange={e => setNewDeliveryFee(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-2xl space-y-3.5">
                {/* 1. بيانات دخول لوحة تحكم مدير المطعم */}
                <div className="space-y-2">
                  <div>
                    <span className="text-xs font-black text-purple-900 flex items-center gap-1.5">
                      <span>👔</span>
                      <span>بيانات دخول لوحة تحكم مدير المطعم (/manager):</span>
                    </span>
                    <span className="text-[10px] text-purple-700 block mt-0.5">
                      للتحكم الكامل في المنيو، الأسعار، العروض، الكاش باك، والتقارير المالية للمطعم
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <input
                        type="text"
                        value={newManagerUsername}
                        onChange={(e: any) => setNewManagerUsername(e.target.value)}
                        placeholder="اسم مستخدم المدير (مثال: divado_mgr)"
                        className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                      />
                    </div>
                    <div>
                      <input
                        type="password"
                        value={newManagerPassword}
                        onChange={(e: any) => setNewManagerPassword(e.target.value)}
                        placeholder="كلمة مرور مدير المطعم"
                        className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. بيانات دخول الكاشير واستقبال الطلبات */}
                <div className="pt-2.5 border-t border-purple-200/70 space-y-2">
                  <div>
                    <span className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                      <span>🖥️</span>
                      <span>بيانات دخول تطبيق الديسكتوب للكاشير (POS):</span>
                    </span>
                    <span className="text-[10px] text-slate-600 block mt-0.5">
                      مخصص لشاشة الكاشير واستقبال وتجهيز الطلبات فقط
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <input
                        type="text"
                        value={newUsername}
                        onChange={(e: any) => setNewUsername(e.target.value)}
                        placeholder="اسم مستخدم الكاشير (مثال: divado_pos)"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e: any) => setNewPassword(e.target.value)}
                        placeholder="كلمة مرور الكاشير"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-purple-200/60">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <label className="text-[11px] font-bold text-slate-700">كلمة مرور قفل إعدادات وتحكمات الفرع (Settings PIN - اختياري):</label>
                  </div>
                  <input
                    type="text"
                    value={newSettingsPassword}
                    onChange={(e: any) => setNewSettingsPassword(e.target.value)}
                    placeholder="مثال: 1234 لمنع الكاشير من تغيير بيانات الفرع"
                    className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* نمط واجهة العرض للعملاء (مطعم / سوبر ماركت) */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-2">
                <div>
                  <span className="text-xs font-black text-indigo-950 block">
                    نمط واجهة العرض للعملاء (نوع المتجر):
                  </span>
                  <span className="text-[10px] text-slate-600 block mt-0.5">
                    اختر طريقة عرض الأقسام والأصناف داخل تطبيق العميل
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'RESTAURANT', title: '🍔 واجهة مطعم', desc: 'شريط أقسام ومنتجات أفقية' },
                    { key: 'MARKET', title: '🛒 واجهة سوبر ماركت', desc: 'أقسام كروت + أقسام فرعية ومنتجات' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setNewStoreDisplayMode?.(opt.key)}
                      className={`p-2.5 rounded-xl text-right border transition-all cursor-pointer ${
                        (newStoreDisplayMode || 'RESTAURANT') === opt.key
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      <div className="text-[11px] font-black">{opt.title}</div>
                      <div className={`text-[10px] mt-0.5 ${(newStoreDisplayMode || 'RESTAURANT') === opt.key ? 'text-indigo-100' : 'text-slate-500'}`}>
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-indigo-200/70 space-y-2">
                  <label className="flex items-center justify-between gap-2 text-[11px] font-black text-indigo-950 cursor-pointer">
                    <span>🎲 تفعيل خاصية &quot;مش عارف تختار؟&quot; للعملاء</span>
                    <input
                      type="checkbox"
                      checked={newRecommenderEnabled !== false}
                      onChange={(e) => setNewRecommenderEnabled?.(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                  </label>
                  <input
                    type="text"
                    value={newSupportPhone || ''}
                    onChange={(e) => setNewSupportPhone?.(e.target.value)}
                    placeholder="رقم واتساب البلاغات والشكاوى الخاص بالفرع (اختياري)"
                    className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-mono text-slate-900"
                  />
                </div>
              </div>

              {renderSubscriptionSection({
                plan: newSubscriptionPlan,
                setPlan: setNewSubscriptionPlan,
                price: newSubscriptionPrice,
                setPrice: setNewSubscriptionPrice,
                commissionRate: newCommissionRate,
                setCommissionRate: setNewCommissionRate,
                expiresAt: newSubscriptionExpiresAt,
                setExpiresAt: setNewSubscriptionExpiresAt,
                autoSuspend: newSubscriptionAutoSuspend,
                setAutoSuspend: setNewSubscriptionAutoSuspend,
                notes: newSubscriptionNotes,
                setNotes: setNewSubscriptionNotes,
              })}

              {/* إعداد تفعيل حسابات عملاء المتجر لأول مرة */}
              <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>تفعيل التحقق بالواتساب لعملاء هذا المتجر عند التسجيل:</span>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'INHERIT', label: `حسب المنصة (${globalVerificationEnabled ? 'مفعّل' : 'معطّل'})` },
                    { key: 'ENABLED', label: '🔐 مفعّل للمتجر' },
                    { key: 'DISABLED', label: '⚡ معطّل للمتجر' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setNewVerificationMode?.(opt.key)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                        (newVerificationMode || 'INHERIT') === opt.key
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 p-3.5 sm:p-4 border-t border-slate-200 bg-white/95 backdrop-blur-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddBranchModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/25 transition-all active:scale-95"
                >
                  إنشاء الفرع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B. Edit Branch Details Modal */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 shrink-0">
              <h3 className="font-black text-sm sm:text-base text-slate-900 truncate">تعديل بيانات: {editingBranch.name}</h3>
              <button 
                type="button"
                onClick={() => setEditingBranch(null)} 
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors shrink-0"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBranch} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overflow-x-hidden flex-1 custom-scrollbar">
              {/* لوجو المطعم */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {editLogoUrl ? (
                    <img
                      src={getFullImageUrl(editLogoUrl)}
                      alt="لوجو"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-100"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">لوجو المطعم</span>
                    <span className="text-[10px] text-slate-500">تحديث شعار الفرع</span>
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-700 border border-purple-500/30 rounded-xl text-xs font-bold transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingEditLogo ? 'جاري الرفع...' : (editLogoUrl ? 'تغيير' : 'رفع لوجو')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingEditLogo}
                    onChange={handleUploadEditLogo}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">اسم المطعم *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  معرف الرابط المباشر للمطعم (Slug / Endpoint)
                </label>
                <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-purple-500" dir="ltr">
                  <span className="text-xs font-mono font-bold text-purple-600 select-none whitespace-nowrap shrink-0">unifood.store/</span>
                  <input
                    type="text"
                    value={editSlug}
                    onChange={e => setEditSlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, ''))}
                    placeholder="shawarma-elreem"
                    className="w-full bg-transparent text-xs text-slate-900 focus:outline-none font-mono"
                    dir="ltr"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">الرابط المباشر للمطعم (مثال: unifood.store/divado أو divado.unifood.store)</p>

                {editingBranch && (
                  <div className="mt-2.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-black text-emerald-950 block truncate">
                          تطبيق المطعم المستقل (APK / WebAPK)
                        </span>
                        <span className="text-[10px] text-emerald-700 font-mono block truncate" dir="ltr">
                          {`/${editSlug || editingBranch.slug || editingBranch.id}/apk`}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                        const apkLink = `${origin}/${editSlug || editingBranch.slug || editingBranch.id}/apk`;
                        try {
                          navigator.clipboard.writeText(apkLink);
                        } catch {}
                        window.open(apkLink, '_blank', 'noopener,noreferrer');
                      }}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-black transition-colors shrink-0 shadow-2xs cursor-pointer flex items-center gap-1 active:scale-95"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>فتح صفحة التطبيق</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">عنوان أو موقع الفرع بالتحديد</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={editAddress}
                      onChange={e => setEditAddress(e.target.value)}
                      placeholder="مثال: شارع النصر، الشيخ زايد"
                      className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">رقم الهاتف للتواصل</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={e => setEditPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* تحديد وتحديث موقع الفرع بالـ GPS */}
              <div className="p-3.5 bg-gradient-to-r from-cyan-50 to-slate-50 border border-cyan-200 rounded-2xl space-y-2.5">
                <div>
                  <span className="text-xs font-bold text-cyan-800 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-cyan-600" />
                    <span>إحداثيات وموقع المطعم بالـ GPS 🛰️</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    تحدد دبوس المطعم في خريطة التتبع المباشر وحساب مسافة التوصيل
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => setLocationPickerTarget('EDIT_BRANCH')}
                    className="w-full py-2.5 px-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-xl text-[11px] sm:text-xs font-black shadow-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">تحديد من الخريطة</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDetectGpsForEditBranch}
                    disabled={detectingEditGps}
                    className="w-full py-2.5 px-2 bg-cyan-600 hover:bg-cyan-700 active:scale-95 text-white rounded-xl text-[11px] sm:text-xs font-black shadow-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Navigation className={`w-3.5 h-3.5 shrink-0 ${detectingEditGps ? 'animate-spin' : ''}`} />
                    <span className="truncate">{detectingEditGps ? 'جاري السحب...' : 'سحب الموقع الحالي'}</span>
                  </button>
                </div>

                {/* Coordinate inputs */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">خط العرض (Lat)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={editLat ?? ''}
                      onChange={e => setEditLat(e.target.value ? parseFloat(e.target.value) : null)}
                      placeholder="30.026200"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">خط الطول (Lng)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={editLng ?? ''}
                      onChange={e => setEditLng(e.target.value ? parseFloat(e.target.value) : null)}
                      placeholder="31.208800"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                {editLat && editLng ? (
                  <div className="pt-2 border-t border-cyan-200/80 flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-emerald-700 font-bold text-[11px] flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>تم ربط الإحداثيات: {editLat.toFixed(4)}, {editLng.toFixed(4)}</span>
                    </span>
                    <div className="flex items-center gap-1.5 mr-auto">
                      <button
                        type="button"
                        onClick={() => setLocationPickerTarget('EDIT_BRANCH')}
                        className="px-2 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                      >
                        تعديل الخريطة 🗺️
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEditLat(null); setEditLng(null); }}
                        className="px-1.5 py-0.5 text-slate-500 hover:text-rose-600 rounded-lg text-[10px] font-bold transition-colors"
                      >
                        مسح
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Delivery Zone & Range Settings */}
              <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-indigo-500" />
                    <span>نطاق وزون التوصيل والطلب للعملاء 🎯</span>
                  </span>
                  <span className="text-[10px] text-slate-500">
                    يحدد نطاق ظهور المطعم للعملاء
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      نطاق التوصيل الأقصى (بالكيلومتر)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={editDeliveryRadiusKm}
                        onChange={e => setEditDeliveryRadiusKm(e.target.value)}
                        placeholder="مثال: 10"
                        className="w-full pr-3.5 pl-9 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">كم</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      نظام تسعير ونطاق التوصيل
                    </label>
                    <select
                      value={editDeliveryType}
                      onChange={e => setEditDeliveryType(e.target.value as 'FIXED' | 'ZONES')}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <option value="FIXED">رسوم موحدة لنطاق المسافة ({editDeliveryFee} ج.م)</option>
                      <option value="ZONES">تخصيص مناطق وأحياء محددة</option>
                    </select>
                  </div>
                </div>

                {editDeliveryType === 'ZONES' && (
                  <div className="space-y-3 pt-3 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">المناطق المخصصة ورسوم التوصيل:</span>
                      {editDeliveryZones.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('هل أنت متأكد من مسح كافة مناطق هذا الفرع؟')) {
                              setEditDeliveryZones([]);
                              setEditingZoneIndex(null);
                            }
                          }}
                          className="text-[10px] text-rose-500 hover:text-rose-700 font-bold transition-colors cursor-pointer"
                        >
                          مسح كافة المناطق
                        </button>
                      )}
                    </div>

                    {/* Responsive Add/Edit Zone Box with Map Location & Range */}
                    <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-2xs">
                      {/* Active Edit Mode Banner */}
                      {editingZoneIndex !== null && (
                        <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-2 text-xs text-amber-800 font-bold animate-fadeIn">
                          <div className="flex items-center gap-1.5">
                            <Edit2 className="w-3.5 h-3.5 text-amber-600" />
                            <span>أنت الآن في وضع تعديل المنطقة رقم {editingZoneIndex + 1}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingZoneIndex(null);
                              setNewZoneName('');
                              setNewZoneFee('10');
                              setNewZoneLat('');
                              setNewZoneLng('');
                              setNewZoneRadius('1500');
                            }}
                            className="text-[10px] text-slate-500 hover:text-slate-800 font-bold underline cursor-pointer"
                          >
                            إلغاء التعديل
                          </button>
                        </div>
                      )}

                      {/* زر فتح الخريطة والبحث التفاعلي */}
                      <button
                        type="button"
                        onClick={() => setLocationPickerTarget('BRANCH_ZONE')}
                        className="w-full py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer shadow-2xs"
                      >
                        <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>🗺️ فتح الخريطة لتحديد موقع المنطقة والتحكم بنطاق التغطية والاتجاهات</span>
                      </button>

                      {newZoneIsDirectional && newZoneDirections && (
                        <div className="p-2 bg-indigo-50 border border-indigo-200 rounded-xl text-[11px] flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 font-bold text-indigo-950 truncate">
                            <Compass className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span className="truncate">تغطية مخصصة:</span>
                            <span className="font-mono text-[10px] text-indigo-700 truncate">
                              ⬆️{newZoneDirections.north > 0 ? formatDistance(newZoneDirections.north) : 'مغلق'} | ➡️{newZoneDirections.east > 0 ? formatDistance(newZoneDirections.east) : 'مغلق'} | ⬇️{newZoneDirections.south > 0 ? formatDistance(newZoneDirections.south) : 'مغلق'} | ⬅️{newZoneDirections.west > 0 ? formatDistance(newZoneDirections.west) : 'مغلق'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLocationPickerTarget('BRANCH_ZONE')}
                            className="text-[10px] font-black text-indigo-700 hover:text-indigo-900 underline shrink-0 cursor-pointer"
                          >
                            تعديل الخريطة
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="اسم المنطقة (مثال: الحي الأول)..."
                          value={newZoneName}
                          onChange={e => setNewZoneName(e.target.value)}
                          className="flex-1 min-w-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors"
                        />
                        <div className="relative w-28 shrink-0">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            placeholder="السعر"
                            value={newZoneFee}
                            onChange={e => setNewZoneFee(e.target.value)}
                            className="w-full pr-2.5 pl-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors text-center"
                          />
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold pointer-events-none">
                            ج.م
                          </span>
                        </div>
                      </div>

                      {/* زر وخيارات تحديد الموقع الجغرافي ونطاق التغطية التلقائي */}
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => setShowZoneGeoSettings((prev: any) => !prev)}
                          className={`w-full py-2 px-3 rounded-xl border text-xs font-black transition-all flex items-center justify-between cursor-pointer ${
                            showZoneGeoSettings
                              ? 'bg-indigo-50/70 border-indigo-200 text-indigo-700'
                              : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Navigation className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span>تحديد الإحداثيات ونطاق التغطية التلقائي (اختياري)</span>
                          </div>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showZoneGeoSettings ? 'rotate-180 text-indigo-600' : 'text-slate-400'}`} />
                        </button>

                        {showZoneGeoSettings && (
                          <div className="mt-2 p-2.5 bg-slate-50 rounded-xl border border-indigo-100 space-y-2.5 text-xs animate-fadeIn">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[11px] font-bold text-slate-700">إحداثيات مركز المنطقة:</span>
                              <button
                                type="button"
                                onClick={handleCaptureZoneGps}
                                disabled={zoneGpsLoading}
                                className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                              >
                                <Crosshair className="w-3 h-3 text-emerald-600" />
                                <span>{zoneGpsLoading ? 'جاري السحب...' : 'سحب موقعي الحالي بالـ GPS'}</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] text-slate-500 font-bold block mb-0.5">خط العرض (Latitude)</label>
                                <input
                                  type="text"
                                  placeholder="مثال: 30.0275"
                                  value={newZoneLat}
                                  onChange={e => setNewZoneLat(e.target.value)}
                                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-500 font-bold block mb-0.5">خط الطول (Longitude)</label>
                                <input
                                  type="text"
                                  placeholder="مثال: 31.2110"
                                  value={newZoneLng}
                                  onChange={e => setNewZoneLng(e.target.value)}
                                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                                />
                              </div>
                            </div>

                            {/* نطاق التغطية: أزرار سريعة + إدخال يدوي حر بالمتر */}
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <label className="text-[10px] text-slate-600 font-bold">نطاق التغطية التلقائي (نصف القطر):</label>
                              </div>
                              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                                {[
                                  { label: '500 م', val: '500' },
                                  { label: '1 كم', val: '1000' },
                                  { label: '1.5 كم', val: '1500' },
                                  { label: '2 كم', val: '2000' },
                                  { label: '3 كم', val: '3000' },
                                  { label: '5 كم', val: '5000' },
                                ].map(p => (
                                  <button
                                    key={p.val}
                                    type="button"
                                    onClick={() => setNewZoneRadius(p.val)}
                                    className={`py-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer text-center ${
                                      newZoneRadius === p.val
                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {p.label}
                                  </button>
                                ))}
                              </div>

                              {/* حقل إدخال يدوي لأي نطاق رقمي مخصص بالمتر مع مؤشر كم */}
                              <div className="relative mt-2">
                                <input
                                  type="number"
                                  min="50"
                                  step="50"
                                  placeholder="أو اكتب النطاق بالمتر (مثال: 1200)..."
                                  value={newZoneRadius}
                                  onChange={e => setNewZoneRadius(e.target.value)}
                                  className="w-full pr-3 pl-20 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                                />
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-indigo-700 font-mono bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md pointer-events-none">
                                  {parseFloat(newZoneRadius) >= 1000 ? `${(parseFloat(newZoneRadius) / 1000).toFixed(2)} كم` : `${newZoneRadius || 0} م`}
                                </span>
                              </div>

                              <p className="text-[10px] text-slate-500 mt-1.5">
                                💡 عندما يطلب العميل وهو متواجد في هذا النطاق، سيتم اختيار هذه المنطقة له تلقائياً بسعر توصيلها!
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        {editingZoneIndex !== null && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingZoneIndex(null);
                              setNewZoneName('');
                              setNewZoneFee('10');
                              setNewZoneLat('');
                              setNewZoneLng('');
                              setNewZoneRadius('1500');
                            }}
                            className="h-10 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
                          >
                            إلغاء التعديل
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (!newZoneName.trim()) {
                              alert('يرجى إدخال اسم المنطقة أولاً');
                              return;
                            }
                            const lat = parseFloat(newZoneLat);
                            const lng = parseFloat(newZoneLng);
                            const radius = parseFloat(newZoneRadius) || 1500;
                            const formattedName = formatZoneWithGeo(
                              newZoneName.trim(),
                              !isNaN(lat) ? lat : null,
                              !isNaN(lng) ? lng : null,
                              radius,
                              newZoneIsDirectional ? newZoneDirections : null
                            );
                            const feeVal = parseFloat(newZoneFee) || 10;

                            if (editingZoneIndex !== null) {
                              setEditDeliveryZones((prev: any) => prev.map((z: any, idx: any) => idx === editingZoneIndex ? { name: formattedName, fee: feeVal } : z));
                              setEditingZoneIndex(null);
                            } else {
                              setEditDeliveryZones((prev: any) => [...prev, { name: formattedName, fee: feeVal }]);
                            }

                            setNewZoneName('');
                            setNewZoneLat('');
                            setNewZoneLng('');
                            setNewZoneRadius('1500');
                            setNewZoneDirections(null);
                            setNewZoneIsDirectional(false);
                            setShowZoneGeoSettings(false);
                          }}
                          className={`flex-1 h-10 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer ${
                            editingZoneIndex !== null
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95'
                          }`}
                        >
                          {editingZoneIndex !== null ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>✓ حفظ تعديل المنطقة</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>إضافة منطقة للفرع</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Added Zones Section: Collapsible Dropdown Menu with Edit & Delete */}
                    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                      {/* Dropdown Toggle Header */}
                      <button
                        type="button"
                        onClick={() => setIsZonesDropdownOpen((prev: any) => !prev)}
                        className="w-full px-3.5 py-2.5 bg-slate-50/90 hover:bg-slate-100/80 flex items-center justify-between gap-2 transition-colors cursor-pointer text-right"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                            <MapPin className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-slate-900">
                              المناطق المضافة للفرع
                            </div>
                            <div className="text-[10px] text-slate-500 font-bold mt-0.5">
                              {editDeliveryZones.length === 0 ? 'لا توجد مناطق حالياً' : `${editDeliveryZones.length} مناطق مسجلة`}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-black text-indigo-600 px-2 py-0.5 bg-indigo-50 border border-indigo-100 rounded-lg">
                            {isZonesDropdownOpen ? 'طي' : 'عرض'}
                          </span>
                          <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isZonesDropdownOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                          </div>
                        </div>
                      </button>

                      {/* Dropdown Content */}
                      {isZonesDropdownOpen && (
                        <div className="p-2.5 space-y-2 border-t border-slate-100 bg-white animate-fadeIn">
                          {editDeliveryZones.length > 4 && (
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                placeholder="بحث في المناطق المضافة..."
                                value={zoneSearchFilter}
                                onChange={e => setZoneSearchFilter(e.target.value)}
                                className="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-400"
                              />
                            </div>
                          )}

                          {editDeliveryZones.length === 0 ? (
                            <div className="text-center py-4 text-slate-400 text-xs bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                              لم يتم إضافة مناطق مخصصة بعد. أضف المناطق وأسعار توصيلها أعلاه.
                            </div>
                          ) : (
                            <div className="max-h-72 overflow-y-auto space-y-2 pr-0.5 custom-scrollbar">
                              {editDeliveryZones
                                .map((z: any, idx: any) => ({ ...z, originalIndex: idx }))
                                .filter((z: any) => !zoneSearchFilter.trim() || extractZoneGeo(z.name).cleanName.toLowerCase().includes(zoneSearchFilter.toLowerCase()))
                                .map((z: any) => {
                                  const geo = extractZoneGeo(z.name);
                                  const isCurrentlyEditing = editingZoneIndex === z.originalIndex;
                                  return (
                                    <div
                                      key={z.originalIndex}
                                      className={`p-3 rounded-2xl border transition-all ${
                                        isCurrentlyEditing
                                          ? 'bg-amber-50/90 border-amber-300 ring-2 ring-amber-200/50'
                                          : 'bg-slate-50/80 hover:bg-slate-50 border-slate-200/80 shadow-2xs'
                                      }`}
                                    >
                                      {/* السطر الأول: الرقم، اسم المنطقة، وسعر التوصيل */}
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <span className="w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 text-xs font-mono font-black">
                                            {z.originalIndex + 1}
                                          </span>
                                          <div className="min-w-0">
                                            <span className="text-xs font-black text-slate-900 block truncate">
                                              {geo.cleanName}
                                            </span>
                                          </div>
                                        </div>
                                        <span className="px-2.5 py-0.5 bg-indigo-100/70 text-indigo-800 border border-indigo-200/60 rounded-lg text-[11px] font-mono font-black shrink-0">
                                          {z.fee} ج.م
                                        </span>
                                      </div>

                                      {/* السطر الثاني: شارات النطاق الجغرافي */}
                                      <div className="flex items-center gap-1.5 flex-wrap mt-2 pr-8">
                                        {geo.lat && geo.lng ? (
                                          <>
                                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-[10px] font-black shrink-0 flex items-center gap-1">
                                              <MapPin className="w-2.5 h-2.5 text-emerald-600" />
                                              <span>نطاق {(geo.radiusMeters ? geo.radiusMeters / 1000 : 1.5).toFixed(1)} كم</span>
                                            </span>
                                            {geo.isDirectional && (
                                              <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-md text-[10px] font-black shrink-0 flex items-center gap-1">
                                                <Compass className="w-2.5 h-2.5 text-purple-600" />
                                                <span>مخصص بالاتجاهات</span>
                                              </span>
                                            )}
                                          </>
                                        ) : (
                                          <span className="px-2 py-0.5 bg-slate-200/70 text-slate-600 rounded-md text-[10px] font-bold shrink-0">
                                            توصيل عادي (بدون إحداثيات)
                                          </span>
                                        )}
                                      </div>

                                      {/* السطر الثالث: أزرار التحكم (الخريطة، تعديل، حذف) مفصولة تماماً في شريط خاص لمنع أي تداخل */}
                                      <div className="flex items-center justify-end gap-1.5 pt-2 mt-2.5 border-t border-slate-200/60 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingZoneIndex(z.originalIndex);
                                            setNewZoneName(geo.cleanName);
                                            setNewZoneFee(String(z.fee));
                                            setNewZoneLat(geo.lat ? String(geo.lat) : '');
                                            setNewZoneLng(geo.lng ? String(geo.lng) : '');
                                            setNewZoneRadius(geo.radiusMeters ? String(geo.radiusMeters) : '1500');
                                            setNewZoneDirections(geo.directions || null);
                                            setNewZoneIsDirectional(Boolean(geo.isDirectional));
                                            setShowZoneGeoSettings(true);
                                            setLocationPickerTarget('BRANCH_ZONE');
                                          }}
                                          className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer"
                                          title="فتح الخريطة وعرض نطاق هذه المنطقة"
                                        >
                                          <MapPin className="w-3 h-3 text-purple-600" />
                                          <span>الخريطة والنطاق</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingZoneIndex(z.originalIndex);
                                            setNewZoneName(geo.cleanName);
                                            setNewZoneFee(String(z.fee));
                                            setNewZoneLat(geo.lat ? String(geo.lat) : '');
                                            setNewZoneLng(geo.lng ? String(geo.lng) : '');
                                            setNewZoneRadius(geo.radiusMeters ? String(geo.radiusMeters) : '1500');
                                            setNewZoneDirections(geo.directions || null);
                                            setNewZoneIsDirectional(Boolean(geo.isDirectional));
                                            setShowZoneGeoSettings(Boolean(geo.lat && geo.lng));
                                          }}
                                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer"
                                          title="تعديل هذه المنطقة"
                                        >
                                          <Edit2 className="w-3 h-3 text-indigo-600" />
                                          <span>تعديل</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (editingZoneIndex === z.originalIndex) {
                                              setEditingZoneIndex(null);
                                            }
                                            setEditDeliveryZones((prev: any) => prev.filter((_: any, i: any) => i !== z.originalIndex));
                                          }}
                                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer"
                                          title="حذف هذه المنطقة"
                                        >
                                          <Trash2 className="w-3 h-3 text-rose-600" />
                                          <span>حذف</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">رسوم التوصيل الافتراضية للفرع (ج.م)</label>
                <div className="relative">
                  <Coins className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    value={editDeliveryFee}
                    onChange={e => setEditDeliveryFee(e.target.value)}
                    className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">وقت بدء العمل (فتح المطعم)</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="time"
                      value={editOpeningTime}
                      onChange={e => setEditOpeningTime(e.target.value)}
                      style={{ colorScheme: 'light' }}
                      className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono cursor-pointer"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">وقت إغلاق العمل اليومي</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="time"
                      value={editClosingTime}
                      onChange={e => setEditClosingTime(e.target.value)}
                      style={{ colorScheme: 'light' }}
                      className="w-full pr-9 pl-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">أيام العمل المتاحة للفرع</label>
                  <span className="text-[11px] text-purple-700 font-bold">
                    {editWorkingDays ? editWorkingDays.split(',').filter(Boolean).length : 0} أيام محددة
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map(day => {
                    const isSelected = (editWorkingDays || '')
                      .split(',')
                      .map((d: any) => d.trim().toUpperCase())
                      .includes(day.key);
                    return (
                      <button
                        type="button"
                        key={day.key}
                        onClick={() => {
                          const current = (editWorkingDays || '')
                            .split(',')
                            .map((d: any) => d.trim().toUpperCase())
                            .filter(Boolean);
                          let nextDays: string[];
                          if (current.includes(day.key)) {
                            nextDays = current.filter((d: any) => d !== day.key);
                          } else {
                            nextDays = DAYS_OF_WEEK.map(d => d.key).filter(k => current.includes(k) || k === day.key);
                          }
                          setEditWorkingDays(nextDays.join(','));
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 active:scale-95 ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-500 shadow-sm shadow-purple-600/30'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white shrink-0" />}
                        <span>{day.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 pt-1 flex-wrap border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setEditWorkingDays(DAYS_OF_WEEK.map(d => d.key).join(','))}
                    className="text-[11px] text-purple-700 hover:text-purple-900 underline underline-offset-2 transition-colors font-medium"
                  >
                    طوال الأسبوع (7 أيام)
                  </button>
                  <span className="text-slate-400 text-[10px]">•</span>
                  <button
                    type="button"
                    onClick={() => setEditWorkingDays(['SUN', 'MON', 'TUE', 'WED', 'THU'].join(','))}
                    className="text-[11px] text-purple-700 hover:text-purple-900 underline underline-offset-2 transition-colors font-medium"
                  >
                    أيام الدراسة (الأحد - الخميس)
                  </button>
                  <span className="text-slate-400 text-[10px]">•</span>
                  <button
                    type="button"
                    onClick={() => setEditWorkingDays(['FRI', 'SAT'].join(','))}
                    className="text-[11px] text-purple-700 hover:text-purple-900 underline underline-offset-2 transition-colors font-medium"
                  >
                    عطلة نهاية الأسبوع (الجمعة والسبت)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">حالة التشغيل اللحظية للفرع</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditOperationalStatus('OPEN')}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 active:scale-95 ${
                      editOperationalStatus === 'OPEN'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm ring-1 ring-emerald-500'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-black">مفتوح للطلب</span>
                    <span className="text-[9px] opacity-75">يستقبل الطلبات</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditOperationalStatus('BUSY')}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 active:scale-95 ${
                      editOperationalStatus === 'BUSY'
                        ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-sm ring-1 ring-amber-500'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="text-xs font-black">ضغط طلبات</span>
                    <span className="text-[9px] opacity-75">مغلق مؤقتاً</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditOperationalStatus('CLOSED')}
                    className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 active:scale-95 ${
                      editOperationalStatus === 'CLOSED'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-sm ring-1 ring-rose-500'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="text-xs font-black">مغلق تماماً</span>
                    <span className="text-[9px] opacity-75">خارج أوقات العمل</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  editAllowDelivery
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-xs ring-1 ring-purple-400/30'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}>
                  <input
                    type="checkbox"
                    checked={editAllowDelivery}
                    onChange={e => setEditAllowDelivery(e.target.checked)}
                    className="w-4 h-4 rounded text-purple-600 focus:ring-0 bg-white border-slate-200 cursor-pointer"
                  />
                  <div className="flex items-center gap-2">
                    <Truck className={`w-4 h-4 ${editAllowDelivery ? 'text-purple-600' : 'text-slate-500'}`} />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">إتاحة خدمة التوصيل</span>
                      <span className="text-[10px] text-slate-500">توصيل الطلبات للعنوان المحدد</span>
                    </div>
                  </div>
                </label>

                <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  editAllowPickup
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-xs ring-1 ring-purple-400/30'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}>
                  <input
                    type="checkbox"
                    checked={editAllowPickup}
                    onChange={e => setEditAllowPickup(e.target.checked)}
                    className="w-4 h-4 rounded text-purple-600 focus:ring-0 bg-white border-slate-200 cursor-pointer"
                  />
                  <div className="flex items-center gap-2">
                    <ShoppingBag className={`w-4 h-4 ${editAllowPickup ? 'text-purple-600' : 'text-slate-500'}`} />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">إتاحة الاستلام من الفرع</span>
                      <span className="text-[10px] text-slate-500">الاستلام المباشر ذاتياً من المنفذ</span>
                    </div>
                  </div>
                </label>
              </div>

              {/* حسابات مدير المطعم والكاشير + رمز قفل الإعدادات */}
              <div className="p-3.5 bg-purple-50/80 border border-purple-200 rounded-2xl space-y-3.5">
                <div className="space-y-2">
                  <div>
                    <span className="text-xs font-black text-purple-900 flex items-center gap-1.5">
                      <span>👔</span>
                      <span>حساب مدير المطعم (لوحة تحكم المدير /manager):</span>
                    </span>
                    <span className="text-[10px] text-purple-700 block mt-0.5">
                      للتحكم في المنيو، الأسعار، العروض، الكاش باك، والتقارير المالية
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">اسم مستخدم المدير</label>
                      <input
                        type="text"
                        value={editManagerUsername}
                        onChange={(e: any) => setEditManagerUsername(e.target.value)}
                        placeholder="مثال: divado_mgr"
                        className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">كلمة مرور المدير (الجديدة)</label>
                      <input
                        type="password"
                        value={editManagerPassword}
                        onChange={(e: any) => setEditManagerPassword(e.target.value)}
                        placeholder="اتركها فارغة للإبقاء على الحالية"
                        className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-purple-200/70 space-y-2">
                  <div>
                    <span className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                      <span>🖥️</span>
                      <span>حساب الكاشير واستقبال الطلبات (POS):</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">اسم مستخدم الكاشير</label>
                      <input
                        type="text"
                        value={editPosUsername}
                        onChange={(e: any) => setEditPosUsername(e.target.value)}
                        placeholder="مثال: divado_pos"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">كلمة مرور الكاشير (الجديدة)</label>
                      <input
                        type="password"
                        value={editPosPassword}
                        onChange={(e: any) => setEditPosPassword(e.target.value)}
                        placeholder="اتركها فارغة للإبقاء على الحالية"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* رمز قفل إعدادات وتحكمات الفرع */}
                <div className="pt-2.5 border-t border-purple-200/70 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                    <label className="block text-xs font-black text-slate-800">كلمة مرور قفل إعدادات وتحكمات الفرع (Settings Password / PIN)</label>
                  </div>
                  <input
                    type="text"
                    value={editSettingsPassword}
                    onChange={(e: any) => setEditSettingsPassword(e.target.value)}
                    placeholder="مثال: 1234 أو كود سري"
                    className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-mono font-bold"
                  />
                  <span className="text-[10px] text-slate-500 block leading-relaxed">
                    💡 تمنع الكاشير من فتح شاشة «بيانات الفرع والدفع والتحكمات» إلا بإدخال هذا الرمز (اتركها فارغة لإتاحة الدخول دون رمز).
                  </span>
                </div>
              </div>

              {/* برنامج الكاش باك للفرع */}
              <div className="p-3.5 bg-gradient-to-r from-emerald-50/80 via-teal-50/60 to-emerald-50/80 border border-emerald-200/80 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-sm shadow-xs">
                      💰
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-800">برنامج الكاش باك والنقاط للفرع</label>
                      <span className="text-[10px] text-slate-500 block">إرجاع نسبة من قيمة كل طلب كنقاط كاش باك للعميل</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editCashbackEnabled}
                      onChange={e => setEditCashbackEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                {editCashbackEnabled && (
                  <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-700">نسبة الكاش باك:</span>
                    <div className="flex items-center gap-1.5 w-32">
                      <input
                        type="number"
                        min="0.5"
                        max="100"
                        step="0.5"
                        value={editCashbackPercentage}
                        onChange={e => setEditCashbackPercentage(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900 text-center font-mono focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="text-xs font-black text-emerald-800">%</span>
                    </div>
                  </div>
                )}
              </div>

              {/* نمط واجهة العرض للعملاء (مطعم / سوبر ماركت) */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-2">
                <div>
                  <span className="text-xs font-black text-indigo-950 block">
                    نمط واجهة العرض للعملاء (نوع المتجر):
                  </span>
                  <span className="text-[10px] text-slate-600 block mt-0.5">
                    في وضع السوبر ماركت تظهر الأقسام ككروت، وعند فتح القسم تظهر أقسامه الفرعية ومنتجاته.
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'RESTAURANT', title: '🍔 واجهة مطعم', desc: 'عرض المنيو التقليدي للمطاعم' },
                    { key: 'MARKET', title: '🛒 واجهة سوبر ماركت', desc: 'كروت أقسام رئيسية وفرعية' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditStoreDisplayMode?.(opt.key)}
                      className={`p-2.5 rounded-xl text-right border transition-all cursor-pointer ${
                        (editStoreDisplayMode || 'RESTAURANT') === opt.key
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      <div className="text-[11px] font-black">{opt.title}</div>
                      <div className={`text-[10px] mt-0.5 ${(editStoreDisplayMode || 'RESTAURANT') === opt.key ? 'text-indigo-100' : 'text-slate-500'}`}>
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-indigo-200/70 space-y-2">
                  <label className="flex items-center justify-between gap-2 text-[11px] font-black text-indigo-950 cursor-pointer">
                    <span>🎲 تفعيل خاصية &quot;مش عارف تختار؟&quot; للعملاء</span>
                    <input
                      type="checkbox"
                      checked={editRecommenderEnabled !== false}
                      onChange={(e) => setEditRecommenderEnabled?.(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                  </label>
                  <input
                    type="text"
                    value={editSupportPhone || ''}
                    onChange={(e) => setEditSupportPhone?.(e.target.value)}
                    placeholder="رقم واتساب البلاغات والشكاوى الخاص بالفرع (اختياري)"
                    className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-mono text-slate-900"
                  />
                </div>
              </div>

              {renderSubscriptionSection({
                plan: editSubscriptionPlan,
                setPlan: setEditSubscriptionPlan,
                price: editSubscriptionPrice,
                setPrice: setEditSubscriptionPrice,
                commissionRate: editCommissionRate,
                setCommissionRate: setEditCommissionRate,
                expiresAt: editSubscriptionExpiresAt,
                setExpiresAt: setEditSubscriptionExpiresAt,
                autoSuspend: editSubscriptionAutoSuspend,
                setAutoSuspend: setEditSubscriptionAutoSuspend,
                notes: editSubscriptionNotes,
                setNotes: setEditSubscriptionNotes,
              })}

              {/* التحكم المنفصل في تفعيل حسابات العملاء عبر الواتساب لهذا المتجر */}
              <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2.5">
                <div>
                  <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>تفعيل التحقق بالواتساب لعملاء هذا المتجر عند التسجيل لأول مرة:</span>
                  </span>
                  <span className="text-[10px] text-slate-600 block mt-0.5">
                    تحكم منفصل لهذا المتجر، ويمكن لمدير المطعم أيضاً ربط واتساب مطعمه وتغيير هذا الخيار من لوحة <code>/manager</code>.
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'INHERIT', label: `حسب المنصة (${globalVerificationEnabled ? 'مفعّل' : 'معطّل'})` },
                    { key: 'ENABLED', label: '🔐 مفعّل للمتجر' },
                    { key: 'DISABLED', label: '⚡ معطّل للمتجر' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditVerificationMode?.(opt.key)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                        (editVerificationMode || 'INHERIT') === opt.key
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 p-3.5 sm:p-4 border-t border-slate-200 bg-white/95 backdrop-blur-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/25 transition-all active:scale-95"
                >
                  حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* C. Payment Config Modal */}
      {editingPaymentBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 shrink-0">
              <h3 className="font-black text-sm sm:text-base text-slate-900 truncate">طرق الدفع: {editingPaymentBranch.name}</h3>
              <button 
                type="button"
                onClick={() => setEditingPaymentBranch(null)} 
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors shrink-0"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentSettings} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overflow-x-hidden flex-1 custom-scrollbar">
              {/* Cash */}
              <div className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-slate-900 block">الدفع كاش عند الاستلام</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                      إجباري دائم
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">يقوم العميل بالدفع نقداً لمندوب المطعم أو الكاشير (مفعّل دائماً لجميع الفروع)</span>
                </div>
                <input
                  type="checkbox"
                  checked={true}
                  disabled={true}
                  className="w-4 h-4 rounded text-emerald-600 cursor-not-allowed opacity-80"
                />
              </div>

              {/* Vodafone Cash */}
              <div className="p-3 bg-slate-100 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-rose-700">فودافون كاش ومحافظ الهاتف</span>
                  <input
                    type="checkbox"
                    checked={vodafoneCashEnabled}
                    onChange={e => setVodafoneCashEnabled(e.target.checked)}
                    className="w-4 h-4 rounded text-rose-600"
                  />
                </div>
                {vodafoneCashEnabled && (
                  <input
                    type="tel"
                    value={vodafoneCashNumber}
                    onChange={e => setVodafoneCashNumber(e.target.value)}
                    placeholder="رقم محفظة كاش الخاصة بالمطعم (مثال: 01012345678)"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono"
                  />
                )}
              </div>

              {/* InstaPay */}
              <div className="p-3 bg-slate-100 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-indigo-700">إنستاباي (InstaPay)</span>
                  <input
                    type="checkbox"
                    checked={instapayEnabled}
                    onChange={e => setInstapayEnabled(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                </div>
                {instapayEnabled && (
                  <input
                    type="text"
                    value={instapayHandle}
                    onChange={e => setInstapayHandle(e.target.value)}
                    placeholder="معرف إنستاباي للمطعم (مثال: restaurant@instapay)"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono"
                  />
                )}
              </div>

              {/* Card */}
              <div className="p-3 bg-slate-100 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-xs text-emerald-700 block">بطاقات بنكية أونلاين (Visa / MasterCard)</span>
                  <span className="text-[11px] text-slate-500">بوابة الدفع الإلكتروني</span>
                </div>
                <input
                  type="checkbox"
                  checked={cardEnabled}
                  onChange={e => setCardEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600"
                />
              </div>

              {/* طريقة تحصيل المحافظ الإلكترونية وإنستاباي (3 أوضاع) */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl space-y-2.5">
                <div>
                  <span className="font-bold text-xs text-indigo-950 block">سياسة تأكيد الدفع للمحافظ وإنستاباي</span>
                  <span className="text-[11px] text-indigo-800 block mt-0.5">
                    اختر متى يرفع العميل صورة إيصال التحويل عند اختيار فودافون كاش أو إنستاباي:
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {[
                    {
                      key: 'BEFORE_ORDER',
                      title: '🔒 إلزام الدفع ورفع الإيصال قبل إتمام الطلب',
                      desc: 'لا يمكن إرسال الطلب إلا بعد إدخال رقم المحفظة ورفع صورة الإيصال',
                    },
                    {
                      key: 'AFTER_ORDER',
                      title: '🧾 إتمام الطلب أولاً ثم رفع الإيصال بعد الطلب',
                      desc: 'يتم تأكيد الطلب أولاً ويرفع العميل صورة الإيصال من شاشة متابعة الطلب',
                    },
                    {
                      key: 'WITH_DRIVER',
                      title: '🛵 الدفع والتحويل عند الاستلام مع الطيار',
                      desc: 'يُعرض الرقم للتحويل المباشر مع الطيار بدون رفع إيصال',
                    },
                  ].map((modeOpt) => {
                    const currentMode =
                      paymentProofMode || (requirePaymentProof ? 'BEFORE_ORDER' : 'WITH_DRIVER');
                    const active = currentMode === modeOpt.key;
                    return (
                      <button
                        key={modeOpt.key}
                        type="button"
                        onClick={() => {
                          setPaymentProofMode?.(modeOpt.key);
                          setRequirePaymentProof(modeOpt.key === 'BEFORE_ORDER');
                        }}
                        className={`w-full p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        <div className="font-black text-[11px]">{modeOpt.title}</div>
                        <div className={`text-[10px] mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                          {modeOpt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingPaymentBranch(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
                >
                  حفظ طرق الدفع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* D. Desktop Credentials Modal */}
      {editingCredentialsBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[92vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div>
                <h3 className="font-black text-base text-slate-900">إدارة حسابات الفرع: {editingCredentialsBranch.name}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">فصل حساب الكاشير واستقبال الطلبات عن حساب مدير المطعم</p>
              </div>
              <button 
                onClick={() => setEditingCredentialsBranch(null)} 
                className="text-slate-500 hover:text-slate-900 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCredentials} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                
                {/* 1. حساب كاشير واستقبال الطلبات */}
                <div className="p-4 bg-slate-50/90 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                    <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                      🖥️
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900">حساب كاشير واستقبال طلبات الفرع (POS & Kitchen)</h4>
                      <p className="text-[10px] text-slate-500">خاص بتطبيق الديسكتوب وشاشة استلام وتجهيز الطلبات</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">اسم مستخدم الكاشير *</label>
                    <input
                      type="text"
                      required
                      value={credPosUsername}
                      onChange={e => setCredPosUsername(e.target.value)}
                      placeholder="مثال: divado_pos"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">كلمة مرور الكاشير الجديدة</label>
                    <input
                      type="password"
                      value={credPosPassword}
                      onChange={e => setCredPosPassword(e.target.value)}
                      placeholder="اتركها فارغة للإبقاء على كلمة المرور الحالية"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>

                {/* 2. حساب مدير المطعم */}
                <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-purple-200/80">
                    <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">
                      👔
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-purple-950">حساب مدير المطعم (لوحة الإدارة والتحكم)</h4>
                      <p className="text-[10px] text-purple-700">خاص بـ /manager (إدارة الكاش باك، المنيو، التقارير والمبيعات)</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">اسم مستخدم مدير المطعم *</label>
                    <input
                      type="text"
                      required
                      value={credManagerUsername}
                      onChange={e => setCredManagerUsername(e.target.value)}
                      placeholder="مثال: divado_manager"
                      className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">كلمة مرور مدير المطعم الجديدة</label>
                    <input
                      type="password"
                      value={credManagerPassword}
                      onChange={e => setCredManagerPassword(e.target.value)}
                      placeholder="اتركها فارغة للإبقاء على كلمة المرور الحالية"
                      className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                    />
                  </div>
                </div>

                {/* 3. رمز قفل الإعدادات */}
                <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-1.5">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    <label className="block text-xs font-bold text-slate-800">رمز قفل الإعدادات من شاشة الكاشير (Settings PIN)</label>
                  </div>
                  <input
                    type="text"
                    value={credSettingsPassword}
                    onChange={e => setCredSettingsPassword(e.target.value)}
                    placeholder="مثال: 1234 أو كود سري"
                    className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    🔐 يمنع الكاشير من فتح إعدادات الدفع وبيانات الفرع دون إذن الإدارة (اتركه فارغاً للدخول بدون رمز).
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingCredentialsBranch(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
                >
                  حفظ وتحديث الحسابات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View & Unblock Branch Blocked Customers */}
      {viewingBlockedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-slate-900 truncate">
                    العملاء المحظورون: {viewingBlockedBranch.name}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {branchBlockedList.length} عميل محظور في هذا الفرع
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingBlockedBranch(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors shrink-0"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1 custom-scrollbar">
              {loadingBranchBlocked ? (
                <div className="p-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                  <RotateCw className="w-4 h-4 animate-spin text-rose-600" />
                  <span>جاري تحميل العملاء المحظورين...</span>
                </div>
              ) : branchBlockedList.length === 0 ? (
                <div className="p-8 text-center bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-1.5">
                  <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-xs font-black text-emerald-950">لا يوجد عملاء محظورين في هذا المطعم</p>
                  <p className="text-[11px] text-emerald-800">جميع العملاء يمكنهم الطلب من هذا الفرع دون أي قيود.</p>
                </div>
              ) : (
                branchBlockedList.map((customer: any) => (
                  <div
                    key={customer.userId}
                    className="p-3.5 bg-rose-50/30 border border-rose-200 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-xs text-slate-900">{customer.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                          🚫 محظور
                        </span>
                        {customer.orderCount > 0 && (
                          <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded-full">
                            {customer.orderCount} طلبات
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono font-bold text-slate-600 dir-ltr text-right">
                        {customer.phone}
                      </div>
                      {customer.notes && (
                        <div className="text-[11px] text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block">
                          ملاحظة: {customer.notes}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdminUnblockCustomer(customer.userId, customer.name)}
                      disabled={unblockingBranchUserId === customer.userId}
                      className="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 border border-emerald-300 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 shadow-2xs transition-all active:scale-95"
                    >
                      {unblockingBranchUserId === customer.userId ? (
                        <RotateCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span>فك الحظر</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-end p-4 border-t border-slate-200 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setViewingBlockedBranch(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* D2. Bulk Menu Import Modal (Excel / CSV) */}
      <BulkMenuImportModal
        branch={bulkImportBranch}
        branches={branches}
        isOpen={!!bulkImportBranch}
        onClose={() => setBulkImportBranch(null)}
        onSuccess={() => {
          setBulkImportBranch(null);
          fetchDashboardData();
        }}
      />

      {/* D3. Menu Reorder Modal (Categories & Items Display Order) */}
      <AdminMenuReorderModal
        branch={reorderMenuBranch}
        branches={branches}
        isOpen={!!reorderMenuBranch}
        onClose={() => setReorderMenuBranch(null)}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />
    </>
  );
};
