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


export const OrderDetailedTicketView: React.FC<any> = ({
  orders,
  onClearDetailedOrder,
  onDetailedOrderOpenChange,
  setSelectedTab,
  currentTime,
  detailedOrder,
  setDetailedOrder,
  showDriverPicker,
  setShowDriverPicker,
  setTrackingOrderMap,
  setPrintingOrder,
  branchName,
  updatingId,
  setAcceptingOrder,
  setPrepMinutes,
  setRejectingOrder,
  rejectionReason,
  setRejectionReason,
  setCompensationType,
  setCompensationValue,
  setCompensationDiscountType,
  setCompensationNote,
  setProposingAddonOrder,
  setAddonName,
  setAddonPrice,
  setAddonNote,
  setViewingProofUrl,
  drivers,
  selectedDriverMap,
  setSelectedDriverMap,
  assigningDriverOrderId,
  handleOpenCustomerCRM,
  setAcceptDriverId,
  handleAssignDriver,
  handleOpenReturnModal,
  handleUpdateStatus,
  handleOpenEditZoneModal,
  setModifyingItemsOrder,
}) => {
        const dOrder = detailedOrder;
        const isPending = dOrder.status === 'PENDING';
        const isPreparing = dOrder.status === 'PREPARING' || dOrder.status === 'ACCEPTED';
        const isReady = dOrder.status === 'READY';
        const isCompleted = dOrder.status === 'COMPLETED';
        const isRejected = dOrder.status === 'REJECTED' || dOrder.status === 'CANCELLED';

        const customerPhone = dOrder.customerPhone || dOrder.user?.phone || '';
        const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
        const whatsappNumber = cleanPhone.startsWith('0') ? `20${cleanPhone.slice(1)}` : cleanPhone;

        const customerOrderCount = orders.filter(
          (o: any) =>
            (dOrder.userId && o.userId === dOrder.userId) ||
            (customerPhone && (o.customerPhone === customerPhone || o.user?.phone === customerPhone))
        ).length;

        const createdAt = dOrder.createdAt;
        const acceptedAt = dOrder.acceptedAt;
        const preparingAt = dOrder.preparingAt || (dOrder.status !== 'PENDING' ? dOrder.acceptedAt : null);
        const readyAt = dOrder.readyAt;
        const completedAt = dOrder.completedAt;

        const waitMins = getDiffMins(createdAt, acceptedAt || (isPending ? new Date(currentTime).toISOString() : null));
        const prepMins = getDiffMins(preparingAt, readyAt || (isPreparing ? new Date(currentTime).toISOString() : null));
        const isOverdue = isPreparing && Boolean(dOrder.estimatedMinutes) && prepMins !== null && prepMins > (dOrder.estimatedMinutes || 15);
        const overdueMins = isOverdue ? Math.round(prepMins - dOrder.estimatedMinutes) : 0;
        const deliveryMins = getDiffMins(readyAt, completedAt || (isReady ? new Date(currentTime).toISOString() : null));
        const totalMins = isCompleted ? getDiffMins(createdAt, completedAt) : getDiffMins(createdAt, new Date(currentTime).toISOString());

        const assignedDriver = dOrder.driver || drivers.find((d: any) => d.id === dOrder.driverId);
        const isPickedUpByDriver = Boolean(dOrder.driverPickedUpAt);

        return (
          <div className="max-w-3xl mx-auto animate-fadeIn pb-3">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/5">
              {/* 1. Unified Receipt Ticket Header */}
              <div className="bg-slate-900 text-white rounded-t-3xl px-4 sm:px-5 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailedOrder(null);
                      onClearDetailedOrder?.();
                      onDetailedOrderOpenChange?.(false);
                      if (isPending) setSelectedTab('PENDING');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                    title="رجوع لقائمة الأوردرات"
                  >
                    <ArrowRight className="w-4 h-4 shrink-0 text-slate-300" />
                    <span>رجوع</span>
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-base sm:text-lg text-white">
                        طلب رقم #{dOrder.orderNumber}
                      </span>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0 flex items-center gap-1 ${
                        dOrder.orderType === 'DELIVERY'
                          ? 'bg-indigo-500/25 text-indigo-300 border border-indigo-400/30'
                          : 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'
                      }`}>
                        {dOrder.orderType === 'DELIVERY' ? '🛵 توصيل' : '🛍️ استلام'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                      {isPending && <span>منذ {formatDuration(waitMins)}</span>}
                      {isPreparing && <span>المحدد: {dOrder.estimatedMinutes || 15} د • مضى {formatDuration(prepMins)}</span>}
                      {isReady && <span>في انتظار الاستلام منذ {formatDuration(deliveryMins)}</span>}
                      {isCompleted && <span>استغرق إجمالاً {formatDuration(totalMins)}</span>}
                      {isRejected && <span>السبب: {dOrder.rejectionReason || 'بدون سبب'}</span>}
                      <span className="text-slate-600">•</span>
                      <span>مطلوب تحصيل <strong className="font-mono text-white font-black">{dOrder.total} ج.م</strong></span>
                    </div>
                  </div>
                </div>

                {/* Status Badge Only (Action buttons are exclusively in the sticky bottom bar) */}
                <div className="flex items-center shrink-0">
                  <span className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap ${
                    isPending
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : isPreparing
                      ? isOverdue
                        ? 'bg-rose-500/25 text-rose-300 border border-rose-400/40'
                        : 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30'
                      : isReady
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-400/30'
                      : isCompleted
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                  }`}>
                    {isPending && <Clock className="w-3.5 h-3.5 animate-spin" />}
                    {isPreparing && <ChefHat className="w-3.5 h-3.5" />}
                    {isReady && <Truck className="w-3.5 h-3.5" />}
                    {isCompleted && <CheckCircle className="w-3.5 h-3.5" />}
                    {isRejected && <XCircle className="w-3.5 h-3.5" />}
                    <span>
                      {isPending && 'بانتظار الموافقة'}
                      {isPreparing && (isOverdue ? `متأخر بـ ${overdueMins} د` : 'قيد التحضير')}
                      {isReady && 'جاهز للتسليم'}
                      {isCompleted && 'مكتمل'}
                      {isRejected && 'ملغي / مرفوض'}
                    </span>
                  </span>
                </div>
              </div>

              {/* 1.1 Prominent Scheduled Order Alert Banner */}
              {dOrder.isScheduled && dOrder.scheduledFor && (
                <div className="mx-4 sm:mx-5 mt-4 p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-amber-500/20 border-2 border-amber-400 text-amber-950 flex items-center justify-between shadow-xs animate-fadeIn">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl animate-bounce">⏰</span>
                    <div>
                      <div className="font-black text-sm text-amber-900">طلب مجدول ومطلوب تجهيزه وتسليمه في موعد لاحق!</div>
                      <div className="text-xs font-bold text-amber-800 mt-0.5">
                        موعد التسليم المحدد: {new Date(dOrder.scheduledFor).toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} الساعة {new Date(dOrder.scheduledFor).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-amber-500 text-white text-xs font-black rounded-xl shadow-xs shrink-0">
                    طلب مجدول 🕒
                  </span>
                </div>
              )}

              {/* Flush Alert Strip under Header (only when Overdue or Rejected) */}
              {isPreparing && isOverdue && (
                <div className="px-4 sm:px-5 py-2 bg-rose-50 border-b border-rose-200 text-rose-800 flex items-center gap-2 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>تنبيه: هذا الطلب متأخر عن وقت التجهيز المحدد بـ {overdueMins} دقيقة — يرجى سرعة إنهائه.</span>
                </div>
              )}
              {isRejected && (
                <div className="px-4 sm:px-5 py-2 bg-rose-50/70 border-b border-rose-200 text-rose-800 flex items-center gap-2 text-xs font-bold">
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>تم رفض / إلغاء هذا الطلب ({dOrder.rejectionReason || 'بدون سبب'})</span>
                </div>
              )}

              {/* 2. Unified Receipt Ticket Body */}
              <div className="p-3.5 sm:p-4 space-y-3.5">
                {/* A. Items Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-black text-slate-500 flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                      <span>الأصناف المطلوبة ({dOrder.items?.length || 0}):</span>
                    </h4>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {formatTimeOnly(dOrder.createdAt)}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                    {dOrder.items?.map((item: any, idx: number) => {
                      const itemTitle = item.item?.name || item.itemName || 'صنف';
                      return (
                        <div key={idx} className="p-2.5 sm:p-3 hover:bg-slate-50/60 transition-colors space-y-1.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-mono font-black text-xs flex items-center justify-center shrink-0">
                                {item.quantity}×
                              </span>
                              <div className="min-w-0">
                                <div className="font-black text-slate-900 text-xs sm:text-sm leading-snug flex items-center gap-1.5 flex-wrap">
                                  <span>{itemTitle}</span>
                                  {item.sizeName && (
                                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                                      {item.sizeName}
                                    </span>
                                  )}
                                </div>
                                {item.itemPrice && Number(item.quantity) > 1 && (
                                  <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">
                                    سعر الواحدة: {item.itemPrice} ج.م
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className="font-mono font-black text-slate-900 text-xs sm:text-sm shrink-0">
                              {item.totalPrice} ج.م
                            </span>
                          </div>

                          {item.modifiers && item.modifiers.length > 0 && (
                            <div className="mr-8 flex flex-wrap gap-1 pt-0.5">
                              {item.modifiers.map((mod: any, mIdx: number) => (
                                <span key={mIdx} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 font-medium">
                                  + {mod.optionName} {mod.price > 0 && `(${mod.price} ج.م)`}
                                </span>
                              ))}
                            </div>
                          )}

                          {item.notes && (
                            <div className="mr-8 text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1.5 rounded-lg font-bold">
                              <span>ملاحظة: </span>
                              <span>{item.notes}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* General Customer Note on Order */}
                  {(dOrder.notes || dOrder.orderNotes) && (
                    <div className="mt-3 p-3.5 bg-amber-50 border border-amber-300 rounded-2xl text-xs space-y-1">
                      <span className="font-black text-amber-900 flex items-center gap-1.5">
                        <span>📝</span>
                        <span>ملاحظة العميل مع الطلب:</span>
                      </span>
                      <p className="font-bold text-amber-950 leading-relaxed whitespace-pre-wrap select-text">
                        {dOrder.notes || dOrder.orderNotes}
                      </p>
                    </div>
                  )}

                  {/* Custom Add-on Proposal Section */}
                  {(() => {
                    let proposal: any = null;
                    if (dOrder.customAddonProposal) {
                      try { proposal = JSON.parse(dOrder.customAddonProposal); } catch {}
                    }
                    const isPropPending = proposal?.status === 'PENDING';
                    const isPropAccepted = proposal?.status === 'ACCEPTED';
                    const isPropRejected = proposal?.status === 'REJECTED';

                    return (
                      <div className="mt-3 space-y-2">
                        {proposal && (
                          <div className={`p-3.5 rounded-2xl text-xs border space-y-1.5 ${
                            isPropPending ? 'bg-indigo-50 border-indigo-300 text-indigo-950 animate-pulse' :
                            isPropAccepted ? 'bg-emerald-50 border-emerald-300 text-emerald-950' :
                            'bg-slate-100 border-slate-300 text-slate-700'
                          }`}>
                            <div className="flex items-center justify-between font-black">
                              <span className="flex items-center gap-1.5 text-xs">
                                {isPropPending && '⏳ اقتراح إضافة معلق في انتظار رد العميل:'}
                                {isPropAccepted && '✅ وافق العميل وتمت إضافة الصنف للفاتورة:'}
                                {isPropRejected && '❌ رفض العميل اقتراح الإضافة:'}
                              </span>
                              <span className="font-mono text-purple-700 bg-white px-2.5 py-0.5 rounded-lg border border-purple-200 font-black text-xs">
                                +{proposal.price} ج.م
                              </span>
                            </div>
                            <div className="font-black text-sm text-slate-900">{proposal.name}</div>
                            {proposal.note && <div className="text-xs text-slate-600 font-medium">ملاحظة للعميل: "{proposal.note}"</div>}
                            <div className="text-[11px] text-slate-500">
                              {isPropPending && 'العميل يرى إشعاراً فورياً في شاشة التتبع بخياري (قبول أو رفض)...'}
                              {isPropAccepted && 'تم تحديث الإجمالي وإدراج الصنف في الفاتورة بنجاح'}
                              {isPropRejected && 'تم الرفض، ويتم تحضير الطلب الأصلي كما هو دون زيادة'}
                            </div>
                          </div>
                        )}

                        {(isPending || isPreparing || isReady) && (
                          <button
                            type="button"
                            onClick={() => {
                              setProposingAddonOrder(dOrder);
                              setAddonName(dOrder.notes ? dOrder.notes.slice(0, 45) : '');
                              setAddonPrice('');
                              setAddonNote('');
                            }}
                            className="w-full py-3 px-4 bg-gradient-to-r from-purple-50 via-indigo-50 to-pink-50 hover:from-purple-100 hover:to-indigo-100 text-purple-900 border-2 border-dashed border-purple-300 hover:border-purple-400 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98"
                          >
                            <Sparkles className="w-4 h-4 text-purple-600" />
                            <span>➕ اقتراح إضافة خاصة / تعديل الفاتورة للعميل</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* Group Cart Bags Breakdown */}
                  {dOrder.groupCartDetails && (() => {
                    try {
                      const details = typeof dOrder.groupCartDetails === 'string' ? JSON.parse(dOrder.groupCartDetails) : dOrder.groupCartDetails;
                      if (Array.isArray(details) && details.length > 0) {
                        return (
                          <div className="mt-3 p-3.5 rounded-2xl bg-purple-50/80 border border-purple-200 space-y-2.5 text-xs">
                            <div className="flex items-center gap-2 font-black text-purple-900">
                              <Users className="w-4 h-4 text-purple-700" />
                              <span>تقسيم أكياس الطلب الجماعي ({details.length} أفراد):</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {details.map((group: any, gIdx: number) => (
                                <div key={gIdx} className="bg-white p-2.5 rounded-xl border border-purple-100">
                                  <div className="flex items-center justify-between font-black text-purple-800 border-b border-purple-50 pb-1 mb-1">
                                    <span>🛍️ كيس: {group.studentName}</span>
                                    {group.subtotal !== undefined && <span className="font-mono">{group.subtotal} ج.م</span>}
                                  </div>
                                  <div className="space-y-0.5 text-slate-600">
                                    {(group.items || []).map((gi: any, giIdx: number) => (
                                      <div key={giIdx} className="flex justify-between">
                                        <span>{gi.quantity}× {gi.itemName} {gi.sizeName ? `(${gi.sizeName})` : ''}</span>
                                        <span className="font-mono">{gi.totalPrice} ج.م</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                    } catch (e) {
                      return null;
                    }
                    return null;
                  })()}
                </div>

                {/* B. Customer & Delivery Logistics (Equal 2-Column Row) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                  {/* Card 1: Customer Information */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs flex flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-400 text-[11px]">بيانات العميل:</span>
                        <button
                          type="button"
                          onClick={() => handleOpenCustomerCRM(dOrder, customerOrderCount)}
                          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 cursor-pointer"
                          title="سجل وملاحظات العميل"
                        >
                          <History className="w-3 h-3" />
                          <span>السجل ({customerOrderCount})</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-black text-slate-900 text-sm block truncate">
                            {dOrder.customerName || 'عميل'}
                          </span>
                          <span className="font-mono font-bold text-slate-500 text-xs mt-0.5 block" dir="ltr">
                            {customerPhone || 'بدون رقم هاتف'}
                          </span>
                        </div>

                        {customerPhone && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={`tel:${customerPhone}`}
                              className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 rounded-xl border border-slate-200 hover:border-emerald-200 transition-colors flex items-center gap-1 font-bold"
                              title="اتصال بالعميل"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>اتصال</span>
                            </a>
                            <a
                              href={`https://wa.me/${whatsappNumber}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors flex items-center gap-1 font-bold"
                              title="مراسلة واتساب"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>واتساب</span>
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 space-y-2">
                      <div className="flex items-start gap-1.5 text-slate-700 font-bold">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          {dOrder.orderType === 'PICKUP'
                            ? 'استلام شخصي من الفرع'
                            : `${dOrder.deliveryZoneName ? `${String(dOrder.deliveryZoneName).replace(/^\s*\[منطقة مخصصة\]\s*/, '')} • ` : ''}${getDisplayAddress(dOrder.deliveryLocation || dOrder.addressText, 'موقع العميل')}`}
                        </span>
                      </div>

                      {dOrder.orderType === 'DELIVERY' && !isCompleted && !isRejected && handleOpenEditZoneModal && (
                        String(dOrder.deliveryZoneName || '').startsWith('[منطقة مخصصة]') ? (
                          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 space-y-1.5">
                            <div className="text-[11px] font-black text-amber-900">
                              ⚠️ منطقة غير مدرجة: {String(dOrder.deliveryZoneName).replace(/^\s*\[منطقة مخصصة\]\s*/, '')}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenEditZoneModal(dOrder)}
                              className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-black transition-colors cursor-pointer"
                            >
                              تحديد المنطقة ورسوم التوصيل 📍
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenEditZoneModal(dOrder)}
                            className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            تعديل المنطقة / الرسوم ({Number(dOrder.deliveryFee) || 0} ج.م)
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Card 2: Delivery & Driver Assignment */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs flex flex-col justify-between gap-2.5">
                    {dOrder.orderType !== 'DELIVERY' ? (
                      <>
                        <div className="space-y-1">
                          <span className="font-bold text-slate-400 text-[11px] block">طريقة الاستلام:</span>
                          <span className="font-black text-slate-900 text-sm block">🛍️ استلام شخصي من المطعم</span>
                          <span className="text-slate-500 block leading-snug">
                            يحضر العميل لاستلام الطلب مباشرة من الفرع.
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-200/80 text-emerald-700 font-bold flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>بدون رسوم توصيل</span>
                        </div>
                      </>
                    ) : assignedDriver && !showDriverPicker ? (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-400 text-[11px]">كابتن التوصيل المعين:</span>
                            <div className="flex items-center gap-2">
                              {!isCompleted && !isRejected && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setShowDriverPicker(true)}
                                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
                                  >
                                    تغيير
                                  </button>
                                  <span className="text-slate-300">|</span>
                                  <button
                                    type="button"
                                    onClick={() => handleAssignDriver(dOrder.id, null)}
                                    className="text-[11px] font-bold text-rose-600 hover:text-rose-800"
                                  >
                                    إلغاء
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-black text-slate-900 text-sm truncate">
                                  🛵 {cleanDriverName(assignedDriver.name)}
                                </span>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                  assignedDriver.isGeneralDriver || assignedDriver.name?.includes('طيار عام')
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-indigo-100 text-indigo-800'
                                }`}>
                                  {assignedDriver.isGeneralDriver || assignedDriver.name?.includes('طيار عام') ? 'عام' : 'الفرع'}
                                </span>
                              </div>
                              <span className="font-mono font-bold text-slate-500 text-xs mt-0.5 block" dir="ltr">
                                {assignedDriver.phone}
                              </span>
                            </div>

                            {assignedDriver.phone && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={`tel:${assignedDriver.phone}`}
                                  className="p-1.5 bg-white hover:bg-emerald-50 text-emerald-700 rounded-xl border border-slate-200 hover:border-emerald-200 transition-colors"
                                  title="اتصال بالطيار"
                                >
                                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                </a>
                                <a
                                  href={`https://wa.me/${assignedDriver.phone.replace(/[^0-9]/g, '').startsWith('0') ? `20${assignedDriver.phone.replace(/[^0-9]/g, '').slice(1)}` : assignedDriver.phone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors"
                                  title="واتساب الطيار"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/80 space-y-2">
                          {isPickedUpByDriver ? (
                            <div className="flex items-center justify-between gap-2 text-emerald-800 font-bold">
                              <span className="flex items-center gap-1.5 min-w-0 truncate">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate">استلم الوجبة ({formatTimeOnly(dOrder.driverPickedUpAt)})</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenReturnModal(dOrder)}
                                className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[11px] font-black shrink-0 flex items-center gap-1"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>رمز PIN</span>
                              </button>
                            </div>
                          ) : dOrder.isDriverAccepted ? (
                            <div className="text-indigo-800 font-bold flex items-center gap-1.5">
                              <CheckCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>قبل الطلب وفي طريقه للفرع</span>
                            </div>
                          ) : (
                            <div className="text-amber-800 font-bold flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 animate-pulse" />
                              <span>مسند للطيار • بانتظار استلام الوجبة</span>
                            </div>
                          )}

                          {!isCompleted && !isRejected && (
                            <button
                              type="button"
                              onClick={() => setTrackingOrderMap(dOrder)}
                              className="w-full py-1.5 px-3 bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl font-bold transition-colors flex items-center justify-center gap-1.5"
                            >
                              <Navigation className="w-3.5 h-3.5 text-indigo-600" />
                              <span>تتبع موقع الطيار مباشرة على الخريطة</span>
                            </button>
                          )}
                        </div>
                      </>
                    ) : isPending ? (
                      <>
                        <div className="space-y-1">
                          <span className="font-bold text-slate-400 text-[11px] block">كابتن التوصيل:</span>
                          <span className="font-black text-slate-900 text-sm block">⏳ يُعين عند قبول الطلب</span>
                          <span className="text-slate-500 block leading-snug text-[11px]">
                            تحديد وقت التحضير وإسناد الطيار فور قبول الطلب.
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-slate-700 font-bold">
                          <span>{dOrder.deliveryZoneName || 'توصيل دليفري'}</span>
                          <span className="font-mono text-indigo-700">
                            {dOrder.deliveryFee ? `${dOrder.deliveryFee} ج.م توصيل` : 'توصيل مجاني'}
                          </span>
                        </div>
                      </>
                    ) : isCompleted || isRejected ? (
                      <>
                        <div className="space-y-1">
                          <span className="font-bold text-slate-400 text-[11px] block">كابتن التوصيل:</span>
                          <span className="font-black text-slate-900 text-sm block">
                            {isCompleted ? '✓ تم التسليم المباشر عبر الفرع' : '✕ لم يتم تعيين طيار'}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-200/80 text-slate-500 font-bold">
                          {isCompleted ? 'أُكمل الطلب بنجاح' : 'الطلب ملغي / مرفوض'}
                        </div>
                      </>
                    ) : (
                      /* Compact Inline Driver Picker (when accepted order has no driver or user clicked "تغيير") */
                      (() => {
                        const currentSelectedDriverId = selectedDriverMap[dOrder.id] !== undefined
                          ? selectedDriverMap[dOrder.id]
                          : (dOrder.driverId || '');
                        const activeDriversCount = drivers.filter((d: any) => d.isActive).length;

                        return (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-500 text-[11px]">
                                {assignedDriver ? 'اختر طياراً بديلاً:' : `اختر كابتن التوصيل (${activeDriversCount} متاح):`}
                              </span>
                              {activeDriversCount > 0 && (
                                <button
                                  type="button"
                                  disabled={assigningDriverOrderId === dOrder.id}
                                  onClick={async () => {
                                    await handleAssignDriver(dOrder.id, 'AUTO');
                                    setShowDriverPicker(false);
                                  }}
                                  className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-black transition-all active:scale-95"
                                >
                                  ⚡ إسناد ذكي تلقائي
                                </button>
                              )}
                            </div>

                            {drivers.length === 0 ? (
                              <div className="p-3 bg-white border border-slate-200 rounded-xl text-center text-slate-500 font-bold">
                                لا يوجد طيارون مسجلون حالياً في الفرع.
                              </div>
                            ) : (
                              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                                {drivers.map((d: any) => {
                                  const isSelected = currentSelectedDriverId === d.id;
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
                                      onClick={() => setSelectedDriverMap({ ...selectedDriverMap, [dOrder.id]: d.id })}
                                      className={`w-full text-right px-2.5 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                                        !d.isActive
                                          ? 'bg-slate-100 opacity-50 cursor-not-allowed border-slate-200'
                                          : isSelected
                                          ? 'bg-indigo-50 border-indigo-600'
                                          : 'bg-white hover:border-indigo-300 border-slate-200'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${d.isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                        <span className="font-black text-slate-900 truncate">
                                          {cleanDriverName(d.name)}
                                        </span>
                                        {isGeneral && (
                                          <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded">
                                            عام
                                          </span>
                                        )}
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                          !d.isActive
                                            ? 'bg-rose-50 text-rose-600'
                                            : driverActiveOrders === 0
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-amber-50 text-amber-700'
                                        }`}>
                                          {!d.isActive ? 'غير متاح' : driverActiveOrders === 0 ? 'متفرغ' : `معه ${driverActiveOrders}`}
                                        </span>
                                        {d.distanceKm !== null && d.distanceKm !== undefined && (
                                          <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0">
                                            {d.distanceKm} كم
                                          </span>
                                        )}
                                      </div>

                                      <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                                        isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                                      }`}>
                                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center justify-end gap-1.5 pt-1">
                              {showDriverPicker && (
                                <button
                                  type="button"
                                  onClick={() => setShowDriverPicker(false)}
                                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition-colors"
                                >
                                  إلغاء
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={assigningDriverOrderId === dOrder.id || !currentSelectedDriverId}
                                onClick={async () => {
                                  await handleAssignDriver(dOrder.id, currentSelectedDriverId);
                                  setShowDriverPicker(false);
                                }}
                                className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-black transition-all active:scale-95 flex items-center justify-center gap-1.5"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>
                                  {assigningDriverOrderId === dOrder.id
                                    ? 'جاري الحفظ...'
                                    : assignedDriver
                                    ? 'تأكيد التغيير'
                                    : 'إسناد الكابتن المختار'}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </div>
                </div>

                {/* C. Financial Breakdown & Total Due Strip */}
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-indigo-100 overflow-hidden">
                    {Boolean(
                      (dOrder.deliveryFee && Number(dOrder.deliveryFee) > 0) ||
                      (dOrder.discount && Number(dOrder.discount) > 0) ||
                      (dOrder.walletDiscount && Number(dOrder.walletDiscount) > 0)
                    ) && (
                      <div className="bg-slate-50/70 px-3.5 py-2 space-y-1 border-b border-indigo-100 text-xs">
                        {dOrder.subtotal !== undefined && (
                          <div className="flex justify-between text-slate-600">
                            <span>المجموع الفرعي للأصناف:</span>
                            <span className="font-mono font-bold text-slate-800">{dOrder.subtotal} ج.م</span>
                          </div>
                        )}
                        {Boolean(dOrder.deliveryFee && Number(dOrder.deliveryFee) > 0) && (
                          <div className="flex justify-between text-slate-600">
                            <span>رسوم التوصيل:</span>
                            <span className="font-mono font-bold text-slate-800">{dOrder.deliveryFee} ج.م</span>
                          </div>
                        )}
                        {Boolean(dOrder.discount && Number(dOrder.discount) > 0) && (
                          <div className="flex justify-between text-emerald-700 font-bold">
                            <span>🎟️ خصم الكوبون ({dOrder.promoCode || 'ترويجي'}):</span>
                            <span className="font-mono font-black">-{dOrder.discount} ج.م</span>
                          </div>
                        )}
                        {Boolean(dOrder.walletDiscount && Number(dOrder.walletDiscount) > 0) && (
                          <div className="flex justify-between text-purple-700 font-bold">
                            <span>💳 خصم من محفظة العميل:</span>
                            <span className="font-mono font-black">-{dOrder.walletDiscount} ج.م</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="bg-indigo-50/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-indigo-950 text-sm">الإجمالي النهائي المطلوب:</span>
                        <span className="text-xs font-bold bg-white text-slate-800 border border-indigo-200/80 px-2.5 py-0.5 rounded-lg">
                          {dOrder.paymentMethod === 'CASH' && '💵 نقداً عند الاستلام'}
                          {dOrder.paymentMethod === 'WALLET' && '💳 محفظة إلكترونية'}
                          {dOrder.paymentMethod === 'ONLINE' && '💳 دفع إلكتروني'}
                          {dOrder.paymentMethod === 'VODAFONE_CASH' && (!dOrder.paymentProofUrl && !dOrder.paymentSenderPhone ? '📱 فودافون كاش (عند الاستلام)' : '📱 فودافون كاش (بإيصال)')}
                          {dOrder.paymentMethod === 'INSTAPAY' && (!dOrder.paymentProofUrl && !dOrder.paymentSenderPhone ? '⚡ إنستاباي (عند الاستلام)' : '⚡ إنستاباي (بإيصال)')}
                          {!['CASH', 'WALLET', 'ONLINE', 'VODAFONE_CASH', 'INSTAPAY'].includes(dOrder.paymentMethod) && (dOrder.paymentMethod || 'نقداً')}
                        </span>
                      </div>
                      <span className="font-mono font-black text-indigo-700 text-lg sm:text-xl">
                        {dOrder.total} ج.م
                      </span>
                    </div>
                  </div>

                  {/* Electronic Transfer Verification (Vodafone Cash / InstaPay Proof) */}
                  {(dOrder.paymentSenderPhone || dOrder.paymentProofUrl) && (
                    <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                      <div className="space-y-1 min-w-0">
                        <span className="text-[11px] font-bold text-amber-800 block">
                          {dOrder.paymentMethod === 'INSTAPAY' ? '⚡ حساب إنستاباي المحول منه:' : '📱 رقم المحفظة المحول منها:'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-slate-900 text-sm select-all">
                            {dOrder.paymentSenderPhone || 'لم يحدد العميل رقماً'}
                          </span>
                          {dOrder.paymentSenderPhone && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(dOrder.paymentSenderPhone);
                                toast.success('تم نسخ الرقم');
                              }}
                              className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 border border-amber-200 rounded-lg font-bold transition-colors flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" />
                              <span>نسخ</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {dOrder.paymentProofUrl ? (
                        <button
                          type="button"
                          onClick={() => setViewingProofUrl(dOrder.paymentProofUrl)}
                          className="flex items-center gap-2.5 px-3 py-1.5 bg-white hover:bg-amber-50 text-amber-950 rounded-xl font-bold border border-amber-300 transition-colors shrink-0"
                        >
                          <img
                            src={getFullImageUrl(dOrder.paymentProofUrl)}
                            alt="إيصال التحويل"
                            className="w-8 h-8 object-cover rounded-lg border border-amber-200"
                          />
                          <div className="text-right">
                            <span className="block font-black text-xs">معاينة صورة الإيصال</span>
                            <span className="block text-[10px] text-amber-700">اضغط للتكبير</span>
                          </div>
                          <Eye className="w-4 h-4 text-amber-700 mr-1" />
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-bold flex items-center gap-1.5 shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>بدون صورة إيصال</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Unified Ticket Footer Action Strip (Always sticky to viewport bottom when ticket is tall, flush when short) */}
              <div className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 rounded-b-3xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_-8px_24px_rgba(15,23,42,0.08)]">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await printOrderReceipt(dOrder, branchName || dOrder.branch?.name || '');
                    } catch (err) {
                      console.error('Direct print error:', err);
                      setPrintingOrder(dOrder);
                    }
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>طباعة الفاتورة</span>
                </button>

                <div className="flex items-center gap-2 flex-wrap justify-end flex-1 sm:flex-none">
                  {isPending && (
                    <>
                      {setModifyingItemsOrder && (
                        <button
                          type="button"
                          onClick={() => setModifyingItemsOrder(dOrder)}
                          className="px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                          title="تعديل الأصناف / حذف أو استبدال صنف نفد"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>تعديل الأصناف</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingOrder(dOrder);
                          setRejectionReason('نفاد المكونات المطلوبة');
                          setCompensationType('NONE');
                          setCompensationValue('15');
                          setCompensationDiscountType('PERCENT');
                          setCompensationNote('');
                        }}
                        className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>رفض الطلب</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const defaultMins = (dOrder.orderType === 'DELIVERY' || !dOrder.orderType) ? 60 : 20;
                          setAcceptingOrder(dOrder);
                          setPrepMinutes(defaultMins);
                          setAcceptDriverId(dOrder.driverId || '');
                        }}
                        className="flex-1 sm:flex-none justify-center px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-black shadow-md shadow-emerald-600/25 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>قبول وتجهيز الطلب</span>
                      </button>
                    </>
                  )}

                  {isPreparing && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {setModifyingItemsOrder && (
                        <button
                          type="button"
                          onClick={() => setModifyingItemsOrder(dOrder)}
                          className="px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                          title="تعديل الأصناف / حذف أو استبدال صنف نفد"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>تعديل الأصناف</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingOrder(dOrder);
                          setRejectionReason('عطل طارئ وضغط شديد في المطبخ');
                          setCompensationType('COUPON');
                          setCompensationValue('15');
                          setCompensationDiscountType('PERCENT');
                          setCompensationNote('');
                        }}
                        className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                        title="إلغاء الطلب مع خيار تعويض العميل"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>إلغاء الطلب</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProposingAddonOrder(dOrder);
                          setAddonName(dOrder.notes ? dOrder.notes.slice(0, 45) : '');
                          setAddonPrice('');
                          setAddonNote('');
                        }}
                        className="px-3.5 py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="اقتراح إضافة صنف خاص أو تعديل الحساب بناءً على طلب العميل"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>اقتراح إضافة خاصة ➕</span>
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === dOrder.id}
                        onClick={() => handleUpdateStatus(dOrder.id, 'READY')}
                        className="flex-1 sm:flex-none justify-center px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-black shadow-md shadow-emerald-600/25 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>جاهز للاستلام / انتهى التحضير</span>
                      </button>
                    </div>
                  )}

                  {isReady && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingOrder(dOrder);
                          setRejectionReason('تعذر تسليم أو توصيل الطلب للعميل');
                          setCompensationType('COUPON');
                          setCompensationValue('20');
                          setCompensationDiscountType('PERCENT');
                          setCompensationNote('');
                        }}
                        className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                        title="إلغاء الطلب مع خيار تعويض العميل"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>إلغاء الطلب</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProposingAddonOrder(dOrder);
                          setAddonName(dOrder.notes ? dOrder.notes.slice(0, 45) : '');
                          setAddonPrice('');
                          setAddonNote('');
                        }}
                        className="px-3.5 py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="اقتراح إضافة صنف خاص أو تعديل الحساب بناءً على طلب العميل"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>اقتراح إضافة خاصة ➕</span>
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === dOrder.id}
                        onClick={() => handleUpdateStatus(dOrder.id, 'COMPLETED')}
                        className="flex-1 sm:flex-none justify-center px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-black shadow-md shadow-emerald-600/25 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>تأكيد التسليم (مكتمل)</span>
                      </button>
                    </div>
                  )}

                  {isCompleted && (
                    <div className="px-3.5 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl font-black text-xs flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span>تم إكمال وتسليم الطلب بنجاح</span>
                    </div>
                  )}

                  {isRejected && (
                    <div className="px-3.5 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-black text-xs flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span>الطلب مرفوض / ملغي</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
};
