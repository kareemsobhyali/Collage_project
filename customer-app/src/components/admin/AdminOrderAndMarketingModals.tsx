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


export const AdminOrderAndMarketingModals: React.FC<any> = ({
  phone,
  branches,
  students,
  showAddBannerModal,
  setShowAddBannerModal,
  editingBanner,
  setEditingBanner,
  showAddPromoModal,
  setShowAddPromoModal,
  editingPromo,
  setEditingPromo,
  showAddFlashDealModal,
  setShowAddFlashDealModal,
  editingFlashDeal,
  setEditingFlashDeal,
  dealTitle,
  setDealTitle,
  dealSubtitle,
  setDealSubtitle,
  dealType,
  setDealType,
  dealBranchId,
  setDealBranchId,
  dealMenuItemId,
  setDealMenuItemId,
  dealOriginalPrice,
  setDealOriginalPrice,
  dealDiscountPrice,
  setDealDiscountPrice,
  dealPromoCode,
  setDealPromoCode,
  dealBadge,
  setDealBadge,
  dealImageUrl,
  setDealImageUrl,
  dealMaxQuantity,
  setDealMaxQuantity,
  dealExpiresAt,
  setDealExpiresAt,
  dealIsActive,
  setDealIsActive,
  dealIsUnlimited,
  setDealIsUnlimited,
  dealMaxPerUser,
  setDealMaxPerUser,
  dealIsRecurring,
  setDealIsRecurring,
  dealRecurringDays,
  setDealRecurringDays,
  dealDailyStartTime,
  setDealDailyStartTime,
  dealDailyEndTime,
  setDealDailyEndTime,
  dealBranchItems,
  uploadingDealImage,
  newBannerTitle,
  setNewBannerTitle,
  newBannerSubtitle,
  setNewBannerSubtitle,
  newBannerBadge,
  setNewBannerBadge,
  newBannerImageUrl,
  newBannerLink,
  setNewBannerLink,
  uploadingBannerImage,
  editBannerTitle,
  setEditBannerTitle,
  editBannerSubtitle,
  setEditBannerSubtitle,
  editBannerBadge,
  setEditBannerBadge,
  editBannerImageUrl,
  editBannerLink,
  setEditBannerLink,
  editBannerActive,
  setEditBannerActive,
  uploadingEditBannerImage,
  newPromoCode,
  setNewPromoCode,
  newPromoType,
  setNewPromoType,
  newPromoValue,
  setNewPromoValue,
  newPromoMinOrder,
  setNewPromoMinOrder,
  newPromoMaxUses,
  setNewPromoMaxUses,
  newPromoOncePerUser,
  setNewPromoOncePerUser,
  newPromoAutoApply,
  setNewPromoAutoApply,
  newPromoShowInDeals,
  setNewPromoShowInDeals,
  newPromoUserMode,
  setNewPromoUserMode,
  newPromoAssignedUserId,
  setNewPromoAssignedUserId,
  newPromoAssignedPhone,
  setNewPromoAssignedPhone,
  newPromoAssignedName,
  setNewPromoAssignedName,
  newPromoUserSearch,
  setNewPromoUserSearch,
  newPromoScope,
  setNewPromoScope,
  newPromoBranchIds,
  setNewPromoBranchIds,
  editPromoCode,
  setEditPromoCode,
  editPromoType,
  setEditPromoType,
  editPromoValue,
  setEditPromoValue,
  editPromoMinOrder,
  setEditPromoMinOrder,
  editPromoMaxUses,
  setEditPromoMaxUses,
  editPromoOncePerUser,
  setEditPromoOncePerUser,
  editPromoAutoApply,
  setEditPromoAutoApply,
  editPromoShowInDeals,
  setEditPromoShowInDeals,
  editPromoUserMode,
  setEditPromoUserMode,
  editPromoAssignedUserId,
  setEditPromoAssignedUserId,
  editPromoAssignedPhone,
  setEditPromoAssignedPhone,
  editPromoAssignedName,
  setEditPromoAssignedName,
  editPromoUserSearch,
  setEditPromoUserSearch,
  editPromoActive,
  setEditPromoActive,
  editPromoScope,
  setEditPromoScope,
  editPromoBranchIds,
  setEditPromoBranchIds,
  selectedOrderDetails,
  setSelectedOrderDetails,
  handleUploadBannerImage,
  handleUploadEditBannerImage,
  handleCreateBanner,
  handleSaveEditBanner,
  handleCreatePromo,
  handleSaveEditPromo,
  loadBranchItemsForDeal,
  handleUploadDealImage,
  handleSaveFlashDeal,
}) => {
  return (
    <>
      {/* E. Order Details Modal */}
      {selectedOrderDetails && (() => {
        const getStatusBadge = (st: string) => {
          switch (st) {
            case 'PENDING':
              return { label: 'طلب جديد', color: 'bg-amber-50 text-amber-700 border-amber-200' };
            case 'ACCEPTED':
              return { label: 'تم القبول', color: 'bg-blue-50 text-blue-700 border-blue-200' };
            case 'PREPARING':
              return { label: 'جاري التحضير', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
            case 'READY':
              return { label: 'جاهز للتسليم', color: 'bg-purple-50 text-purple-700 border-purple-200' };
            case 'COMPLETED':
              return { label: 'مكتمل ومسلّم', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
            case 'REJECTED':
              return { label: 'مرفوض / ملغي', color: 'bg-rose-50 text-rose-700 border-rose-200' };
            default:
              return { label: st, color: 'bg-slate-100 text-slate-700 border-slate-200' };
          }
        };

        const statusBadge = getStatusBadge(selectedOrderDetails.status);
        const subtotalAmount = selectedOrderDetails.subtotal ?? (selectedOrderDetails.items?.reduce((sum: number, it: any) => sum + (it.totalPrice || 0), 0) || 0);
        const hasPromoDiscount = (selectedOrderDetails.discount && selectedOrderDetails.discount > 0) || Boolean(selectedOrderDetails.promoCode);
        const hasWalletDiscount = selectedOrderDetails.walletDiscount && selectedOrderDetails.walletDiscount > 0;
        const hasPointsEarned = selectedOrderDetails.pointsEarned && selectedOrderDetails.pointsEarned > 0;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs animate-fadeIn overflow-y-auto">
            <div className="bg-white border border-slate-200/90 rounded-3xl w-full max-w-lg my-auto shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
              {/* Modal Header */}
              <div className="p-4 sm:p-5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                  <span className="font-mono font-black text-sm sm:text-base text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-xl shrink-0">
                    #{selectedOrderDetails.orderNumber}
                  </span>
                  <div>
                    <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight">
                      تفاصيل الطلب
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-bold text-slate-600 truncate">
                        {selectedOrderDetails.branch?.name}
                      </span>
                      {selectedOrderDetails.orderType === 'PICKUP' ? (
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md">
                          🥡 استلام من المطعم
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md">
                          🛵 توصيل للعنوان
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${statusBadge.color}`}>
                    {statusBadge.label}
                  </span>
                  <button 
                    onClick={() => setSelectedOrderDetails(null)} 
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    title="إغلاق"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1 min-h-0 text-xs">
                
                {/* 1. Student & Delivery Card */}
                <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">اسم العميل:</span>
                        <span className="font-black text-slate-900 text-sm block">{selectedOrderDetails.customerName}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a 
                        href={`tel:${selectedOrderDetails.customerPhone}`}
                        className="px-2.5 py-1 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold font-mono transition-colors flex items-center gap-1 shadow-2xs"
                        title="اتصال هاتفي"
                      >
                        <Phone className="w-3.5 h-3.5 text-purple-600" />
                        <span>{selectedOrderDetails.customerPhone}</span>
                      </a>
                      <a 
                        href={`https://wa.me/20${selectedOrderDetails.customerPhone?.replace(/\D/g, '').replace(/^20/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-7 h-7 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center transition-colors shadow-2xs"
                        title="مراسلة عبر واتساب"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Delivery Location */}
                  {selectedOrderDetails.addressText && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <MapPin className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-500 text-[10px] block">عنوان التوصيل:</span>
                          <span className="font-bold text-slate-800 leading-snug">
                            {cleanAddressText(selectedOrderDetails.addressText)}
                          </span>
                        </div>
                      </div>

                      {(() => {
                        const coords = extractCoordinatesFromAddress(selectedOrderDetails.addressText);
                        if (coords) {
                          return (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                openExternalLink(`https://www.google.com/maps?q=${coords.lat},${coords.lng}`);
                              }}
                              className="px-2.5 py-1 bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-xl text-[11px] font-bold border border-sky-200 inline-flex items-center gap-1 transition-colors shrink-0 shadow-2xs cursor-pointer"
                            >
                              <span>🗺️ فتح الخريطة</span>
                            </button>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  )}

                  {/* Payment Method Details */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-xs">
                    <span className="text-slate-500">طريقة الدفع:</span>
                    <span className="font-bold inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs bg-white border border-slate-200 shadow-2xs text-slate-800">
                      {selectedOrderDetails.paymentMethod === 'VODAFONE_CASH'
                        ? '📱 فودافون كاش / محفظة'
                        : selectedOrderDetails.paymentMethod === 'INSTAPAY'
                        ? '⚡ إنستاباي'
                        : selectedOrderDetails.paymentMethod === 'CARD'
                        ? '💳 بطاقة بنكية'
                        : '💵 كاش عند الاستلام'}
                    </span>
                  </div>

                  {/* Payment Sender Phone */}
                  {selectedOrderDetails.paymentSenderPhone && (
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200/70">
                      <span className="text-slate-500">رقم المحوّل منه:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-amber-800 dir-ltr bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 text-xs">
                          {selectedOrderDetails.paymentSenderPhone}
                        </span>
                        <a
                          href={`https://wa.me/20${selectedOrderDetails.paymentSenderPhone.replace(/\D/g, '').replace(/^20/, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold"
                          title="مراسلة عبر واتساب"
                        >
                          واتساب
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Payment Proof Receipt Image */}
                  {selectedOrderDetails.paymentProofUrl && (
                    <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-bold">إيصال التحويل الإلكتروني:</span>
                        <a
                          href={getFullImageUrl(selectedOrderDetails.paymentProofUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-purple-700 hover:text-purple-800 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <span>فتح بحجم كامل</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="rounded-xl overflow-hidden border border-slate-200 bg-white max-h-56 flex items-center justify-center p-1 shadow-2xs">
                        <img
                          src={getFullImageUrl(selectedOrderDetails.paymentProofUrl)}
                          alt="إيصال التحويل"
                          className="max-h-52 w-auto object-contain cursor-pointer hover:opacity-95 transition-opacity rounded-lg"
                          onClick={() => window.open(getFullImageUrl(selectedOrderDetails.paymentProofUrl), '_blank', 'noopener,noreferrer')}
                        />
                      </div>
                    </div>
                  )}

                  {/* Assigned Driver (if any) */}
                  {selectedOrderDetails.driver && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-purple-600" />
                        <span>كابتن التوصيل:</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{selectedOrderDetails.driver.name}</span>
                        {selectedOrderDetails.driver.phone && (
                          <a 
                            href={`tel:${selectedOrderDetails.driver.phone}`} 
                            className="text-purple-700 hover:text-purple-800 font-mono text-[11px] font-bold underline"
                          >
                            {selectedOrderDetails.driver.phone}
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Customer Notes */}
                  {selectedOrderDetails.notes && (
                    <div className="p-2.5 bg-amber-50/90 border border-amber-200/90 rounded-xl text-amber-900 text-xs flex items-start gap-2">
                      <span className="font-bold shrink-0">📝 ملاحظات:</span>
                      <span className="leading-snug">{selectedOrderDetails.notes}</span>
                    </div>
                  )}
                </div>

                {/* 2. Order Timings Breakdown Card */}
                <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 border-b border-slate-200/70 pb-2">
                    <span className="flex items-center gap-1.5 text-purple-700 font-black">
                      <Timer className="w-4 h-4" />
                      <span>سجل توقيت مراحل الطلب</span>
                    </span>
                    {selectedOrderDetails.completedAt && (
                      <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg font-mono font-bold">
                        المدة الإجمالية: {Math.max(0, Math.round((new Date(selectedOrderDetails.completedAt).getTime() - new Date(selectedOrderDetails.createdAt).getTime()) / 60000))} دقيقة
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl space-y-0.5 shadow-2xs">
                      <span className="text-slate-500 text-[10px] block">وقت إنشاء الطلب</span>
                      <span className="font-mono text-slate-900 font-black text-xs block">
                        {new Date(selectedOrderDetails.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl space-y-0.5 shadow-2xs">
                      <span className="text-slate-500 text-[10px] block">وقت قبول المطعم</span>
                      <span className="font-mono text-slate-900 font-black text-xs block">
                        {selectedOrderDetails.acceptedAt
                          ? new Date(selectedOrderDetails.acceptedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
                          : <span className="text-slate-400 font-sans font-normal">بانتظار القبول</span>}
                      </span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl space-y-0.5 shadow-2xs">
                      <span className="text-slate-500 text-[10px] block">وقت الجاهزية / خروج</span>
                      <span className="font-mono text-slate-900 font-black text-xs block">
                        {selectedOrderDetails.readyAt
                          ? new Date(selectedOrderDetails.readyAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
                          : <span className="text-slate-400 font-sans font-normal">قيد التحضير</span>}
                      </span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl space-y-0.5 shadow-2xs">
                      <span className="text-slate-500 text-[10px] block">وقت التسليم النهائي</span>
                      <span className="font-mono font-black text-xs block">
                        {selectedOrderDetails.completedAt
                          ? <span className="text-emerald-700">{new Date(selectedOrderDetails.completedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                          : <span className="text-slate-400 font-sans font-normal">لم يكتمل بعد</span>}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Items List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-purple-600" />
                      <span>الأصناف المطلوبة:</span>
                    </span>
                    <span className="text-slate-500 text-[11px] font-mono font-normal">
                      ({selectedOrderDetails.items?.length || 0} صنف)
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-0.5">
                    {selectedOrderDetails.items?.map((it: any) => {
                      let parsedModifiers = [];
                      if (it.selectedModifiers) {
                        try {
                          parsedModifiers = typeof it.selectedModifiers === 'string' ? JSON.parse(it.selectedModifiers) : it.selectedModifiers;
                        } catch (e) {}
                      }

                      return (
                        <div key={it.id} className="p-3 bg-white border border-slate-200/80 rounded-xl text-xs flex justify-between items-start gap-3 shadow-2xs hover:border-slate-300 transition-colors">
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="w-5 h-5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-black text-xs flex items-center justify-center shrink-0">
                                {it.quantity}x
                              </span>
                              <span className="font-black text-slate-900">{it.itemName}</span>
                              {it.sizeName && (
                                <span className="text-purple-700 bg-purple-50/70 border border-purple-200/60 px-1.5 py-0.2 rounded text-[11px] font-mono">
                                  {it.sizeName}
                                </span>
                              )}
                            </div>

                            {/* Modifiers / Addons */}
                            {Array.isArray(parsedModifiers) && parsedModifiers.length > 0 && (
                              <div className="text-[11px] text-slate-500 pr-7 space-y-0.5">
                                {parsedModifiers.map((mod: any, mIdx: number) => (
                                  <div key={mIdx} className="flex items-center gap-1">
                                    <span className="text-slate-400">•</span>
                                    <span>{mod.name || mod.title || mod}</span>
                                    {mod.price ? <span className="text-slate-600 font-mono">(+{mod.price} ج.م)</span> : null}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Item Notes */}
                            {it.notes && (
                              <div className="text-[11px] text-amber-700 pr-7 font-sans">
                                💬 {it.notes}
                              </div>
                            )}
                          </div>

                          <span className="font-mono font-black text-slate-900 text-xs shrink-0 whitespace-nowrap">
                            {it.totalPrice} ج.م
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* ملاحظات العميل على الطلب تظهر تحت الأصناف */}
                  {(selectedOrderDetails.notes || selectedOrderDetails.orderNotes) && (
                    <div className="mt-3.5 p-3.5 bg-gradient-to-r from-amber-50 to-orange-50/80 border-2 border-amber-300 rounded-2xl text-amber-950 text-xs shadow-2xs">
                      <div className="flex items-center gap-1.5 font-black text-amber-900 mb-1">
                        <span>📝</span>
                        <span>ملاحظات العميل على الطلب:</span>
                      </div>
                      <div className="bg-white/95 p-2.5 rounded-xl border border-amber-200/80 text-xs font-black text-slate-900 leading-relaxed whitespace-pre-wrap select-text">
                        {selectedOrderDetails.notes || selectedOrderDetails.orderNotes}
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Financial Breakdown, Promo Coupons & Loyalty Points (طلب المستخدم الرئيسي) */}
                <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 border-b border-slate-200/70 pb-2">
                    <span className="flex items-center gap-1.5 text-purple-700 font-black">
                      <Coins className="w-4 h-4" />
                      <span>الحسابات والخصومات</span>
                    </span>
                    <span className="text-[11px] text-slate-500 font-sans">
                      تفصيل الفاتورة
                    </span>
                  </div>

                  {/* Subtotal */}
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>قيمة الأصناف (المجموع الفرعي):</span>
                    <span className="font-mono font-bold text-slate-800">{subtotalAmount} ج.م</span>
                  </div>

                  {/* Delivery Fee */}
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>رسوم التوصيل:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {(selectedOrderDetails.deliveryFee && selectedOrderDetails.deliveryFee > 0)
                        ? `${selectedOrderDetails.deliveryFee} ج.م`
                        : <span className="text-emerald-700 font-sans">مجاناً</span>}
                    </span>
                  </div>

                  {/* Promo Code Discount */}
                  {hasPromoDiscount && (
                    <div className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 animate-fadeIn">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <span className="font-bold block">كوبون خصم مطبق:</span>
                          {selectedOrderDetails.promoCode && (
                            <span className="font-mono font-black bg-emerald-200/70 text-emerald-900 px-2 py-0.5 rounded-md border border-emerald-300 text-[11px] inline-block mt-0.5">
                              {selectedOrderDetails.promoCode}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono font-black text-emerald-700 text-sm">
                        - {selectedOrderDetails.discount || 0} ج.م
                      </span>
                    </div>
                  )}

                  {/* Wallet / Points Discount */}
                  {hasWalletDiscount && (
                    <div className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 animate-fadeIn">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <span className="font-bold block">خصم استبدال النقاط والمحفظة:</span>
                          <span className="text-[10px] text-amber-700 block">تم خصم الرصيد من محفظة العميل</span>
                        </div>
                      </div>
                      <span className="font-mono font-black text-amber-700 text-sm">
                        - {selectedOrderDetails.walletDiscount} ج.م
                      </span>
                    </div>
                  )}

                  {/* Points Earned from Order */}
                  {hasPointsEarned && (
                    <div className="flex items-center justify-between text-[11px] p-2.5 rounded-xl bg-purple-50/80 border border-purple-200/70 text-purple-800">
                      <div className="flex items-center gap-1.5">
                        <Gift className="w-4 h-4 text-purple-600 shrink-0" />
                        <span>نقاط ولاء مكتسبة من هذا الطلب:</span>
                      </div>
                      <span className="font-mono font-black text-purple-700 text-xs">
                        +{selectedOrderDetails.pointsEarned} نقطة 🎁
                      </span>
                    </div>
                  )}

                  {/* If no promo or points discount */}
                  {!hasPromoDiscount && !hasWalletDiscount && (
                    <div className="text-[11px] text-slate-400 italic pt-0.5">
                      لم يتم تطبيق أي كوبونات خصم أو نقاط ولاء على هذا الطلب.
                    </div>
                  )}

                  {/* Final Total Banner */}
                  <div className="mt-2 pt-2.5 border-t border-slate-200 flex justify-between items-center bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-3.5 rounded-2xl shadow-md shadow-purple-600/20">
                    <div>
                      <span className="text-[11px] text-purple-200 block font-medium">المبلغ الإجمالي المستحق:</span>
                      <span className="text-xs text-white font-black">صافي الحساب المطلوب تحصيله</span>
                    </div>
                    <span className="text-xl sm:text-2xl font-black font-mono text-white">
                      {selectedOrderDetails.total} ج.م
                    </span>
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div className="p-4 sm:p-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0 bg-white">
                <button
                  type="button"
                  onClick={() => {
                    const text = `📋 تفاصيل الطلب #${selectedOrderDetails.orderNumber}\nالفرع: ${selectedOrderDetails.branch?.name}\nالعميل: ${selectedOrderDetails.customerName} (${selectedOrderDetails.customerPhone})\nالمكان: ${cleanAddressText(selectedOrderDetails.addressText)}\nالمطلوب: ${selectedOrderDetails.total} ج.م`;
                    navigator.clipboard.writeText(text);
                    alert('تم نسخ ملخص الطلب بنجاح إلى الحافظة!');
                  }}
                  className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 shadow-2xs active:scale-95"
                >
                  <Copy className="w-3.5 h-3.5 text-purple-600" />
                  <span>نسخ الملخص</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedOrderDetails(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black transition-all active:scale-95"
                >
                  إغلاق النافذة
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* D. Add Banner Modal */}
      {showAddBannerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-purple-400" />
                <h3 className="font-black text-base text-slate-900">إضافة بانر إعلاني جديد</h3>
              </div>
              <button 
                onClick={() => setShowAddBannerModal(false)} 
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBanner} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
              {/* صورة الإعلان */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {newBannerImageUrl ? (
                    <img
                      src={getFullImageUrl(newBannerImageUrl)}
                      alt="معاينة"
                      className="w-16 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100"
                    />
                  ) : (
                    <div className="w-16 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">صورة البانر</span>
                    <span className="text-[10px] text-slate-500">بانر عريض جذاب (اختياري)</span>
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-700 border border-purple-500/30 rounded-xl text-xs font-bold transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingBannerImage ? 'جاري الرفع...' : (newBannerImageUrl ? 'تغيير الصورة' : 'رفع صورة')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingBannerImage}
                    onChange={handleUploadBannerImage}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">عنوان الإعلان الرئيسي *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: خصم 20% على جميع وجبات البرجر اليوم!"
                  value={newBannerTitle}
                  onChange={e => setNewBannerTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الوصف الفرعي (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثال: اطلب الآن واستلم في أقل من 15 دقيقة"
                  value={newBannerSubtitle}
                  onChange={e => setNewBannerSubtitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">نص الشارة العلوية (Badge)</label>
                  <input
                    type="text"
                    value={newBannerBadge}
                    onChange={e => setNewBannerBadge(e.target.value)}
                    placeholder="مثال: عرض خاص ⚡"
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">المطعم التابع له البانر (اختياري)</label>
                  <select
                    onChange={(e) => {
                      const bId = e.target.value;
                      if (!bId) {
                        setNewBannerLink('');
                      } else {
                        const targetB = branches.find((b: any) => b.id === bId);
                        setNewBannerLink(`?branch=${targetB?.slug || bId}`);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 mb-2"
                  >
                    <option value="">-- إعلان عام (يظهر للجميع) --</option>
                    {branches.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>

                  <label className="block text-xs font-bold text-slate-600 mb-1">رابط التوجيه أو المطعم (اختياري)</label>
                  <input
                    type="text"
                    value={newBannerLink}
                    onChange={e => setNewBannerLink(e.target.value)}
                    placeholder="مثال: ?branch=shawarma&item=item_id"
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                    dir="ltr"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    يتم ربط البانر بالمطعم المختار ويظهر في شاشة العروض الخاصة به مباشرة بالإضافة للشاشة الرئيسية.
                  </p>
                </div>
              </div>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddBannerModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
                >
                  حفظ ونشر الإعلان
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* D2. Edit Banner Modal */}
      {editingBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-purple-400" />
                <h3 className="font-black text-base text-slate-900">تعديل البانر الإعلاني</h3>
              </div>
              <button 
                onClick={() => setEditingBanner(null)} 
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBanner} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {editBannerImageUrl ? (
                    <img
                      src={getFullImageUrl(editBannerImageUrl)}
                      alt="معاينة"
                      className="w-16 h-12 rounded-lg object-cover border border-slate-200 bg-slate-100"
                    />
                  ) : (
                    <div className="w-16 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">صورة البانر</span>
                    <span className="text-[10px] text-slate-500">تحديث صورة الإعلان</span>
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-700 border border-purple-500/30 rounded-xl text-xs font-bold transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingEditBannerImage ? 'جاري الرفع...' : 'تغيير الصورة'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingEditBannerImage}
                    onChange={handleUploadEditBannerImage}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">عنوان الإعلان الرئيسي *</label>
                <input
                  type="text"
                  required
                  value={editBannerTitle}
                  onChange={e => setEditBannerTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الوصف الفرعي (اختياري)</label>
                <input
                  type="text"
                  value={editBannerSubtitle}
                  onChange={e => setEditBannerSubtitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">نص الشارة العلوية (Badge)</label>
                  <input
                    type="text"
                    value={editBannerBadge}
                    onChange={e => setEditBannerBadge(e.target.value)}
                    placeholder="مثال: عرض خاص ⚡"
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">المطعم التابع له البانر (اختياري)</label>
                  <select
                    onChange={(e) => {
                      const bId = e.target.value;
                      if (!bId) {
                        setEditBannerLink('');
                      } else {
                        const targetB = branches.find((b: any) => b.id === bId);
                        setEditBannerLink(`?branch=${targetB?.slug || bId}`);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 mb-2"
                  >
                    <option value="">-- إعلان عام (يظهر للجميع) --</option>
                    {branches.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>

                  <label className="block text-xs font-bold text-slate-600 mb-1">رابط التوجيه أو المطعم (اختياري)</label>
                  <input
                    type="text"
                    value={editBannerLink}
                    onChange={e => setEditBannerLink(e.target.value)}
                    placeholder="مثال: ?branch=shawarma&item=item_id"
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono"
                    dir="ltr"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    يتم ربط البانر بالمطعم المختار ويظهر في شاشة العروض الخاصة به مباشرة بالإضافة للشاشة الرئيسية.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 p-3 bg-slate-100 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={editBannerActive}
                  onChange={e => setEditBannerActive(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-0"
                />
                <span className="text-xs font-bold text-slate-800">مفعل ويظهر للعملاء في الصفحة الرئيسية</span>
              </label>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingBanner(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
                >
                  حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* E. Add Promo Code Modal */}
      {showAddPromoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-purple-400" />
                <h3 className="font-black text-base text-slate-900">إنشاء كوبون خصم جديد</h3>
              </div>
              <button 
                onClick={() => setShowAddPromoModal(false)} 
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePromo} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">كود الكوبون (رمز الخصم) *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: UNI20 أو STUDENT15"
                    value={newPromoCode}
                    onChange={e => setNewPromoCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 uppercase font-mono font-bold tracking-wider"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">نوع الخصم</label>
                    <select
                      value={newPromoType}
                      onChange={e => setNewPromoType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="FIXED">مبلغ ثابت (ج.م)</option>
                      <option value="PERCENT">نسبة مئوية (%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">قيمة الخصم *</label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      required
                      value={newPromoValue}
                      onChange={e => setNewPromoValue(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">الحد الأدنى للطلب (ج.م)</label>
                    <input
                      type="number"
                      min="0"
                      value={newPromoMinOrder}
                      onChange={e => setNewPromoMinOrder(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">أقصى عدد مرات الاستخدام</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="غير محدود (∞)"
                      value={newPromoMaxUses}
                      onChange={e => setNewPromoMaxUses(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono font-bold"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 bg-slate-100 rounded-xl cursor-pointer border border-slate-200 hover:bg-slate-200/60 transition-colors">
                  <input
                    type="checkbox"
                    checked={newPromoOncePerUser}
                    onChange={e => setNewPromoOncePerUser(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-0 w-4 h-4 accent-purple-600 cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">متاح للاستخدام مرة واحدة فقط لكل عميل</span>
                    <span className="text-[10px] text-slate-500">يمنع نفس العميل من استخدام الكوبون أكثر من مرة</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 bg-indigo-50/70 rounded-xl cursor-pointer border border-indigo-200/80 hover:bg-indigo-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={newPromoAutoApply}
                    onChange={e => setNewPromoAutoApply(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-0 w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-black text-indigo-950 block">⚡ تطبيق تلقائي افتراضياً في شاشة الدفع</span>
                    <span className="text-[10px] text-indigo-700/80 leading-relaxed block">
                      ينضاف تلقائياً للعميل عند فتح السلة، ويتوقف تلقائياً فور نفاد العدد المحدد أو إذا استخدمه العميل من قبل
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 bg-teal-50/70 rounded-xl cursor-pointer border border-teal-200/80 hover:bg-teal-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={newPromoShowInDeals}
                    onChange={e => setNewPromoShowInDeals(e.target.checked)}
                    className="rounded text-teal-600 focus:ring-0 w-4 h-4 accent-teal-600 cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-black text-teal-950 block">🎟️ إظهار الكوبون في قسم العروض (قائمة الكوبونات)</span>
                    <span className="text-[10px] text-teal-700/80 leading-relaxed block">
                      ألغِ التفعيل لإخفاء الكوبون من قسم العروض للعملاء (مفيد لكوبونات التعويض أو الأكواد الخاصة)
                    </span>
                  </div>
                </label>

                {/* تخصيص الكوبون لعميل محدد (تعويض / خاص) */}
                <div className="p-3.5 bg-slate-100 rounded-xl space-y-2.5 border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    العملاء المسموح لهم باستخدام الكوبون
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewPromoUserMode('ALL');
                        setNewPromoAssignedUserId('');
                        setNewPromoAssignedPhone('');
                        setNewPromoAssignedName('');
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        newPromoUserMode === 'ALL'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>👥</span>
                      <span>جميع العملاء</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPromoUserMode('SPECIFIC');
                        setNewPromoShowInDeals(false);
                        setNewPromoOncePerUser(true);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        newPromoUserMode === 'SPECIFIC'
                          ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>👤</span>
                      <span>عميل محدد فقط</span>
                    </button>
                  </div>

                  {newPromoUserMode === 'SPECIFIC' && (
                    <div className="pt-2 border-t border-slate-200 mt-2 space-y-2">
                      {(newPromoAssignedUserId || newPromoAssignedPhone) ? (
                        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-2">
                          <div className="text-xs min-w-0">
                            <span className="font-black text-rose-950 block truncate">
                              👤 {newPromoAssignedName || 'عميل مخصص بالرقم'}
                            </span>
                            {newPromoAssignedPhone && (
                              <span className="font-mono text-[11px] text-rose-700 font-bold block">
                                {newPromoAssignedPhone}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setNewPromoAssignedUserId('');
                              setNewPromoAssignedPhone('');
                              setNewPromoAssignedName('');
                            }}
                            className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-black shrink-0"
                          >
                            تغيير
                          </button>
                        </div>
                      ) : (
                        <>
                          <input
                            type="text"
                            placeholder="ابحث باسم العميل أو رقم هاتفه لاختياره..."
                            value={newPromoUserSearch}
                            onChange={(e) => setNewPromoUserSearch(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                          <div className="max-h-36 overflow-y-auto space-y-1 p-1 bg-white rounded-xl border border-slate-200 custom-scrollbar">
                            {students
                              .filter((s: any) => {
                                if (s.role === 'SUPERADMIN') return false;
                                const q = newPromoUserSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  (s.name && s.name.toLowerCase().includes(q)) ||
                                  (s.phone && String(s.phone).includes(q))
                                );
                              })
                              .slice(0, 30)
                              .map((s: any) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => {
                                    setNewPromoAssignedUserId(s.id);
                                    setNewPromoAssignedPhone(s.phone || '');
                                    setNewPromoAssignedName(s.name || '');
                                    setNewPromoUserSearch('');
                                  }}
                                  className="w-full text-right px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="font-bold text-slate-800 truncate">{s.name || 'عميل'}</span>
                                  <span className="font-mono text-[11px] text-slate-500 shrink-0">{s.phone}</span>
                                </button>
                              ))}
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              أو اكتب رقم هاتف العميل مباشرة (حتى لو غير ظاهر في البحث):
                            </label>
                            <input
                              type="tel"
                              placeholder="مثال: 01012345678"
                              value={newPromoAssignedPhone}
                              onChange={(e) => setNewPromoAssignedPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                            />
                          </div>
                        </>
                      )}
                      <p className="text-[10px] text-rose-700 font-bold">
                        🔒 لن يتمكن أي حساب آخر من تفعيل أو استخدام هذا الكوبون نهائياً.
                      </p>
                    </div>
                  )}
                </div>

                {/* Branch Applicability Scope */}
                <div className="p-3.5 bg-slate-100 rounded-xl space-y-2.5 border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    نطاق صلاحية الكوبون (الفروع والمطاعم)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewPromoScope('ALL');
                        setNewPromoBranchIds([]);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        newPromoScope === 'ALL'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>🌐</span>
                      <span>كافة الفروع</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewPromoScope('SPECIFIC')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        newPromoScope === 'SPECIFIC'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>🏪</span>
                      <span>فروع محددة</span>
                    </button>
                  </div>

                  {newPromoScope === 'SPECIFIC' && (
                    <div className="pt-2 border-t border-slate-200 mt-2 space-y-1.5">
                      <p className="text-[11px] text-slate-500 font-bold mb-1">اختر الفروع التي يعمل بها الكوبون:</p>
                      <div className="max-h-40 overflow-y-auto space-y-1.5 p-1 custom-scrollbar">
                        {branches.map((b: any) => {
                          const isChecked = newPromoBranchIds.includes(b.id);
                          return (
                            <label
                              key={b.id}
                              className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition-colors border ${
                                isChecked
                                  ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <Store className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                <span>{b.name}</span>
                              </div>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setNewPromoBranchIds((prev: any) => [...prev, b.id]);
                                  } else {
                                    setNewPromoBranchIds((prev: any) => prev.filter((id: any) => id !== b.id));
                                  }
                                }}
                                className="rounded text-purple-600 focus:ring-0 w-4 h-4 accent-purple-600 cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                      {newPromoBranchIds.length === 0 && (
                        <p className="text-[10px] text-amber-400 font-bold mt-1">⚠️ يرجى تحديد فرع واحد على الأقل، أو اختيار "كافة الفروع"</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddPromoModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
                >
                  إنشاء الكوبون
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* E2. Edit Promo Code Modal */}
      {editingPromo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md my-auto flex flex-col max-h-[90vh] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-purple-400" />
                <h3 className="font-black text-base text-slate-900">تعديل كوبون الخصم: {editingPromo.code}</h3>
              </div>
              <button 
                onClick={() => setEditingPromo(null)} 
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPromo} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">كود الكوبون (رمز الخصم) *</label>
                  <input
                    type="text"
                    required
                    value={editPromoCode}
                    onChange={e => setEditPromoCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 uppercase font-mono font-bold tracking-wider"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">نوع الخصم</label>
                    <select
                      value={editPromoType}
                      onChange={e => setEditPromoType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="FIXED">مبلغ ثابت (ج.م)</option>
                      <option value="PERCENT">نسبة مئوية (%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">قيمة الخصم *</label>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      required
                      value={editPromoValue}
                      onChange={e => setEditPromoValue(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">الحد الأدنى للطلب (ج.م)</label>
                    <input
                      type="number"
                      min="0"
                      value={editPromoMinOrder}
                      onChange={e => setEditPromoMinOrder(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">أقصى عدد مرات الاستخدام</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="غير محدود (∞)"
                      value={editPromoMaxUses}
                      onChange={e => setEditPromoMaxUses(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-purple-500 font-mono font-bold"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 bg-slate-100 rounded-xl cursor-pointer border border-slate-200 hover:bg-slate-200/60 transition-colors">
                  <input
                    type="checkbox"
                    checked={editPromoOncePerUser}
                    onChange={e => setEditPromoOncePerUser(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-0 w-4 h-4 accent-purple-600 cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">متاح للاستخدام مرة واحدة فقط لكل عميل</span>
                    <span className="text-[10px] text-slate-500">يمنع نفس العميل من استخدام الكوبون أكثر من مرة</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 bg-indigo-50/70 rounded-xl cursor-pointer border border-indigo-200/80 hover:bg-indigo-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={editPromoAutoApply}
                    onChange={e => setEditPromoAutoApply(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-0 w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-black text-indigo-950 block">⚡ تطبيق تلقائي افتراضياً في شاشة الدفع</span>
                    <span className="text-[10px] text-indigo-700/80 leading-relaxed block">
                      ينضاف تلقائياً للعميل عند فتح السلة، ويتوقف تلقائياً فور نفاد العدد المحدد أو إذا استخدمه العميل من قبل
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 bg-teal-50/70 rounded-xl cursor-pointer border border-teal-200/80 hover:bg-teal-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={editPromoShowInDeals}
                    onChange={e => setEditPromoShowInDeals(e.target.checked)}
                    className="rounded text-teal-600 focus:ring-0 w-4 h-4 accent-teal-600 cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-black text-teal-950 block">🎟️ إظهار الكوبون في قسم العروض (قائمة الكوبونات)</span>
                    <span className="text-[10px] text-teal-700/80 leading-relaxed block">
                      ألغِ التفعيل لإخفاء الكوبون من قسم العروض للعملاء (مفيد لكوبونات التعويض أو الأكواد الخاصة)
                    </span>
                  </div>
                </label>

                {/* تخصيص الكوبون لعميل محدد (تعويض / خاص) */}
                <div className="p-3.5 bg-slate-100 rounded-xl space-y-2.5 border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    العملاء المسموح لهم باستخدام الكوبون
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditPromoUserMode('ALL');
                        setEditPromoAssignedUserId('');
                        setEditPromoAssignedPhone('');
                        setEditPromoAssignedName('');
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        editPromoUserMode === 'ALL'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>👥</span>
                      <span>جميع العملاء</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditPromoUserMode('SPECIFIC');
                        setEditPromoShowInDeals(false);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        editPromoUserMode === 'SPECIFIC'
                          ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>👤</span>
                      <span>عميل محدد فقط</span>
                    </button>
                  </div>

                  {editPromoUserMode === 'SPECIFIC' && (
                    <div className="pt-2 border-t border-slate-200 mt-2 space-y-2">
                      {(editPromoAssignedUserId || editPromoAssignedPhone) ? (
                        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-2">
                          <div className="text-xs min-w-0">
                            <span className="font-black text-rose-950 block truncate">
                              👤 {editPromoAssignedName || 'عميل مخصص بالرقم'}
                            </span>
                            {editPromoAssignedPhone && (
                              <span className="font-mono text-[11px] text-rose-700 font-bold block">
                                {editPromoAssignedPhone}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditPromoAssignedUserId('');
                              setEditPromoAssignedPhone('');
                              setEditPromoAssignedName('');
                            }}
                            className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-black shrink-0"
                          >
                            تغيير
                          </button>
                        </div>
                      ) : (
                        <>
                          <input
                            type="text"
                            placeholder="ابحث باسم العميل أو رقم هاتفه لاختياره..."
                            value={editPromoUserSearch}
                            onChange={(e) => setEditPromoUserSearch(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                          <div className="max-h-36 overflow-y-auto space-y-1 p-1 bg-white rounded-xl border border-slate-200 custom-scrollbar">
                            {students
                              .filter((s: any) => {
                                if (s.role === 'SUPERADMIN') return false;
                                const q = editPromoUserSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  (s.name && s.name.toLowerCase().includes(q)) ||
                                  (s.phone && String(s.phone).includes(q))
                                );
                              })
                              .slice(0, 30)
                              .map((s: any) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => {
                                    setEditPromoAssignedUserId(s.id);
                                    setEditPromoAssignedPhone(s.phone || '');
                                    setEditPromoAssignedName(s.name || '');
                                    setEditPromoUserSearch('');
                                  }}
                                  className="w-full text-right px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="font-bold text-slate-800 truncate">{s.name || 'عميل'}</span>
                                  <span className="font-mono text-[11px] text-slate-500 shrink-0">{s.phone}</span>
                                </button>
                              ))}
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              أو اكتب رقم هاتف العميل مباشرة:
                            </label>
                            <input
                              type="tel"
                              placeholder="مثال: 01012345678"
                              value={editPromoAssignedPhone}
                              onChange={(e) => setEditPromoAssignedPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                            />
                          </div>
                        </>
                      )}
                      <p className="text-[10px] text-rose-700 font-bold">
                        🔒 لن يتمكن أي حساب آخر من تفعيل أو استخدام هذا الكوبون نهائياً.
                      </p>
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2.5 p-3 bg-slate-100 rounded-xl cursor-pointer border border-slate-200 hover:bg-slate-200/60 transition-colors">
                  <input
                    type="checkbox"
                    checked={editPromoActive}
                    onChange={e => setEditPromoActive(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-0 w-4 h-4 accent-purple-600 cursor-pointer shrink-0"
                  />
                  <span className="text-xs font-bold text-slate-800">تفعيل الكوبون للعملاء</span>
                </label>

                {/* Branch Applicability Scope */}
                <div className="p-3.5 bg-slate-100 rounded-xl space-y-2.5 border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    نطاق صلاحية الكوبون (الفروع والمطاعم)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditPromoScope('ALL');
                        setEditPromoBranchIds([]);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        editPromoScope === 'ALL'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>🌐</span>
                      <span>كافة الفروع</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditPromoScope('SPECIFIC')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center flex items-center justify-center gap-1.5 ${
                        editPromoScope === 'SPECIFIC'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>🏪</span>
                      <span>فروع محددة</span>
                    </button>
                  </div>

                  {editPromoScope === 'SPECIFIC' && (
                    <div className="pt-2 border-t border-slate-200 mt-2 space-y-1.5">
                      <p className="text-[11px] text-slate-500 font-bold mb-1">اختر الفروع التي يعمل بها الكوبون:</p>
                      <div className="max-h-40 overflow-y-auto space-y-1.5 p-1 custom-scrollbar">
                        {branches.map((b: any) => {
                          const isChecked = editPromoBranchIds.includes(b.id);
                          return (
                            <label
                              key={b.id}
                              className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition-colors border ${
                                isChecked
                                  ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <Store className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                <span>{b.name}</span>
                              </div>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEditPromoBranchIds((prev: any) => [...prev, b.id]);
                                  } else {
                                    setEditPromoBranchIds((prev: any) => prev.filter((id: any) => id !== b.id));
                                  }
                                }}
                                className="rounded text-purple-600 focus:ring-0 w-4 h-4 accent-purple-600 cursor-pointer"
                              />
                            </label>
                          );
                        })}
                      </div>
                      {editPromoBranchIds.length === 0 && (
                        <p className="text-[10px] text-amber-400 font-bold mt-1">⚠️ يرجى تحديد فرع واحد على الأقل، أو اختيار "كافة الفروع"</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingPromo(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
                >
                  حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Flash Deal Add/Edit Modal */}
      {showAddFlashDealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl my-auto flex flex-col max-h-[92vh] shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 pb-3 border-b border-slate-200 shrink-0 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500/20 to-amber-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Flame className="w-5 h-5 text-rose-500" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">
                    {editingFlashDeal ? 'تعديل عرض الفلاش الموقوت' : 'إنشاء عرض فلاش موقوت جديد 🔥'}
                  </h3>
                  <span className="text-[11px] text-slate-500">عروض البريك والصفقات الترويجية مع عد تنازلي حي</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddFlashDealModal(false);
                  setEditingFlashDeal(null);
                }}
                className="text-slate-500 hover:text-slate-900 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveFlashDeal} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    عنوان العرض الرئيسي *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: وجبة بريك كرسبي + كانز هدية"
                    value={dealTitle}
                    onChange={e => setDealTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 placeholder-slate-400 font-bold"
                  />
                </div>

                {/* Subtitle */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    وصف أو تفاصيل العرض (اختياري)
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: عرض خاص ومحدود حتى نهاية فترة البريك"
                    value={dealSubtitle}
                    onChange={e => setDealSubtitle(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 placeholder-slate-400"
                  />
                </div>

                {/* Badge text & quick presets */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    شارة العرض (Badge)
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {['عرض البريك 🔥', 'ساعة الحظ ⚡', 'وفر للغدا 🍔', 'عرض المساء 🌙', 'خصم حصري 🏷️', 'كومبو التوفير 🚀'].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDealBadge(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          dealBadge === preset
                            ? 'bg-rose-500 text-white border-rose-400 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={dealBadge}
                    onChange={e => setDealBadge(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 font-bold"
                  />
                </div>

                {/* Deal Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">نوع العرض</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setDealType('COMBO')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                        dealType === 'COMBO'
                          ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      وجبة / كومبو 🍔
                    </button>
                    <button
                      type="button"
                      onClick={() => setDealType('PROMO')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                        dealType === 'PROMO'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      كوبون خصم 🏷️
                    </button>
                    <button
                      type="button"
                      onClick={() => setDealType('CUSTOM')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                        dealType === 'CUSTOM'
                          ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/30'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      عرض مخصص ✨
                    </button>
                  </div>
                </div>

                {/* Branch Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      المطعم / الفرع المرتبط
                    </label>
                    <select
                      value={dealBranchId}
                      onChange={e => {
                        const newBId = e.target.value;
                        setDealBranchId(newBId);
                        setDealMenuItemId('');
                        loadBranchItemsForDeal(newBId);
                      }}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500"
                    >
                      <option value="">بدون مطعم محدد (عام)</option>
                      {branches.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Menu Item picker (if branch is chosen) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      ربط بصنف من القائمة
                    </label>
                    <select
                      value={dealMenuItemId}
                      onChange={e => {
                        const mId = e.target.value;
                        setDealMenuItemId(mId);
                        const selectedItem = dealBranchItems.find((it: any) => it.id === mId);
                        if (selectedItem) {
                          const itemPrice = (selectedItem.originalBasePrice && Number(selectedItem.originalBasePrice) > 0)
                            ? selectedItem.originalBasePrice
                            : (selectedItem.basePrice && Number(selectedItem.basePrice) > 0)
                            ? selectedItem.basePrice
                            : (selectedItem.sizes?.[0]?.price && Number(selectedItem.sizes[0].price) > 0)
                            ? selectedItem.sizes[0].price
                            : (selectedItem.price || 0);

                          setDealOriginalPrice(String(itemPrice));
                          setDealTitle(selectedItem.name);
                          if (selectedItem.imageUrl) {
                            setDealImageUrl(selectedItem.imageUrl);
                          }
                        }
                      }}
                      disabled={!dealBranchId}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 disabled:opacity-50"
                    >
                      <option value="">{dealBranchId ? '-- اختر صنفاً لربطه --' : 'اختر الفرع أولاً'}</option>
                      {dealBranchItems.map((item: any) => {
                        const itemPrice = item.originalBasePrice ?? item.basePrice ?? item.price ?? item.sizes?.[0]?.price ?? 0;
                        return (
                          <option key={item.id} value={item.id}>
                            {item.name} ({itemPrice} ج.م)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Prices: Original & Discount */}
                <div className="p-3.5 bg-slate-100 rounded-2xl border border-slate-200 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        السعر الأصلي قبل الخصم (ج.م)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="مثال: 95"
                        value={dealOriginalPrice}
                        onChange={e => setDealOriginalPrice(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-rose-400 mb-1">
                        سعر الفلاش المخفض (ج.م) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="مثال: 65"
                        value={dealDiscountPrice}
                        onChange={e => setDealDiscountPrice(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-rose-500/50 rounded-xl text-xs text-rose-700 focus:ring-2 focus:ring-rose-500 font-mono font-black"
                      />
                    </div>
                  </div>

                  {/* Calculated savings display */}
                  {Boolean(dealOriginalPrice && dealDiscountPrice && parseFloat(dealOriginalPrice) > parseFloat(dealDiscountPrice)) && (
                    <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50 border border-emerald-200/40 text-[11px]">
                      <span className="text-emerald-400 font-bold">
                        🎉 نسبة التوفير للعميل:
                      </span>
                      <span className="text-emerald-700 font-black font-mono">
                        وفر {(parseFloat(dealOriginalPrice) - parseFloat(dealDiscountPrice)).toFixed(1)} ج.م (
                        {Math.round(((parseFloat(dealOriginalPrice) - parseFloat(dealDiscountPrice)) / parseFloat(dealOriginalPrice)) * 100)}%)
                      </span>
                    </div>
                  )}
                </div>

                {/* Promo Code if applicable */}
                {dealType === 'PROMO' && (
                  <div>
                    <label className="block text-xs font-bold text-purple-700 mb-1">
                      كود الخصم المرتبط *
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: FLASH20"
                      value={dealPromoCode}
                      onChange={e => setDealPromoCode(e.target.value.toUpperCase())}
                      className="w-full px-3.5 py-2 bg-slate-100 border border-purple-500/50 rounded-xl text-xs text-purple-700 uppercase font-mono font-black tracking-wider focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                )}

                {/* Expiry Date & Duration Presets */}
                <div className="p-3.5 bg-slate-100 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                      <Timer className="w-3.5 h-3.5 text-amber-400" />
                      <span>موعد وتاريخ انتهاء العرض (العد التنازلي) *</span>
                    </label>
                  </div>

                  {/* Quick Duration Buttons */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: '+ 1 ساعة', hours: 1 },
                      { label: '+ 3 ساعات', hours: 3 },
                      { label: '+ 24 ساعة', hours: 24 },
                      { label: 'أسبوع', hours: 24 * 7 },
                      { label: 'شهر كامل (موصى به)', hours: 24 * 30 },
                      { label: 'سنة (عرض دائم)', hours: 24 * 365 }
                    ].map(btn => (
                      <button
                        key={btn.hours}
                        type="button"
                        onClick={() => {
                          const exp = new Date(Date.now() + btn.hours * 3600 * 1000);
                          const tzOffset = exp.getTimezoneOffset() * 60000;
                          setDealExpiresAt(new Date(exp.getTime() - tzOffset).toISOString().slice(0, 16));
                        }}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white border border-slate-200 text-slate-600 hover:text-amber-800 hover:border-amber-500/50 transition-colors"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="datetime-local"
                    required
                    value={dealExpiresAt}
                    onChange={e => setDealExpiresAt(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 font-mono font-bold"
                  />
                </div>

                {/* Max Quantity & Per-User Limit (Task 1 & Task 3) */}
                <div className="p-3.5 bg-slate-100 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">حدود المخزون والطلبات</span>
                    <label className="flex items-center gap-1.5 text-xs text-amber-800 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={dealIsUnlimited}
                        onChange={e => setDealIsUnlimited(e.target.checked)}
                        className="rounded border-slate-200 text-amber-500 focus:ring-amber-500 w-4 h-4"
                      />
                      <span>كمية غير محدودة ♾️</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">
                        الكمية المتاحة للعرض الكلي
                      </label>
                      <input
                        type="number"
                        min="1"
                        disabled={dealIsUnlimited}
                        placeholder={dealIsUnlimited ? 'كمية غير محدودة ♾️' : 'مثال: 30'}
                        value={dealIsUnlimited ? '' : dealMaxQuantity}
                        onChange={e => setDealMaxQuantity(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 font-mono font-bold disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-rose-700 mb-1">
                        الحد الأقصى لكل عميل/حساب 👤
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="اتركه فارغاً لغير محدود (مثال: 1)"
                        value={dealMaxPerUser}
                        onChange={e => setDealMaxPerUser(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500 font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>

                {/* Recurring Schedule (Task 3) */}
                <div className="p-3.5 bg-slate-100 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      <span>جدولة التكرار التلقائي (يومي أو أوقات محددة)</span>
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-indigo-700 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={dealIsRecurring}
                        onChange={e => setDealIsRecurring(e.target.checked)}
                        className="rounded border-slate-200 text-indigo-500 focus:ring-indigo-500 w-4 h-4"
                      />
                      <span>تفعيل التكرار المجدول 🔄</span>
                    </label>
                  </div>

                  {dealIsRecurring && (
                    <div className="space-y-3 pt-2 border-t border-slate-200">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                          أيام تشغيل العرض أسبوعياً:
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {[
                            { id: 'ALL', label: 'كل يوم' },
                            { id: 'SUN', label: 'الأحد' },
                            { id: 'MON', label: 'الإثنين' },
                            { id: 'TUE', label: 'الثلاثاء' },
                            { id: 'WED', label: 'الأربعاء' },
                            { id: 'THU', label: 'الخميس' },
                            { id: 'FRI', label: 'الجمعة' },
                            { id: 'SAT', label: 'السبت' },
                          ].map(day => {
                            const isSelected = dealRecurringDays === 'ALL' 
                              ? day.id === 'ALL'
                              : dealRecurringDays.split(',').includes(day.id);
                            return (
                              <button
                                key={day.id}
                                type="button"
                                onClick={() => {
                                  if (day.id === 'ALL') {
                                    setDealRecurringDays('ALL');
                                  } else {
                                    let current = dealRecurringDays === 'ALL' ? [] : dealRecurringDays.split(',').filter(Boolean);
                                    if (current.includes(day.id)) {
                                      current = current.filter((d: any) => d !== day.id);
                                    } else {
                                      current.push(day.id);
                                    }
                                    setDealRecurringDays(current.length === 0 ? 'ALL' : current.join(','));
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                  isSelected 
                                    ? 'bg-indigo-600 text-white' 
                                    : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                                }`}
                              >
                                {day.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            ساعة البدء اليومية:
                          </label>
                          <input
                            type="time"
                            value={dealDailyStartTime}
                            onChange={e => setDealDailyStartTime(e.target.value)}
                            style={{ colorScheme: 'light' }}
                            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            ساعة الانتهاء اليومية:
                          </label>
                          <input
                            type="time"
                            value={dealDailyEndTime}
                            onChange={e => setDealDailyEndTime(e.target.value)}
                            style={{ colorScheme: 'light' }}
                            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Active Toggle */}
                <div>
                  <label className="flex items-center gap-2 p-3 bg-slate-100 rounded-xl cursor-pointer border border-slate-200 hover:bg-slate-200/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={dealIsActive}
                      onChange={e => setDealIsActive(e.target.checked)}
                      className="rounded text-rose-600 focus:ring-0 w-4 h-4 accent-rose-600 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-800">العرض نشط ويظهر للعملاء فوراً</span>
                  </label>
                </div>

                {/* Deal Image URL + Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">صورة العرض</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="رابط الصورة (URL) أو ارفع من جهازك"
                      value={dealImageUrl}
                      onChange={e => setDealImageUrl(e.target.value)}
                      className="flex-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-rose-500"
                    />
                    <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 cursor-pointer flex items-center gap-1.5 shrink-0 transition-colors">
                      <Upload className="w-3.5 h-3.5 text-rose-400" />
                      <span>{uploadingDealImage ? 'جاري الرفع...' : 'رفع صورة'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingDealImage}
                        onChange={handleUploadDealImage}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {dealImageUrl && (
                    <div className="mt-2 flex items-center gap-2">
                      <img
                        src={getFullImageUrl(dealImageUrl)}
                        alt="معاينة"
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-100"
                      />
                      <span className="text-[10px] text-slate-500">معاينة صورة العرض المحددة</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddFlashDealModal(false);
                    setEditingFlashDeal(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white rounded-xl text-xs font-black shadow-lg shadow-rose-600/30 transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Flame className="w-4 h-4" />
                  <span>{editingFlashDeal ? 'حفظ التعديلات' : 'نشر عرض الفلاش الآن 🔥'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
