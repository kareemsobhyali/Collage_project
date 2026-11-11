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


export const AdminSystemAndUtilityModals: React.FC<any> = ({
  phone,
  password,
  showAddWhatsAppModal,
  setShowAddWhatsAppModal,
  editingWhatsAppAccount,
  activeQrAccount,
  setActiveQrAccount,
  waAccName,
  setWaAccName,
  waAccSendOtp,
  setWaAccSendOtp,
  waAccSendAdminAlerts,
  setWaAccSendAdminAlerts,
  waAccSendCustomerOrders,
  setWaAccSendCustomerOrders,
  waAccBranchId,
  setWaAccBranchId,
  waAccIsDefault,
  setWaAccIsDefault,
  showFactoryResetModal,
  setShowFactoryResetModal,
  factoryResetPassword,
  setFactoryResetPassword,
  factoryResetLoading,
  factoryResetError,
  setFactoryResetError,
  factoryResetSuccess,
  branches,
  orders,
  students,
  setStudents,
  orderBranchFilter,
  setOrderBranchFilter,
  showAddDriverModal,
  setShowAddDriverModal,
  editingDriver,
  driverName,
  setDriverName,
  driverPhone,
  setDriverPhone,
  driverUsername,
  setDriverUsername,
  driverPassword,
  setDriverPassword,
  driverIsAllBranches,
  setDriverIsAllBranches,
  driverSelectedBranchIds,
  setDriverSelectedBranchIds,
  driverIsActive,
  setDriverIsActive,
  savingDriver,
  driverFormError,
  adminCancellingOrder,
  setAdminCancellingOrder,
  adminCancelReason,
  setAdminCancelReason,
  adminConfirmDialog,
  setAdminConfirmDialog,
  financeBranchFilter,
  setFinanceBranchFilter,
  selectedDriverOrdersModal,
  setSelectedDriverOrdersModal,
  editingStudentWallet,
  setEditingStudentWallet,
  editStudentBalance,
  setEditStudentBalance,
  editStudentPoints,
  setEditStudentPoints,
  editStudentNotes,
  setEditStudentNotes,
  editStudentBlocked,
  setEditStudentBlocked,
  editStudentPassword,
  setEditStudentPassword,
  savingStudentWallet,
  showOrderBranchSelectModal,
  setShowOrderBranchSelectModal,
  showFinanceBranchSelectModal,
  setShowFinanceBranchSelectModal,
  showAdminExitDialog,
  setShowAdminExitDialog,
  newAddress,
  setNewAddress,
  newLat,
  setNewLat,
  newLng,
  setNewLng,
  locationPickerTarget,
  setLocationPickerTarget,
  editName,
  editAddress,
  setEditAddress,
  editLat,
  setEditLat,
  editLng,
  setEditLng,
  newZoneName,
  setNewZoneName,
  newZoneLat,
  setNewZoneLat,
  newZoneLng,
  setNewZoneLng,
  newZoneRadius,
  setNewZoneRadius,
  newZoneDirections,
  setNewZoneDirections,
  setNewZoneIsDirectional,
  setShowZoneGeoSettings,
  globalZoneName,
  setGlobalZoneName,
  globalZoneLat,
  setGlobalZoneLat,
  globalZoneLng,
  setGlobalZoneLng,
  globalZoneRadius,
  setGlobalZoneRadius,
  globalZoneDirections,
  setGlobalZoneDirections,
  setGlobalZoneIsDirectional,
  setShowGlobalZoneGeo,
  handleSaveDriver,
  handleSaveWhatsAppAccount,
  handleRefreshWhatsAppQr,
  handleExecuteFactoryReset,
  handleSaveStudentWallet,
  handleLogout,
  handleAdminUpdateOrderStatus,
}) => {
  return (
    <>
      {/* WhatsApp Multi-Account QR Code Modal */}
      {activeQrAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md my-auto flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  📱
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">ربط حساب الواتساب: {activeQrAccount.name}</h3>
                  <span className="text-[11px] text-slate-500">مسح رمز الاستجابة السريعة (QR) عبر هاتفك</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveQrAccount(null)}
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 text-center space-y-5">
              {activeQrAccount.isConnected ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-3xl mx-auto">
                    ✅
                  </div>
                  <div>
                    <h4 className="text-base font-black text-emerald-700">الرقم متصل ويعمل بنجاح!</h4>
                    <span className="text-xs text-slate-600 font-mono block mt-1">
                      الرقم النشط: {activeQrAccount.phoneNumber || 'متصل'}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-2">
                      تم حفظ الجلسة وتأكيد الاتصال. الحساب جاهز لإرسال الرسائل المخصصة له.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveQrAccount(null)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs transition-colors"
                  >
                    تم، إغلاق النافذة
                  </button>
                </div>
              ) : activeQrAccount.qrCode ? (
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60 text-[11px] font-bold">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span>وجّه كاميرا الهاتف لمسح الرمز أدناه</span>
                  </div>

                  <div className="bg-white p-4 rounded-3xl inline-block shadow-2xl border-4 border-emerald-500/30">
                    <img
                      src={activeQrAccount.qrCode}
                      alt="WhatsApp QR Code"
                      className="w-56 h-56 mx-auto object-contain"
                    />
                  </div>

                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-right text-xs text-slate-600 space-y-1.5">
                    <span className="font-black text-emerald-400 block text-xs">خطوات الربط في 10 ثوانٍ:</span>
                    <p>1. افتح تطبيق واتساب على الهاتف الذي يحمل الشريحة المخصصة لهذا الحساب.</p>
                    <p>2. اضغط على القائمة ➔ <strong>الأجهزة المرتبطة (Linked Devices)</strong>.</p>
                    <p>3. اضغط على <strong>ربط جهاز (Link a Device)</strong> وامسح الرمز أعلاه.</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRefreshWhatsAppQr(activeQrAccount.id)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>تحديث رمز الـ QR</span>
                  </button>
                </div>
              ) : (
                <div className="p-8 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">جاري إنشاء وتجهيز رمز الاستجابة السريعة (QR Code)...</p>
                  <button
                    type="button"
                    onClick={() => handleRefreshWhatsAppQr(activeQrAccount.id)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold"
                  >
                    تحديث الرمز
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit WhatsApp Account Modal */}
      {showAddWhatsAppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
                  📱
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">
                    {editingWhatsAppAccount ? 'تعديل تخصيص حساب الواتساب' : 'إضافة وتخصيص حساب واتساب جديد'}
                  </h3>
                  <span className="text-[11px] text-slate-500">تحديد نوع الرسائل والمطعم المخصص لهذا الرقم</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddWhatsAppModal(false)}
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWhatsAppAccount} className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
              {/* Account Name */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  اسم أو وصف الحساب *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: رقم التحقق والـ OTP، رقم فرع ديفادو، واتساب تنبيهات الإدارة"
                  value={waAccName}
                  onChange={e => setWaAccName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 placeholder-slate-400 font-bold"
                />
              </div>

              {/* Roles Section */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-800">
                  تحديد أنواع الرسائل التي سيرسلها هذا الرقم:
                </label>

                {/* Role 1: OTP */}
                <label className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 hover:border-slate-200 rounded-2xl cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={waAccSendOtp}
                    onChange={e => setWaAccSendOtp(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-0 w-4 h-4 accent-emerald-600 cursor-pointer mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-black text-slate-900 block">🔐 إرسال أكواد التحقق (OTP) وتفعيل الحسابات</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      إرسال كود الـ OTP واستعادة كلمة المرور وروابط التفعيل السريع للعملاء عند التسجيل.
                    </span>
                  </div>
                </label>

                {/* Role 2: Admin Alerts */}
                <label className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 hover:border-slate-200 rounded-2xl cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={waAccSendAdminAlerts}
                    onChange={e => setWaAccSendAdminAlerts(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-0 w-4 h-4 accent-emerald-600 cursor-pointer mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-black text-slate-900 block">🚨 تنبيهات الإدارة ومسؤولي المطاعم وتقارير الشيفت</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      إشعار المشرفين فور إلغاء أي مطعم للطلب، وإنذار تأخر قبول الطلبات، وتقارير الإغلاق اليومية للشيفت.
                    </span>
                  </div>
                </label>

                {/* Role 3: Customer Orders */}
                <label className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 hover:border-slate-200 rounded-2xl cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={waAccSendCustomerOrders}
                    onChange={e => setWaAccSendCustomerOrders(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-0 w-4 h-4 accent-emerald-600 cursor-pointer mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-black text-slate-900 block">🍔 إشعارات مراحل وحالة الطلب للعملاء</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      إرسال رسائل التحديث للعميل عند تأكيد الطلب، وبدء التجهيز، وخروج الكابتن للتوصيل.
                    </span>
                  </div>
                </label>
              </div>

              {/* Specific Branch Assignment */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-amber-800">
                  🏪 تخصيص الرقم لمطعم معين (اختياري):
                </label>
                <select
                  value={waAccBranchId}
                  onChange={e => setWaAccBranchId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">بدون تخصيص (حساب عام يعمل لكافة المطاعم)</option>
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      مخصص لمطعم: {b.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  💡 عند تخصيص هذا الرقم لمطعم معين، فإن كافة رسائل وتنبيهات وتقارير إغلاق الشيفت الخاصة بهذا المطعم ستخرج حصرياً من رقم الواتساب هذا.
                </p>
              </div>

              {/* Default Account Switch */}
              <label className="flex items-center gap-2.5 p-3 bg-slate-100 rounded-xl cursor-pointer border border-slate-200 hover:bg-slate-100 transition-colors">
                <input
                  type="checkbox"
                  checked={waAccIsDefault}
                  onChange={e => setWaAccIsDefault(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-0 w-4 h-4 accent-emerald-600 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">تعيين كحساب افتراضي عام (Fallback Account) ⭐</span>
                  <span className="text-[10px] text-slate-500 block">يُستخدم هذا الرقم كبديل تلقائي عند عدم وجود رقم مخصص لمطعم أو مهمة بعينها.</span>
                </div>
              </label>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddWhatsAppModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-600/30 transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <span>{editingWhatsAppAccount ? 'حفظ التعديلات' : 'إنشاء وتوليد رمز QR 🚀'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* F. Student Wallet & Loyalty Points Top-Up Modal */}
      {editingStudentWallet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-black text-sm text-slate-900">شحن محفظة العميل: {editingStudentWallet.name}</h3>
                  <span className="text-[11px] text-slate-500 font-mono block">{editingStudentWallet.phone}</span>
                </div>
              </div>
              <button 
                onClick={() => setEditingStudentWallet(null)} 
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentWallet} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-emerald-700">رصيد المحفظة النقدية (ج.م)</label>
                  <span className="text-[10px] text-slate-500">يُخصم مباشرة عند الدفع</span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={editStudentBalance}
                  onChange={e => setEditStudentBalance(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500 font-mono font-black"
                />
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] text-slate-500 ml-1">شحن سريع:</span>
                  {[10, 20, 50, 100].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setEditStudentBalance(String((parseFloat(editStudentBalance) || 0) + amt))}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 rounded-lg text-[10px] font-black font-mono transition-all active:scale-95"
                    >
                      +{amt} ج.م
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-amber-800">نقاط الولاء الترحيبية (★ نقطة)</label>
                  <span className="text-[10px] text-slate-500">كل 1 نقطة = 1 ج.م</span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={editStudentPoints}
                  onChange={e => setEditStudentPoints(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-amber-500 font-mono font-black"
                />
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] text-slate-500 ml-1">إهداء نقاط:</span>
                  {[10, 25, 50].map(pts => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setEditStudentPoints(String((parseInt(editStudentPoints) || 0) + pts))}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-900 text-amber-800 border border-amber-200/70 rounded-lg text-[10px] font-black font-mono transition-all active:scale-95"
                    >
                      +{pts} ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <label className="block text-xs font-black text-purple-700">
                  📌 ملاحظات مسجلة على رقم العميل (تظهر للكاشير عند الطلب)
                </label>
                <textarea
                  rows={2}
                  placeholder="أضف ملاحظة حول العميل أو سجل طلباته السابقة..."
                  value={editStudentNotes}
                  onChange={e => setEditStudentNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-purple-700">
                    🔑 تعيين كلمة مرور جديدة للعميل (اختياري)
                  </label>
                  <span className="text-[10px] text-slate-500">في حال نسيان الباسورد</span>
                </div>
                <input
                  type="text"
                  placeholder="اتركه فارغاً إذا كنت لا ترغب بتغيير كلمة المرور"
                  value={editStudentPassword}
                  onChange={e => setEditStudentPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900">حالة تفعيل رقم الهاتف:</span>
                    {editingStudentWallet.isVerified ? (
                      <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                        ✓ مفعل ومؤكد
                      </span>
                    ) : (
                      <span className="text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                        ⏳ بانتظار التفعيل
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    {editingStudentWallet.isVerified
                      ? 'يمكن للعميل تسجيل الدخول وإجراء الطلبات مباشرة'
                      : 'في حال لم يصل كود الواتساب للعميل، يمكنك تفعيل حسابه يدوياً فوراً'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.adminToggleUserVerify(editingStudentWallet.id);
                      if (res.user) {
                        setEditingStudentWallet({ ...editingStudentWallet, isVerified: res.user.isVerified });
                        setStudents(students.map((s: any) => s.id === editingStudentWallet.id ? { ...s, isVerified: res.user.isVerified } : s));
                      }
                    } catch (err: any) {
                      alert(err.message || 'فشل تعديل حالة التفعيل');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all active:scale-95 shrink-0 ${
                    editingStudentWallet.isVerified
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30'
                  }`}
                >
                  {editingStudentWallet.isVerified ? 'إلغاء التفعيل' : '✓ تفعيل الحساب الآن'}
                </button>
              </div>

              <label className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                editStudentBlocked
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}>
                <input
                  type="checkbox"
                  checked={editStudentBlocked}
                  onChange={e => setEditStudentBlocked(e.target.checked)}
                  className="mt-0.5 rounded text-rose-600 focus:ring-0"
                />
                <div className="text-xs">
                  <span className="font-black text-rose-600 block">🚫 إيقاف وحظر هذا الحساب من الطلب</span>
                  <span className="text-[10px] text-slate-500 block">يمنع هذا الرقم من إرسال أي طلبات جديدة</span>
                </div>
              </label>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingStudentWallet(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingStudentWallet}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/30 transition-all active:scale-95 disabled:opacity-50"
                >
                  {savingStudentWallet ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* G. Factory Reset Confirmation Modal (حالة الصفر) */}
      {showFactoryResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4 backdrop-blur-md animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-rose-200/80 rounded-3xl w-full max-w-md my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">تصفير النظام وإعادته لحالة الصفر</h3>
                  <span className="text-[11px] text-rose-400 font-bold block">تحذير أمني: هذا الإجراء لا يمكن التراجع عنه</span>
                </div>
              </div>
              <button
                onClick={() => {
                  if (!factoryResetLoading) {
                    setShowFactoryResetModal(false);
                    setFactoryResetError(null);
                  }
                }}
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteFactoryReset} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl space-y-2 text-xs">
                  <p className="text-rose-700 leading-relaxed font-semibold">
                    ⚠️ سيتم حذف جميع الطلبات التجريبية والسلات الجماعية وحسابات العملاء التجريبية.
                  </p>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    ستبقى فروع المطاعم والمنيو وأسعار الوجبات وحساب الإدارة الرئيسية محفوظاً بالكامل دون أي مساس.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1.5">
                    أدخل كلمة مرور الإدارة (SuperAdmin) للتأكيد:
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={factoryResetPassword}
                      onChange={(e) => setFactoryResetPassword(e.target.value)}
                      placeholder="كلمة مرور الإدارة الحالية..."
                      required
                      disabled={factoryResetLoading}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 font-mono"
                    />
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  </div>
                </div>

                {factoryResetError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{factoryResetError}</span>
                  </div>
                )}

                {factoryResetSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{factoryResetSuccess}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  disabled={factoryResetLoading}
                  onClick={() => setShowFactoryResetModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="submit"
                  disabled={factoryResetLoading || !factoryResetPassword}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-lg shadow-rose-600/30 disabled:opacity-40"
                >
                  {factoryResetLoading ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>جاري التصفير والحذف...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>تأكيد تصفير البيانات الآن</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* H. Add / Edit Delivery Driver Modal */}
      {showAddDriverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[92vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">
                    {editingDriver ? 'تعديل بيانات ونطاق كابتن التوصيل' : 'إضافة كابتن توصيل (طيار) جديد'}
                  </h3>
                  <span className="text-[11px] text-slate-500 block">
                    تحديد نطاق عمل الطيار (عام لجميع المطاعم أو مطاعم محددة)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDriverModal(false)}
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDriver} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar text-xs">
                {driverFormError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{driverFormError}</span>
                  </div>
                )}

                {/* Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-bold mb-1">اسم الكابتن الكامل *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: أحمد محمود"
                      value={driverName}
                      onChange={e => setDriverName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">رقم الهاتف *</label>
                    <input
                      type="tel"
                      required
                      placeholder="01xxxxxxxxx"
                      value={driverPhone}
                      onChange={e => setDriverPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                {/* Username & Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-bold mb-1">اسم المستخدم للدخول (Username) *</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: ahmed_driver"
                      value={driverUsername}
                      onChange={e => setDriverUsername(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-bold mb-1">
                      {editingDriver ? 'كلمة المرور (اتركه فارغاً للإبقاء)' : 'كلمة المرور *'}
                    </label>
                    <input
                      type="password"
                      required={!editingDriver}
                      placeholder={editingDriver ? '••••••••' : 'كلمة مرور الدخول'}
                      value={driverPassword}
                      onChange={e => setDriverPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                {/* Driver Scope Selector (نطاق العمل واستقبال الطلبات) */}
                <div className="pt-2 space-y-2.5">
                  <label className="block text-xs font-black text-slate-800">
                    نطاق استقبال طلبات المطاعم:
                  </label>

                  {/* Scope Option 1: General Driver (All Branches) */}
                  <div
                    onClick={() => setDriverIsAllBranches(true)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      driverIsAllBranches
                        ? 'bg-purple-50 border-purple-600 ring-1 ring-purple-500'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="driver_scope"
                        checked={driverIsAllBranches}
                        onChange={() => setDriverIsAllBranches(true)}
                        className="text-purple-600 focus:ring-purple-500"
                      />
                      <div className="flex-1">
                        <span className="font-black text-slate-900 text-xs block">
                          🌐 استقبال طلبات جميع المطاعم والفروع (طيار عام للمنظومة)
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5 leading-relaxed">
                          يستقبل الطلبات من كافة مطاعم وفروع المنصة، ويظهر اسمه في قائمة التعيين لدى جميع كاشيرات الفروع ونقاط البيع.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Scope Option 2: Specific Branches */}
                  <div
                    onClick={() => setDriverIsAllBranches(false)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      !driverIsAllBranches
                        ? 'bg-purple-50 border-purple-600 ring-1 ring-purple-500'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="driver_scope"
                        checked={!driverIsAllBranches}
                        onChange={() => setDriverIsAllBranches(false)}
                        className="text-purple-600 focus:ring-purple-500"
                      />
                      <div className="flex-1">
                        <span className="font-black text-slate-900 text-xs block">
                          🏪 مطاعم وفروع محددة فقط
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5 leading-relaxed">
                          يستقبل الطلبات ويظهر فقط لكاشيرات المطاعم المختارة بالأسفل.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Branch Checkboxes if specific branches chosen */}
                  {!driverIsAllBranches && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5 animate-fadeIn">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-600">حدد المطاعم المصرح بها ({driverSelectedBranchIds.length} محددة):</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDriverSelectedBranchIds(branches.map((b: any) => b.id))}
                            className="text-purple-600 hover:underline font-bold"
                          >
                            تحديد الكل
                          </button>
                          <span className="text-slate-400">•</span>
                          <button
                            type="button"
                            onClick={() => setDriverSelectedBranchIds([])}
                            className="text-slate-500 hover:underline"
                          >
                            إلغاء التحديد
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                        {branches.map((branch: any) => {
                          const isChecked = driverSelectedBranchIds.includes(branch.id);
                          return (
                            <label
                              key={branch.id}
                              className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                                isChecked
                                  ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={e => {
                                  if (e.target.checked) {
                                    setDriverSelectedBranchIds([...driverSelectedBranchIds, branch.id]);
                                  } else {
                                    setDriverSelectedBranchIds(driverSelectedBranchIds.filter((id: any) => id !== branch.id));
                                  }
                                }}
                                className="rounded text-purple-600 focus:ring-0"
                              />
                              <span className="font-bold text-xs truncate">{branch.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Active Checkbox if editing */}
                {editingDriver && (
                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={driverIsActive}
                      onChange={e => setDriverIsActive(e.target.checked)}
                      className="rounded text-purple-600 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-slate-800 block">تفعيل حساب كابتن التوصيل</span>
                      <span className="text-[10px] text-slate-500 block">عند التعطيل، لن يستطيع الطيار تسجيل الدخول أو استقبال أي طلبات</span>
                    </div>
                  </label>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddDriverModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingDriver}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingDriver ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 animate-spin" />
                      <span>جاري الحفظ...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingDriver ? 'حفظ التعديلات' : 'إضافة الكابتن الآن'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Order Cancellation Dialog */}
      {adminCancellingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    إلغاء الطلب #{adminCancellingOrder.orderNumber}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {adminCancellingOrder.branch?.name ? `مطعم: ${adminCancellingOrder.branch.name}` : ''}
                    {adminCancellingOrder.customerName ? ` • العميل: ${adminCancellingOrder.customerName}` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setAdminCancellingOrder(null);
                  setAdminCancelReason('');
                }}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 block">
                اختر سبب الإلغاء السريع أو اكتب سبباً مخصصاً:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ADMIN_CANCEL_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setAdminCancelReason(reason)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                      adminCancelReason === reason
                        ? 'bg-rose-600 text-white border-rose-500 font-bold shadow-xs'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={adminCancelReason}
                onChange={(e) => setAdminCancelReason(e.target.value)}
                placeholder="اكتب سبب إلغاء هذا الطلب هنا..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors mt-2"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setAdminCancellingOrder(null);
                  setAdminCancelReason('');
                }}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={() => {
                  const finalReason = adminCancelReason.trim() || 'تم الإلغاء بواسطة الإدارة';
                  handleAdminUpdateOrderStatus(adminCancellingOrder.id, 'REJECTED', finalReason);
                  setAdminCancellingOrder(null);
                  setAdminCancelReason('');
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1.5 shadow-lg shadow-rose-600/30 active:scale-95"
              >
                <X className="w-4 h-4" />
                <span>تأكيد إلغاء الطلب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Custom Confirmation Modal */}
      {adminConfirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 animate-fadeIn" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                adminConfirmDialog.isDanger 
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                  : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
              }`}>
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  {adminConfirmDialog.title}
                </h3>
                <span className="text-[10px] text-slate-500 font-bold block">
                  لوحة الإدارة المركزية
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-line">
              {adminConfirmDialog.message}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setAdminConfirmDialog(null)}
                className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs transition-colors"
              >
                {adminConfirmDialog.cancelText || 'تراجع'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = adminConfirmDialog.onConfirm;
                  setAdminConfirmDialog(null);
                  action();
                }}
                className={`py-2.5 text-white rounded-xl font-black text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                  adminConfirmDialog.isDanger
                    ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
                    : 'bg-purple-600 hover:bg-purple-500 shadow-purple-600/30'
                }`}
              >
                <span>{adminConfirmDialog.confirmText || 'تأكيد'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Driver Orders Breakdown Modal (كشف تفاصيل طلبات الطيار) */}
      {selectedDriverOrdersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 animate-fadeIn" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-scaleUp">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    سجل طلبات كابتن التوصيل: {selectedDriverOrdersModal.driverName}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                    <span>{selectedDriverOrdersModal.driverPhone}</span>
                    <span className="text-slate-600">|</span>
                    <span>@{selectedDriverOrdersModal.driverUsername}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDriverOrdersModal(null)}
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 border-b border-slate-200 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 font-sans block">الطلبات المسلمة:</span>
                <span className="text-base font-black text-slate-900">
                  {selectedDriverOrdersModal.deliveredOrdersCount || 0} طلب
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 font-sans block">الكاش في اليد:</span>
                <span className="text-base font-black text-amber-400">
                  {Number(selectedDriverOrdersModal.cashCollectedInHand || 0).toFixed(2)} ج.م
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 font-sans block">أجرة التوصيل المستحقة:</span>
                <span className="text-base font-black text-indigo-400">
                  {Number(selectedDriverOrdersModal.totalDeliveryFeesEarned || 0).toFixed(2)} ج.م
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="text-[10px] text-slate-500 font-sans block">صافي التوريد للإدارة:</span>
                <span
                  className={`text-base font-black ${
                    selectedDriverOrdersModal.netCashToDeliver > 0 ? 'text-emerald-400' : 'text-slate-300'
                  }`}
                >
                  {Number(selectedDriverOrdersModal.netCashToDeliver || 0).toFixed(2)} ج.م
                </span>
              </div>
            </div>

            {/* Orders List */}
            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-2.5">
              {!selectedDriverOrdersModal.orders || selectedDriverOrdersModal.orders.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  لا توجد طلبات مسجلة لهذا الكابتن خلال الفترة المحددة
                </div>
              ) : (
                selectedDriverOrdersModal.orders.map((ord: any) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-700 flex items-center justify-center font-mono font-bold shrink-0">
                        #{ord.orderNumber}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900">{ord.branchName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              ord.paymentMethod === 'CASH'
                                ? 'bg-emerald-50 text-emerald-400 border border-emerald-200'
                                : 'bg-indigo-50 text-indigo-400 border border-indigo-200'
                            }`}
                          >
                            {ord.paymentMethod === 'CASH' ? 'كاش في اليد' : 'دفع إلكتروني'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          العميل: <strong className="text-slate-800">{ord.customerName}</strong>
                          {ord.customerPhone && (
                            <span className="font-mono text-slate-500 mr-2">({ord.customerPhone})</span>
                          )}
                          {ord.deliveryZoneName && (
                            <span className="text-slate-500 mr-2">📍 {ord.deliveryZoneName}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200 font-mono">
                      <div>
                        <span className="text-[10px] text-slate-500 font-sans block">أجرة التوصيل:</span>
                        <span className="text-indigo-400 font-bold">{Number(ord.deliveryFee || 0).toFixed(2)} ج.م</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-sans block">إجمالي الطلب:</span>
                        <span className="text-emerald-400 font-black text-sm">{Number(ord.total || 0).toFixed(2)} ج.م</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-sans">
                        {ord.completedAt
                          ? new Date(ord.completedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
                          : new Date(ord.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end p-4 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setSelectedDriverOrdersModal(null)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl text-xs font-bold transition-colors"
              >
                إغلاق النافذة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* G. Custom Dark Branch Selector Modal for Orders */}
      {showOrderBranchSelectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overscroll-contain">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md my-auto flex flex-col max-h-[85vh] shadow-2xl overflow-hidden overscroll-contain">
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">تصفية الطلبات حسب الفرع</h3>
                  <p className="text-[11px] text-slate-500">اختر الفرع لعرض طلباته فقط</p>
                </div>
              </div>
              <button
                onClick={() => setShowOrderBranchSelectModal(false)}
                className="text-slate-500 hover:text-slate-900 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 sm:p-4 space-y-2 overflow-y-auto flex-1 custom-scrollbar overscroll-contain">
              <button
                type="button"
                onClick={() => {
                  setOrderBranchFilter('ALL');
                  setShowOrderBranchSelectModal(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-right ${
                  orderBranchFilter === 'ALL'
                    ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    orderBranchFilter === 'ALL' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'
                  }`}>
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-black text-xs sm:text-sm block">كافة فروع المنصة</span>
                    <span className="text-[10px] text-slate-500">عرض الطلبات من كافة المطاعم ({branches.length} فروع)</span>
                  </div>
                </div>
                {orderBranchFilter === 'ALL' && (
                  <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white shrink-0 mr-2">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                )}
              </button>

              {branches.map((b: any) => {
                const isSelected = orderBranchFilter === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setOrderBranchFilter(b.id);
                      setShowOrderBranchSelectModal(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-right ${
                      isSelected
                        ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm ring-1 ring-purple-300'
                        : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {b.logoUrl ? (
                        <img
                          src={getFullImageUrl(b.logoUrl)}
                          alt={b.name}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 shrink-0">
                          <Store className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-xs sm:text-sm text-slate-900 truncate">{b.name}</span>
                          {b.isActive ? (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                              نشط
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                              معطل
                            </span>
                          )}
                        </div>
                        {b.address && (
                          <span className="text-[10px] text-slate-500 block truncate mt-0.5">{b.address}</span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center text-white shrink-0 mr-2">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* H. Custom Dark Branch Selector Modal for Financials */}
      {showFinanceBranchSelectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overscroll-contain">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md my-auto flex flex-col max-h-[85vh] shadow-2xl overflow-hidden overscroll-contain">
            <div className="flex items-center justify-between p-4 sm:p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">تصفية الحسابات حسب المطعم</h3>
                  <p className="text-[11px] text-slate-500">اختر الفرع لحساب مبيعاته وشيفتاته</p>
                </div>
              </div>
              <button
                onClick={() => setShowFinanceBranchSelectModal(false)}
                className="text-slate-500 hover:text-slate-900 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 sm:p-4 space-y-2 overflow-y-auto flex-1 custom-scrollbar overscroll-contain">
              <button
                type="button"
                onClick={() => {
                  setFinanceBranchFilter('ALL');
                  setShowFinanceBranchSelectModal(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-right ${
                  financeBranchFilter === 'ALL'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm ring-1 ring-emerald-300'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    financeBranchFilter === 'ALL' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500 border border-slate-200/60'
                  }`}>
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-black text-xs sm:text-sm block">جميع الفروع والمطاعم</span>
                    <span className="text-[10px] text-slate-500">حسابات مجمعة لكافة الفروع ({branches.length} فروع)</span>
                  </div>
                </div>
                {financeBranchFilter === 'ALL' && (
                  <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white shrink-0 mr-2">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                )}
              </button>

              {branches.map((b: any) => {
                const isSelected = financeBranchFilter === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setFinanceBranchFilter(b.id);
                      setShowFinanceBranchSelectModal(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all text-right ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm ring-1 ring-emerald-300'
                        : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {b.logoUrl ? (
                        <img
                          src={getFullImageUrl(b.logoUrl)}
                          alt={b.name}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shrink-0">
                          <Store className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-xs sm:text-sm text-slate-900 truncate">{b.name}</span>
                          {b.isActive ? (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                              نشط
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                              معطل
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 block truncate mt-0.5">
                          {b.openingTime && b.closingTime ? `مواعيد العمل: ${b.openingTime} - ${b.closingTime}` : b.address}
                        </span>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white shrink-0 mr-2">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Admin Exit Confirmation Dialog */}
      {showAdminExitDialog && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-scaleUp text-center overscroll-contain">
            <div className="w-14 h-14 bg-rose-500/15 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <LogOut className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-black text-slate-900 text-base">
                الخروج من لوحة الإدارة
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                هل تريد مغادرة لوحة التحكم أو تسجيل الخروج؟
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowAdminExitDialog(false)}
                className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs transition-colors border border-slate-200"
              >
                البقاء في اللوحة
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAdminExitDialog(false);
                  handleLogout();
                }}
                className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs shadow-md shadow-rose-600/20 transition-all active:scale-95"
              >
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Location Picker Modal with Autocomplete Search & Directional Coverage */}
      <LocationPickerModal
        isOpen={locationPickerTarget !== null}
        onClose={() => setLocationPickerTarget(null)}
        mode={
          locationPickerTarget === 'BRANCH_ZONE' || locationPickerTarget === 'GLOBAL_ZONE'
            ? 'ZONE'
            : 'POINT'
        }
        initialRadius={
          locationPickerTarget === 'BRANCH_ZONE'
            ? (parseFloat(newZoneRadius) || 1500)
            : locationPickerTarget === 'GLOBAL_ZONE'
            ? (parseFloat(globalZoneRadius) || 1500)
            : 1500
        }
        initialDirections={
          locationPickerTarget === 'BRANCH_ZONE'
            ? (newZoneDirections || undefined)
            : locationPickerTarget === 'GLOBAL_ZONE'
            ? (globalZoneDirections || undefined)
            : undefined
        }
        initialLat={
          locationPickerTarget === 'NEW_BRANCH' ? newLat :
          locationPickerTarget === 'EDIT_BRANCH' ? editLat :
          locationPickerTarget === 'BRANCH_ZONE' ? (parseFloat(newZoneLat) || null) :
          locationPickerTarget === 'GLOBAL_ZONE' ? (parseFloat(globalZoneLat) || null) : null
        }
        initialLng={
          locationPickerTarget === 'NEW_BRANCH' ? newLng :
          locationPickerTarget === 'EDIT_BRANCH' ? editLng :
          locationPickerTarget === 'BRANCH_ZONE' ? (parseFloat(newZoneLng) || null) :
          locationPickerTarget === 'GLOBAL_ZONE' ? (parseFloat(globalZoneLng) || null) : null
        }
        initialAddress={
          locationPickerTarget === 'NEW_BRANCH' ? newAddress :
          locationPickerTarget === 'EDIT_BRANCH' ? editAddress :
          locationPickerTarget === 'BRANCH_ZONE' ? newZoneName :
          locationPickerTarget === 'GLOBAL_ZONE' ? globalZoneName : ''
        }
        title={
          locationPickerTarget === 'NEW_BRANCH'
            ? 'تحديد موقع الفرع الجديد على الخريطة'
            : locationPickerTarget === 'EDIT_BRANCH'
            ? `تحديد موقع فرع ${editName || ''} على الخريطة`
            : locationPickerTarget === 'BRANCH_ZONE'
            ? 'تحديد مركز ونطاق تغطية منطقة التوصيل والاتجاهات على الخريطة'
            : 'تحديد مركز ونطاق تغطية المنطقة المركزية والاتجاهات على الخريطة'
        }
        onConfirm={({ lat, lng, address, radiusMeters, directions, isDirectional }) => {
          if (locationPickerTarget === 'NEW_BRANCH') {
            setNewLat(lat);
            setNewLng(lng);
            if (address && !newAddress) {
              setNewAddress(address);
            }
          } else if (locationPickerTarget === 'EDIT_BRANCH') {
            setEditLat(lat);
            setEditLng(lng);
            if (address && !editAddress) {
              setEditAddress(address);
            }
          } else if (locationPickerTarget === 'BRANCH_ZONE') {
            if (lat !== null) setNewZoneLat(lat.toFixed(6));
            if (lng !== null) setNewZoneLng(lng.toFixed(6));
            if (radiusMeters) setNewZoneRadius(String(Math.round(radiusMeters)));
            setNewZoneDirections(directions || null);
            setNewZoneIsDirectional(Boolean(isDirectional));
            if (address && !newZoneName.trim()) {
              setNewZoneName(cleanAddressText(address));
            }
            setShowZoneGeoSettings(true);
          } else if (locationPickerTarget === 'GLOBAL_ZONE') {
            if (lat !== null) setGlobalZoneLat(lat.toFixed(6));
            if (lng !== null) setGlobalZoneLng(lng.toFixed(6));
            if (radiusMeters) setGlobalZoneRadius(String(Math.round(radiusMeters)));
            setGlobalZoneDirections(directions || null);
            setGlobalZoneIsDirectional(Boolean(isDirectional));
            if (address && !globalZoneName.trim()) {
              setGlobalZoneName(cleanAddressText(address));
            }
            setShowGlobalZoneGeo(true);
          }
        }}
      />
    </>
  );
};
