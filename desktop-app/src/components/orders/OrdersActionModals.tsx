import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, 
  CheckCircle, 
  Truck, 
  XCircle, 
  Printer, 
  Phone, 
  MapPin, 
  User, 
  DollarSign, 
  ShoppingBag, 
  BellRing, 
  AlertTriangle,
  Eye,
  Image as ImageIcon,
  X,
  Tag,
  Timer,
  ArrowUpDown,
  History,
  ChefHat,
  Flame,
  Check,
  Calendar,
  Users,
  KeyRound,
  RotateCcw,
  MessageSquare,
  ArrowRight,
  Copy,
  ExternalLink,
  Navigation,
  Gift,
  Sparkles,
  Percent
} from 'lucide-react';
import { api, getFullImageUrl } from '../../services/api';
import { toast } from '../../utils/toast';
import { useLockBodyScroll } from '../../utils/scrollLock';
import { 
  getDisplayAddress,
  extractCoordinatesFromAddress,
  calculateDistanceMeters,
  calculateEtaMinutes,
  formatDistance,
  DEFAULT_CAMPUS_RESTAURANT_COORDS
} from '../../utils/address';
import { ReceiptModal } from '../ReceiptModal';
import { soundNotifier } from '../../services/audioAlert';
import { getAutoPrintEnabled, getAutoPrintOnAccept, printOrderReceipt } from '../../services/printer';
import { OrderDriverLiveMap } from '../OrderDriverLiveMap';

interface OrdersViewProps {
  orders: any[];
  branchName: string;
  branch?: any;
  socket?: any;
  liveDriverLocations?: Record<string, { lat: number; lng: number; orderId?: string; timestamp: number }>;
  onRefreshOrders: () => void;
  onOptimisticOrderUpdate?: (orderId: string, patch: Record<string, any>) => void;
  initialDetailedOrder?: any | null;
  onClearDetailedOrder?: () => void;
  onDetailedOrderOpenChange?: (isOpen: boolean) => void;
  newOrderTrigger?: number;
}

// دالات مساعدة لحساب الفترات الزمنية وتنسيقها
const formatDuration = (minutes: number | null | undefined): string => {
  if (minutes === null || minutes === undefined || isNaN(minutes)) return '-';
  if (minutes < 1) return 'أقل من دقيقة';
  if (minutes < 60) return `${Math.round(minutes)} دقيقة`;
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  return `${hrs} س ${rem > 0 ? `و ${rem} د` : ''}`;
};

const formatTimeOnly = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '-';
  }
};

const getDiffMins = (start?: string | null, end?: string | null): number | null => {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (isNaN(s) || isNaN(e)) return null;
  return Math.max(0, Math.round(((e - s) / 60000) * 10) / 10);
};

const cleanDriverName = (name?: string | null): string => {
  if (!name) return 'كابتن التوصيل';
  return name.replace(/\s*\(طيار عام\)\s*/g, '').trim() || name;
};


export const OrdersActionModals: React.FC<any> = ({
  orders,
  branchName,
  branch,
  socket,
  liveDriverLocations,
  trackingOrderMap,
  setTrackingOrderMap,
  returnModalOrder,
  setReturnModalOrder,
  returnPin,
  returnPinLoading,
  confirmingDirectReturn,
  printingOrder,
  setPrintingOrder,
  updatingId,
  acceptingOrder,
  setAcceptingOrder,
  prepMinutes,
  setPrepMinutes,
  rejectingOrder,
  setRejectingOrder,
  rejectionReason,
  setRejectionReason,
  compensationType,
  setCompensationType,
  compensationValue,
  setCompensationValue,
  compensationDiscountType,
  setCompensationDiscountType,
  compensationNote,
  setCompensationNote,
  proposingAddonOrder,
  setProposingAddonOrder,
  addonName,
  setAddonName,
  addonPrice,
  setAddonPrice,
  addonNote,
  setAddonNote,
  submittingAddon,
  handleSendAddonProposal,
  viewingProofUrl,
  setViewingProofUrl,
  drivers,
  editingCustomerCRM,
  setEditingCustomerCRM,
  crmNotesInput,
  setCrmNotesInput,
  crmBlockedInput,
  setCrmBlockedInput,
  savingCRM,
  handleSaveCustomerCRM,
  acceptDriverId,
  setAcceptDriverId,
  handleConfirmDirectReturn,
  handleConfirmReject,
  handleConfirmAccept,
  branchDeliveryZones = [],
  editingZoneOrder,
  setEditingZoneOrder,
  zoneAssignMode,
  setZoneAssignMode,
  selectedExistingZoneId,
  setSelectedExistingZoneId,
  manualZoneName,
  setManualZoneName,
  manualDeliveryFee,
  setManualDeliveryFee,
  saveManualZoneToBranch,
  setSaveManualZoneToBranch,
  savingOrderZone,
  handleSaveOrderDeliveryZone,
}) => {
  return (
    <>
      {/* Acceptance Modal: Estimated Time Chips & Interactive Driver Cards */}
      {acceptingOrder && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[92dvh] sm:max-h-[88vh] flex flex-col shadow-2xl overflow-hidden border border-slate-100">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-2xs">
                  <Timer className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">
                    {acceptingOrder.orderType === 'DELIVERY' ? 'تحديد وقت التجهيز والطيار' : 'تحديد وقت تجهيز الطلب'}
                  </h4>
                  <span className="text-[11px] font-bold text-slate-400">
                    طلب العميل #{acceptingOrder.orderNumber} ({acceptingOrder.orderType === 'DELIVERY' ? '🛵 توصيل' : '🛍️ استلام'})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAcceptingOrder(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* Payment Verification Banner for Cashier */}
              {(acceptingOrder.paymentMethod === 'VODAFONE_CASH' || acceptingOrder.paymentMethod === 'INSTAPAY' || acceptingOrder.paymentProofUrl || acceptingOrder.paymentSenderPhone) && (
                !acceptingOrder.paymentProofUrl && !acceptingOrder.paymentSenderPhone ? (
                  <div className="bg-indigo-50/90 border border-indigo-200 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🛵</span>
                      <div>
                        <span className="text-xs font-black text-indigo-950 block">
                          الدفع والتحويل عند الاستلام مع الكابتن
                        </span>
                        <span className="text-[11px] font-bold text-indigo-800">
                          {acceptingOrder.paymentMethod === 'INSTAPAY' ? '⚡ إنستاباي' : '📱 فودافون كاش / محفظة'}
                        </span>
                      </div>
                    </div>
                    <div className="p-2.5 bg-white/90 rounded-xl border border-indigo-200 text-xs text-indigo-900 font-bold leading-relaxed">
                      💡 اختار العميل التحويل المباشر عند وصول كابتن التوصيل. يقوم الكابتن بمحاسبته والتأكد من نجاح التحويل قبل تسليم الوجبة.
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base">⚠️</span>
                        <div>
                          <span className="text-xs font-black text-amber-950 block">
                            تأكيد استلام التحويل الإلكتروني
                          </span>
                          <span className="text-[11px] font-bold text-amber-800">
                            {acceptingOrder.paymentMethod === 'INSTAPAY' ? '⚡ إنستاباي' : '📱 فودافون كاش / محفظة'}
                          </span>
                        </div>
                      </div>
                      {acceptingOrder.paymentProofUrl && (
                        <button
                          type="button"
                          onClick={() => setViewingProofUrl(acceptingOrder.paymentProofUrl)}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs transition-all"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>معاينة الإيصال</span>
                        </button>
                      )}
                    </div>
                    {acceptingOrder.paymentSenderPhone && (
                      <div className="flex items-center justify-between text-xs bg-white/90 px-3 py-2 rounded-xl border border-amber-200">
                        <span className="text-slate-600 font-bold">رقم / حساب المحوّل:</span>
                        <span className="font-mono font-black text-amber-950 text-sm tracking-wider dir-ltr">
                          {acceptingOrder.paymentSenderPhone}
                        </span>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* 1. Prep Time Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>الوقت المتوقع لتجهيز الوجبة:</span>
                  </label>
                  <span className="text-[11px] font-black text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                    {prepMinutes} دقيقة
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[15, 20, 25, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setPrepMinutes(mins)}
                      className={`py-2.5 rounded-xl text-xs font-black transition-all border ${
                        prepMinutes === mins
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/25 ring-2 ring-indigo-200'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/80'
                      }`}
                    >
                      {mins} دقيقة
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">أو حدد يدوياً (دقيقة):</span>
                  <input
                    type="number"
                    min="5"
                    max="120"
                    value={prepMinutes}
                    onChange={e => setPrepMinutes(parseInt(e.target.value) || 15)}
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-black text-slate-800 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              {/* 2. Interactive Driver Cards Selector (Delivery orders only) */}
              {acceptingOrder.orderType === 'DELIVERY' && (
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>إسناد كابتن التوصيل (الطيار):</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-400">
                    اختياري عند القبول
                  </span>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                  {/* Option AUTO: Smart Auto-Dispatch */}
                  {drivers.some((d: any) => d.isActive) && (
                    <button
                      type="button"
                      onClick={() => setAcceptDriverId('AUTO')}
                      className={`w-full text-right p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                        acceptDriverId === 'AUTO'
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-500/20'
                          : 'bg-indigo-50/70 hover:bg-indigo-50 text-indigo-950 border-indigo-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${
                          acceptDriverId === 'AUTO' ? 'bg-white/20 text-white' : 'bg-indigo-600 text-white shadow-xs'
                        }`}>
                          🤖
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-xs block">
                              إسناد تلقائي ذكي لأقرب طيار متفرغ ⚡
                            </span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              acceptDriverId === 'AUTO' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                            }`}>
                              موصى به
                            </span>
                          </div>
                          <span className={`text-[10px] font-medium block mt-0.5 ${
                            acceptDriverId === 'AUTO' ? 'text-indigo-100' : 'text-indigo-700'
                          }`}>
                            يختار تلقائياً الكابتن المتفرغ الأقرب للمطعم عبر الـ GPS
                          </span>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        acceptDriverId === 'AUTO'
                          ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                          : 'border-indigo-300 bg-white'
                      }`}>
                        {acceptDriverId === 'AUTO' && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  )}

                  {/* Option 0: Assign Later */}
                  <button
                    type="button"
                    onClick={() => setAcceptDriverId('')}
                    className={`w-full text-right p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                      acceptDriverId === ''
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                        acceptDriverId === '' ? 'bg-white/15 text-white' : 'bg-white text-slate-500 border border-slate-200'
                      }`}>
                        ⏳
                      </div>
                      <div>
                        <span className="font-black text-xs block">
                          بدون تعيين طيار الآن
                        </span>
                        <span className={`text-[10px] font-medium block ${
                          acceptDriverId === '' ? 'text-slate-300' : 'text-slate-400'
                        }`}>
                          قبول الطلب وبدء التجهيز وتعيين الطيار لاحقاً
                        </span>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                      acceptDriverId === ''
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-300 bg-white'
                    }`}>
                      {acceptDriverId === '' && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </button>

                  {/* Driver Cards */}
                  {drivers.map((d: any) => {
                    const isSelected = acceptDriverId === d.id;
                    const isGeneral = Boolean(d.isGeneralDriver || d.name?.includes('طيار عام'));
                    const driverActiveOrders = orders.filter(
                      (o: any) =>
                        o.driverId === d.id &&
                        (o.status === 'PREPARING' || o.status === 'ACCEPTED' || o.status === 'READY')
                    ).length;

                    return (
                      <button
                        key={d.id}
                        type="button"
                        disabled={!d.isActive}
                        onClick={() => setAcceptDriverId(d.id)}
                        className={`w-full text-right p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                          !d.isActive
                            ? 'bg-slate-100/60 border-slate-200 opacity-50 cursor-not-allowed'
                            : isSelected
                            ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/20 shadow-sm'
                            : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 border transition-colors ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : isGeneral
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {isGeneral ? '🌐' : '🛵'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-black text-xs sm:text-sm text-slate-900 truncate">
                                {cleanDriverName(d.name)}
                              </span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                                isGeneral
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}>
                                {isGeneral ? 'طيار عام' : 'طيار الفرع'}
                              </span>
                              {d.isOnline ? (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                  متصل الآن
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap bg-slate-100 text-slate-500 border border-slate-200 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                  غير متصل
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[11px] font-mono font-bold text-slate-500" dir="ltr">
                                {d.phone}
                              </span>
                              {!d.isActive ? (
                                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                                  غير متاح
                                </span>
                              ) : driverActiveOrders === 0 ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                  متفرغ الآن ✓
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                  معه {driverActiveOrders} طلب
                                </span>
                              )}
                              {d.distanceKm !== null && d.distanceKm !== undefined && (
                                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded font-mono">
                                  📍 {d.distanceKm} كم
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                          isSelected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleConfirmAccept}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {acceptDriverId === 'AUTO'
                    ? `قبول وإسناد ذكي تلقائي (${prepMinutes} د)`
                    : acceptDriverId
                    ? `قبول وإسناد للكابتن (${prepMinutes} د)`
                    : `تأكيد القبول (${prepMinutes} دقيقة)`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAcceptingOrder(null)}
                className="px-4 py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection & Cancellation with Compensation Dialog */}
      {rejectingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0 shadow-2xs">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-black text-slate-900 text-sm">
                      {rejectingOrder.status === 'PENDING' ? 'رفض الطلب' : 'إلغاء الطلب'} #{rejectingOrder.orderNumber}
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      {rejectingOrder.status === 'PENDING' ? 'طلب جديد' : rejectingOrder.status === 'READY' ? 'جاهز للاستلام' : 'قيد التحضير'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    العميل: <strong className="text-slate-700">{rejectingOrder.customerName}</strong> ({rejectingOrder.customerPhone})
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setRejectingOrder(null)} 
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 custom-scrollbar text-right">
              {/* 1. Reason Selection */}
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5">
                  1. سبب الإلغاء / الاعتذار:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {[
                    'نفاد المكونات المطلوبة',
                    'عطل طارئ وضغط شديد في المطبخ',
                    'تأخر غير متوقع في التحضير',
                    'العنوان خارج نطاق التوصيل المتاح',
                    'طلب العميل إلغاء الأوردر',
                    'تعذر التواصل مع العميل لتأكيد الطلب'
                  ].map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setRejectionReason(reason)}
                      className={`text-right p-2 rounded-xl text-xs font-bold transition-all border flex items-center justify-between cursor-pointer ${
                        rejectionReason === reason
                          ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-2xs font-black'
                          : 'bg-slate-50/80 border-slate-200/90 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="truncate min-w-0">{reason}</span>
                      {rejectionReason === reason && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0 mr-1" />}
                    </button>
                  ))}
                </div>

                <div className="mt-2">
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={e => setRejectionReason(e.target.value)}
                    placeholder="اكتب تفاصيل أو سبباً مخصصاً للإلغاء..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                  />
                </div>
              </div>

              {/* 2. Customer Compensation */}
              <div className="p-3.5 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Gift className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block">2. تقديم تعويض للعميل كاعتذار</span>
                      <span className="text-[10px] text-slate-500 block">إرسال كود خصم أو نقاط ولاء للحفاظ على رضا العميل</span>
                    </div>
                  </div>
                </div>

                {/* Compensation Type Selector */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCompensationType('NONE')}
                    className={`py-2 px-2 rounded-xl text-xs font-black transition-all border text-center cursor-pointer ${
                      compensationType === 'NONE'
                        ? 'bg-white border-slate-400 text-slate-800 shadow-xs ring-2 ring-slate-200'
                        : 'bg-white/60 border-slate-200 text-slate-500 hover:bg-white'
                    }`}
                  >
                    بدون تعويض
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompensationType('COUPON')}
                    className={`py-2 px-2 rounded-xl text-xs font-black transition-all border text-center flex items-center justify-center gap-1 cursor-pointer ${
                      compensationType === 'COUPON'
                        ? 'bg-amber-500 border-amber-600 text-white shadow-sm ring-2 ring-amber-300'
                        : 'bg-white/60 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <Percent className="w-3.5 h-3.5" />
                    <span>كوبون خصم</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompensationType('POINTS')}
                    className={`py-2 px-2 rounded-xl text-xs font-black transition-all border text-center flex items-center justify-center gap-1 cursor-pointer ${
                      compensationType === 'POINTS'
                        ? 'bg-indigo-600 border-indigo-700 text-white shadow-sm ring-2 ring-indigo-300'
                        : 'bg-white/60 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>نقاط ولاء</span>
                  </button>
                </div>

                {/* If Coupon chosen */}
                {compensationType === 'COUPON' && (
                  <div className="space-y-2.5 pt-1 bg-white p-3 rounded-xl border border-amber-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700">نوع وقيمة الخصم:</span>
                      <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[10px] font-black">
                        <button
                          type="button"
                          onClick={() => setCompensationDiscountType('PERCENT')}
                          className={`px-2 py-0.5 rounded-md transition-all ${
                            compensationDiscountType === 'PERCENT' ? 'bg-amber-500 text-white' : 'text-slate-600'
                          }`}
                        >
                          نسبة %
                        </button>
                        <button
                          type="button"
                          onClick={() => setCompensationDiscountType('FIXED')}
                          className={`px-2 py-0.5 rounded-md transition-all ${
                            compensationDiscountType === 'FIXED' ? 'bg-amber-500 text-white' : 'text-slate-600'
                          }`}
                        >
                          مبلغ ج.م
                        </button>
                      </div>
                    </div>

                    {/* Quick values chips */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(compensationDiscountType === 'PERCENT' ? ['10', '15', '20', '25', '30'] : ['10', '15', '20', '30', '50']).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setCompensationValue(val)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                            compensationValue === val
                              ? 'bg-amber-500 border-amber-600 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {val}{compensationDiscountType === 'PERCENT' ? '%' : ' ج.م'}
                        </button>
                      ))}
                      <div className="relative w-20">
                        <input
                          type="number"
                          min="1"
                          value={compensationValue}
                          onChange={e => setCompensationValue(e.target.value)}
                          placeholder="مخصص"
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-center"
                        />
                      </div>
                    </div>

                    <p className="text-[10px] text-amber-700 font-bold">
                      💡 سيتم توليد كود خصم خاص (مثل SORRY-XXXX) صالح لمدة 14 يوماً ومربوط بحساب هذا العميل فقط.
                    </p>
                  </div>
                )}

                {/* If Points chosen */}
                {compensationType === 'POINTS' && (
                  <div className="space-y-2.5 pt-1 bg-white p-3 rounded-xl border border-indigo-200">
                    <span className="text-[11px] font-bold text-slate-700 block">عدد نقاط الولاء المهداة للمحفظة:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {['10', '20', '30', '50', '100'].map((pts) => (
                        <button
                          key={pts}
                          type="button"
                          onClick={() => setCompensationValue(pts)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                            compensationValue === pts
                              ? 'bg-indigo-600 border-indigo-700 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {pts} نقطة
                        </button>
                      ))}
                      <div className="relative w-20">
                        <input
                          type="number"
                          min="1"
                          value={compensationValue}
                          onChange={e => setCompensationValue(e.target.value)}
                          placeholder="مخصص"
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-center"
                        />
                      </div>
                    </div>

                    <p className="text-[10px] text-indigo-700 font-bold">
                      💡 تضاف النقاط فوراً لرصيد محفظة العميل ويصله إشعار لحظي بالمكافأة.
                    </p>
                  </div>
                )}

                {/* Optional Note for customer */}
                {compensationType !== 'NONE' && (
                  <div>
                    <input
                      type="text"
                      value={compensationNote}
                      onChange={e => setCompensationNote(e.target.value)}
                      placeholder="رسالة اعتذار مخصصة إضافية للعميل (اختياري)..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400"
                    />
                  </div>
                )}
              </div>

              {/* 3. Live Notification Preview */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <span className="text-[10px] font-black text-slate-500 block">
                  📨 معاينة ما سيصل للعميل في التطبيق والإشعار:
                </span>
                <p className="text-xs text-slate-800 font-bold leading-relaxed">
                  نعتذر منك جداً عن عدم إمكانية تنفيذ الطلب #{rejectingOrder.orderNumber} بسبب "{rejectionReason || 'نفاد المكونات'}".
                  {compensationType === 'COUPON' && (
                    <span className="text-amber-800 font-black block mt-0.5">
                      🎁 وقدمنا لك كود خصم خاص بقيمة {compensationValue}{compensationDiscountType === 'PERCENT' ? '%' : ' ج.م'} لطلبك القادم اعتذاراً منا ❤️
                    </span>
                  )}
                  {compensationType === 'POINTS' && (
                    <span className="text-indigo-800 font-black block mt-0.5">
                      🌟 وأودعنا في محفظتك {compensationValue} نقطة ولاء فورية تعويضاً واعتذاراً منا ❤️
                    </span>
                  )}
                  {compensationNote.trim() && (
                    <span className="text-slate-600 block mt-0.5 font-medium italic">
                      "{compensationNote.trim()}"
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={updatingId === rejectingOrder.id || !rejectionReason.trim()}
                onClick={handleConfirmReject}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-black shadow-md shadow-rose-600/20 transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>
                  {updatingId === rejectingOrder.id
                    ? 'جارٍ إلغاء الطلب...'
                    : compensationType !== 'NONE'
                    ? 'تأكيد الإلغاء وإرسال التعويض للعميل 🎁'
                    : 'تأكيد إلغاء الطلب وإشعار العميل'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRejectingOrder(null)}
                className="px-5 py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Add-on Proposal Modal */}
      {proposingAddonOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-purple-50/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-700 shrink-0 shadow-2xs">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">
                    اقتراح إضافة خاصة للطلب #{proposingAddonOrder.orderNumber}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    إرسال عرض إضافة صنف أو تعديل الفاتورة للعميل فوراً
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setProposingAddonOrder(null)} 
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSendAddonProposal} className="p-4 sm:p-5 space-y-4 text-xs">
              {(proposingAddonOrder.notes || proposingAddonOrder.orderNotes) && (
                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 space-y-1">
                  <span className="font-black text-[11px] text-amber-800">ملاحظة العميل على الطلب:</span>
                  <p className="text-xs font-bold leading-relaxed">
                    "{proposingAddonOrder.notes || proposingAddonOrder.orderNotes}"
                  </p>
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">اسم الإضافة / الصنف المطلوب *</label>
                <input
                  type="text"
                  required
                  placeholder="مثلاً: صوص شيدر إضافي أو كانز بيبسي مثلج"
                  value={addonName}
                  onChange={e => setAddonName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">السعر الإضافي بالجنيه (ج.م) *</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    placeholder="مثلاً: 20"
                    value={addonPrice}
                    onChange={e => setAddonPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 pl-12 text-slate-900 font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                  />
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-xs">ج.م</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">ملاحظة توضيحية للعميل (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثلاً: بناءً على طلبكم في الملاحظات، وفرنا الإضافة المطلوبة"
                  value={addonNote}
                  onChange={e => setAddonNote(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                />
              </div>

              {/* Price Calculation Box */}
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-purple-950 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span>إجمالي الطلب الحالي:</span>
                  <span className="font-mono font-bold">{proposingAddonOrder.total} ج.م</span>
                </div>
                <div className="flex items-center justify-between font-black text-purple-700 text-xs">
                  <span>الإجمالي الجديد في حال موافقة العميل:</span>
                  <span className="font-mono text-sm">{((proposingAddonOrder.total || 0) + (Number(addonPrice) || 0)).toFixed(0)} ج.م</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={submittingAddon || !addonName.trim() || !addonPrice}
                  className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl font-black shadow-md shadow-purple-600/20 transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer text-xs sm:text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{submittingAddon ? 'جاري الإرسال...' : 'إرسال الاقتراح للعميل'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProposingAddonOrder(null)}
                  className="px-5 py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Proof Preview Modal */}
      {viewingProofUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-rose-600" />
                <h4 className="font-black text-slate-800 text-sm">إيصال تحويل العميل</h4>
              </div>
              <button onClick={() => setViewingProofUrl(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center p-2">
              <img
                src={getFullImageUrl(viewingProofUrl)}
                alt="إيصال التحويل"
                className="max-h-[65vh] w-auto object-contain rounded-xl shadow"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewingProofUrl(null)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer CRM Modal (Notes & Block Account) */}
      {editingCustomerCRM && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-600" />
                <div>
                  <h4 className="font-black text-slate-800 text-sm">سجل وملاحظات العميل: {editingCustomerCRM.customerName}</h4>
                  <span className="text-xs font-mono text-slate-500">{editingCustomerCRM.customerPhone}</span>
                </div>
              </div>
              <button onClick={() => setEditingCustomerCRM(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">عدد مرات الطلب من الحساب:</span>
              <span className="font-black text-indigo-700 bg-white px-3 py-1 rounded-xl border border-indigo-200">
                {editingCustomerCRM.orderCount <= 1
                  ? '🌟 أول مرة يطلب (طلب واحد)'
                  : `🔄 طلب ${editingCustomerCRM.orderCount} مرات`}
              </span>
            </div>

            <form onSubmit={handleSaveCustomerCRM} className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1.5">
                  ملاحظات المطعم على هذا الرقم (تظهر لك تلقائياً في أي طلب قادم منه):
                </label>
                <textarea
                  rows={3}
                  placeholder="مثال: عميل ممتاز / يفضل الاتصال قبل الوصول بـ 5 دقائق / تأخر في استلام الطلب السابق..."
                  value={crmNotesInput}
                  onChange={e => setCrmNotesInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <label className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                crmBlockedInput
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/70'
              }`}>
                <input
                  type="checkbox"
                  checked={crmBlockedInput}
                  onChange={e => setCrmBlockedInput(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
                />
                <div className="text-xs">
                  <span className="font-black block text-rose-700">🚫 إيقاف وحظر هذا الحساب من الطلب مستقبلاً</span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    عند التفعيل، لن يتمكن صاحب هذا الرقم من إرسال أي طلبات جديدة أو تسجيل الدخول.
                  </span>
                </div>
              </label>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={savingCRM}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md transition-all active:scale-95 disabled:opacity-50"
                >
                  {savingCRM ? 'جاري الحفظ...' : 'حفظ الملاحظة وحالة الحساب'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCustomerCRM(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return from Driver Modal */}
      {returnModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 text-center animate-scaleIn">
            <div className="w-12 h-12 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-black text-base text-slate-800">
                استلام الطلب #{returnModalOrder.orderNumber} من الطيار
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                أعطِ هذا الرمز للطيار ليكتبه في تطبيقه لتأكيد استلامك للوجبة وإلغاء مسؤوليته عنها:
              </p>
            </div>

            {/* 4-Digit PIN Display */}
            <div className="py-2">
              {returnPinLoading ? (
                <div className="py-4 flex justify-center">
                  <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl py-3 px-6 inline-block tracking-widest text-3xl font-mono font-black text-amber-900 shadow-inner">
                  {returnPin || '••••'}
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 leading-normal">
              أو يمكنك الضغط أدناه لتأكيد الاستلام مباشرة إذا استلمت الوجبة بالفعل من الكابتن:
            </p>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={confirmingDirectReturn || returnPinLoading}
                onClick={handleConfirmDirectReturn}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{confirmingDirectReturn ? 'جاري التأكيد...' : 'تأكيد استلام الوجبة من الطيار مباشرة'}</span>
              </button>

              <button
                type="button"
                onClick={() => setReturnModalOrder(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
              >
                إغلاق النافذة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Thermal Receipt Print Modal */}
      {printingOrder && (
        <ReceiptModal
          order={printingOrder}
          branchName={branchName}
          onClose={() => setPrintingOrder(null)}
        />
      )}

      {/* نافذة خريطة تتبع الطيار المباشرة (Live GPS Tracking Modal) */}
      {trackingOrderMap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6 animate-fadeIn">
          <div className="w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl animate-scaleIn">
            <OrderDriverLiveMap
              order={trackingOrderMap}
              branch={branch || { name: branchName }}
              liveDriverCoords={liveDriverLocations?.[trackingOrderMap.driver?.id || trackingOrderMap.driverId] || null}
              onRefreshLocation={() => {
                const drvId = trackingOrderMap.driver?.id || trackingOrderMap.driverId;
                if (socket && drvId) {
                  socket.emit('get_driver_location', drvId);
                }
              }}
              onClose={() => setTrackingOrderMap(null)}
              isModal={true}
            />
          </div>
        </div>
      )}

      {/* نافذة تحديد منطقة التوصيل ورسوم التوصيل للطلب */}
      {editingZoneOrder && (() => {
        const cleanZoneLabel = (raw?: string | null) =>
          String(raw || '').replace(/^\s*\[منطقة مخصصة\]\s*/g, '').replace(/\s*\[GEO:[^\]]*\]/gi, '').trim();
        const selectedZoneObj = (branchDeliveryZones || []).find((z: any) => z.id === selectedExistingZoneId);
        const previewFee =
          zoneAssignMode === 'EXISTING'
            ? Number(selectedZoneObj?.fee) || 0
            : Math.max(0, Number(manualDeliveryFee) || 0);
        const previewTotal = Math.max(
          0,
          (Number(editingZoneOrder.subtotal) || 0) +
            previewFee -
            (Number(editingZoneOrder.discount) || 0) -
            (Number(editingZoneOrder.walletDiscount) || 0)
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn" dir="rtl">
            <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 animate-scaleIn">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/80 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-sm">
                      تحديد منطقة ورسوم التوصيل (#{editingZoneOrder.orderNumber})
                    </h4>
                    <span className="text-[11px] text-slate-500 font-bold">
                      اختيار منطقة قائمة أو كتابة منطقة + خدمة التوصيل يدوياً
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingZoneOrder(null)}
                  className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveOrderDeliveryZone} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="text-[11px] font-bold text-amber-800">المنطقة والعنوان المسجل من العميل:</div>
                  <div className="font-black text-slate-900 text-sm">
                    {cleanZoneLabel(editingZoneOrder.deliveryZoneName) || 'غير محددة'}
                  </div>
                  {editingZoneOrder.addressText && (
                    <div className="text-[11px] text-slate-600 font-bold">
                      {getDisplayAddress(editingZoneOrder.addressText, 'عنوان التوصيل')}
                    </div>
                  )}
                </div>

                {/* تبديل الوضع */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!branchDeliveryZones || branchDeliveryZones.length === 0}
                    onClick={() => setZoneAssignMode('EXISTING')}
                    className={`py-2.5 px-3 rounded-xl font-black border transition-all cursor-pointer disabled:opacity-40 ${
                      zoneAssignMode === 'EXISTING'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    اختيار من مناطق الفرع
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoneAssignMode('MANUAL')}
                    className={`py-2.5 px-3 rounded-xl font-black border transition-all cursor-pointer ${
                      zoneAssignMode === 'MANUAL'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    كتابة منطقة ورسوم يدوياً
                  </button>
                </div>

                {zoneAssignMode === 'EXISTING' ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                    {(branchDeliveryZones || []).map((z: any) => {
                      const active = selectedExistingZoneId === z.id;
                      return (
                        <label
                          key={z.id}
                          onClick={() => setSelectedExistingZoneId(z.id)}
                          className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                            active
                              ? 'border-indigo-600 bg-indigo-50/70 font-black text-indigo-950'
                              : 'border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              checked={active}
                              onChange={() => setSelectedExistingZoneId(z.id)}
                              className="text-indigo-600"
                            />
                            <span>{cleanZoneLabel(z.name)}</span>
                          </div>
                          <span className="font-mono font-black text-indigo-700">
                            {Number(z.fee) || 0} ج.م
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-black text-slate-800 mb-1">اسم المنطقة *</label>
                      <input
                        type="text"
                        required
                        value={manualZoneName}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setManualZoneName(e.target.value)}
                        placeholder="اكتب اسم المنطقة المعتمدة"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block font-black text-slate-800 mb-1">رسوم خدمة التوصيل (ج.م) *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        required
                        value={manualDeliveryFee}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setManualDeliveryFee(e.target.value)}
                        placeholder="مثال: 20"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer select-none pt-1">
                      <input
                        type="checkbox"
                        checked={saveManualZoneToBranch}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSaveManualZoneToBranch(e.target.checked)}
                        className="rounded text-indigo-600 w-4 h-4"
                      />
                      <span>حفظ هذه المنطقة ضمن مناطق الفرع للمستقبل</span>
                    </label>
                  </div>
                )}

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-600">الإجمالي الجديد بعد التحديث:</span>
                  <span className="font-mono font-black text-base text-indigo-700">{previewTotal} ج.م</span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={savingOrderZone}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black transition-all cursor-pointer disabled:opacity-50"
                  >
                    {savingOrderZone ? 'جاري الحفظ...' : 'حفظ وتحديث الفاتورة ✅'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingZoneOrder(null)}
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </>
  );
};
