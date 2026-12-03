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


export const OrdersGridAndFilterSection: React.FC<any> = ({
  orders,
  branch,
  liveDriverLocations,
  selectedTab,
  setSelectedTab,
  sortBy,
  setSortBy,
  setDetailedOrder,
  setTrackingOrderMap,
  setAcceptingOrder,
  setPrepMinutes,
  setRejectingOrder,
  setRejectionReason,
  setCompensationType,
  setCompensationValue,
  setCompensationDiscountType,
  setCompensationNote,
  setViewingProofUrl,
  drivers,
  setAcceptDriverId,
  pendingOrders,
  scheduledOrders,
  preparingOrders,
  readyOrders,
  completedOrders,
  sortedOrders,
  handleOpenEditZoneModal,
}) => {
  return (
    <>
          {/* Pending Orders Flash Banner if there are any new orders */}
          {pendingOrders.length > 0 && (
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white p-3.5 sm:p-4 rounded-2xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3 animate-pulse">
              <div className="flex items-center gap-2.5 text-center sm:text-right">
                <BellRing className="w-6 h-6 sm:w-7 sm:h-7 animate-bounce shrink-0" />
                <div>
                  <h3 className="text-sm sm:text-base font-black">يوجد {pendingOrders.length} طلب جديد بانتظار استجابتك!</h3>
                  <p className="text-xs opacity-90">يرجى قبول الطلبات وتحديد وقت التجهيز للعملاء</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => soundNotifier.stopRepeatingAlarm()}
                className="w-full sm:w-auto px-4 py-2 bg-white text-amber-800 font-black rounded-xl text-xs hover:bg-amber-50 transition-colors shadow-sm whitespace-nowrap text-center"
              >
                إيقاف صوت التنبيه مؤقتاً
              </button>
            </div>
          )}

          {/* Tabs & Sort Controls (Unified single-row layout on mobile) */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
            {/* Horizontal Scrolling Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedTab('ALL')}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectedTab === 'ALL'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/70'
                }`}
              >
                <span>كافة الطلبات</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedTab === 'ALL' ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {orders.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTab('PENDING')}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectedTab === 'PENDING'
                    ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-300'
                    : 'bg-white text-amber-700 hover:bg-amber-50 border border-slate-200/70'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>طلبات جديدة</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-black ${
                  selectedTab === 'PENDING' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'
                }`}>
                  {pendingOrders.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTab('SCHEDULED')}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectedTab === 'SCHEDULED'
                    ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-300'
                    : 'bg-white text-indigo-700 hover:bg-indigo-50 border border-slate-200/70'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>محجوزة مسبقاً</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-black ${
                  selectedTab === 'SCHEDULED' ? 'bg-indigo-700 text-white' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  {scheduledOrders.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTab('PREPARING')}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectedTab === 'PREPARING'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-blue-700 hover:bg-blue-50 border border-slate-200/70'
                }`}
              >
                <span>جاري التحضير</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedTab === 'PREPARING' ? 'bg-blue-700 text-white' : 'bg-blue-100 text-blue-800'
                }`}>
                  {preparingOrders.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTab('READY')}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectedTab === 'READY'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-white text-purple-700 hover:bg-purple-50 border border-slate-200/70'
                }`}
              >
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span>جاهز للتسليم</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedTab === 'READY' ? 'bg-purple-700 text-white' : 'bg-purple-100 text-purple-800'
                }`}>
                  {readyOrders.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTab('COMPLETED')}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectedTab === 'COMPLETED'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-slate-200/70'
                }`}
              >
                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                <span>مكتملة</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedTab === 'COMPLETED' ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {completedOrders.length}
                </span>
              </button>
            </div>

            {/* Compact Toggle Sort Button */}
            <button
              type="button"
              onClick={() => setSortBy(sortBy === 'NEWEST' ? 'OLDEST' : 'NEWEST')}
              className="h-9 px-2.5 sm:px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 shadow-2xs whitespace-nowrap active:scale-95"
              title="انقر للتبديل بين الأحدث أولاً والأقدم أولاً"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="hidden sm:inline">
                {sortBy === 'NEWEST' ? 'الأحدث أولاً' : 'الأقدم أولاً (FIFO)'}
              </span>
              <span className="sm:hidden text-[11px]">
                {sortBy === 'NEWEST' ? 'الأحدث' : 'الأقدم'}
              </span>
            </button>
          </div>

          {/* Small Cards Grid */}
          {sortedOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 sm:p-12 text-center text-slate-400 border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto rounded-3xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8 opacity-80" />
              </div>
              <h4 className="text-sm sm:text-base font-black text-slate-800">لا توجد طلبات في هذا القسم حالياً</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                {selectedTab === 'PENDING'
                  ? 'رائع! لا توجد طلبات جديدة معلقة. جميع الطلبات تم قبولها أو تحضيرها.'
                  : selectedTab === 'PREPARING'
                  ? 'لا توجد طلبات قيد التحضير في المطبخ حالياً.'
                  : 'ستظهر الطلبات الجديدة هنا فور قيام العملاء بالطلب.'}
              </p>

              {orders.length > 0 && selectedTab !== 'ALL' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTab('ALL')}
                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition-colors inline-flex items-center gap-1.5 active:scale-95"
                  >
                    <span>عرض كافة الطلبات ({orders.length})</span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full w-fit mx-auto mt-2 border border-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>الفرع متصل وجاهز لاستقبال الطلبات لحظياً</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {sortedOrders.map((order: any) => {
                const isPending = order.status === 'PENDING';
                const isPreparing = order.status === 'PREPARING' || order.status === 'ACCEPTED';
                const isReady = order.status === 'READY';
                const isCompleted = order.status === 'COMPLETED';
                const isRejected = order.status === 'REJECTED' || order.status === 'CANCELLED';

                const itemsCount = order.items?.reduce((acc: number, it: any) => acc + (it.quantity || 1), 0) || order.items?.length || 0;

                return (
                  <div
                    key={order.id}
                    onClick={() => setDetailedOrder(order)}
                    className={`bg-white rounded-2xl border p-4 transition-all shadow-xs hover:shadow-lg cursor-pointer hover:border-indigo-400 active:scale-[0.98] flex flex-col justify-between gap-3 group relative ${
                      isPending
                        ? 'border-amber-400 ring-2 ring-amber-200/80 bg-gradient-to-b from-amber-50/40 to-white'
                        : isPreparing
                        ? 'border-blue-200 hover:border-blue-400'
                        : isReady
                        ? 'border-purple-200 hover:border-purple-400 bg-gradient-to-b from-purple-50/20 to-white'
                        : isCompleted
                        ? 'border-slate-200 opacity-90'
                        : 'border-rose-200 opacity-80'
                    }`}
                  >
                    {/* 1. Header: Order #, Order Type, Status Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono font-black text-base sm:text-lg text-slate-900 tracking-tight">
                          #{order.orderNumber}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold whitespace-nowrap ${
                          order.orderType === 'DELIVERY'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {order.orderType === 'DELIVERY' ? '🛵 توصيل' : '🛍️ استلام'}
                        </span>
                      </div>

                      <div className="shrink-0">
                        {isPending && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500 text-white animate-pulse">
                            جديد
                          </span>
                        )}
                        {isPreparing && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white bg-blue-600">
                            جاري التحضير
                          </span>
                        )}
                        {isReady && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-600 text-white">
                            جاهز للتسليم
                          </span>
                        )}
                        {isCompleted && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white">
                            مكتمل
                          </span>
                        )}
                        {isRejected && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white">
                            ملغي
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 2. Customer and Time */}
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-bold truncate max-w-[150px]">
                        👤 {order.customerName || 'عميل'}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {new Date(order.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* Scheduled Order Alert Badge on Card */}
                    {order.isScheduled && order.scheduledFor && (
                      <div className="bg-amber-500/15 border-2 border-amber-500/50 rounded-xl p-2 flex items-center gap-2 text-xs font-black text-amber-950 animate-pulse">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] text-amber-700 block font-bold">طلب مجدول لتسليمه لاحقاً:</span>
                          <span className="text-xs font-black text-amber-900 block truncate">
                            الساعة {new Date(order.scheduledFor).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })} ({new Date(order.scheduledFor).toLocaleDateString('ar-EG', { weekday: 'short', month: 'numeric', day: 'numeric' })})
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Electronic Payment Proof Bar on Card */}
                    {(order.paymentMethod === 'VODAFONE_CASH' || order.paymentMethod === 'INSTAPAY' || order.paymentSenderPhone || order.paymentProofUrl) && (
                      <div className={`border rounded-xl p-2 flex items-center justify-between gap-1.5 text-xs ${
                        !order.paymentProofUrl && !order.paymentSenderPhone 
                          ? 'bg-indigo-50/80 border-indigo-200/90' 
                          : 'bg-amber-50/90 border-amber-200/90'
                      }`}>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                            !order.paymentProofUrl && !order.paymentSenderPhone
                              ? 'bg-indigo-200 text-indigo-950'
                              : 'bg-amber-200 text-amber-950'
                          }`}>
                            {order.paymentMethod === 'INSTAPAY' ? '⚡ إنستاباي' : '📱 فودافون كاش'}
                          </span>
                          {order.paymentSenderPhone ? (
                            <span className="text-[11px] font-mono font-black text-amber-900 truncate" title={`المحول منه: ${order.paymentSenderPhone}`}>
                              {order.paymentSenderPhone}
                            </span>
                          ) : (
                            <span className="text-[10px] text-indigo-800 font-bold">تحويل عند الاستلام مع الكابتن 🛵</span>
                          )}
                        </div>

                        {order.paymentProofUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingProofUrl(order.paymentProofUrl);
                            }}
                            className="px-2 py-1 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 shadow-2xs transition-all"
                            title="معاينة إيصال التحويل"
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>الإيصال</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Discount Badge on Card */}
                    {Boolean((order.discount && Number(order.discount) > 0) || (order.walletDiscount && Number(order.walletDiscount) > 0)) && (
                      <div className="bg-emerald-50 border border-emerald-200/90 rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[11px] text-emerald-800 font-bold">
                        <span className="flex items-center gap-1">
                          <span>🏷️</span>
                          <span>خصم:</span>
                          <span className="text-[10px] text-emerald-600 font-normal">
                            {[
                              order.discount && Number(order.discount) > 0 ? `كوبون (${order.promoCode || 'كود'})` : null,
                              order.walletDiscount && Number(order.walletDiscount) > 0 ? 'محفظة' : null
                            ].filter(Boolean).join(' + ')}
                          </span>
                        </span>
                        <span className="font-mono font-black text-emerald-700">
                          -{((Number(order.discount) || 0) + (Number(order.walletDiscount) || 0)).toFixed(1)} ج.م
                        </span>
                      </div>
                    )}

                    {/* 3. The 3 requested fields: رقم الأوردر، عدد الأصناف، السعر */}
                    <div className="flex items-center justify-between bg-slate-50 group-hover:bg-indigo-50/50 p-2.5 rounded-xl border border-slate-100 transition-colors">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
                        <ShoppingBag className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>عدد الأصناف:</span>
                        <span className="font-black text-indigo-700 font-mono bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          {itemsCount}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="font-black text-slate-900 text-sm sm:text-base font-mono">
                          {order.total} ج.م
                        </span>
                      </div>
                    </div>

                    {/* ملاحظات العميل تظهر مباشرة على بطاقة الأوردر في شاشة الاستقبال */}
                    {(order.notes || order.orderNotes) && (
                      <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-950 flex items-start gap-2 shadow-2xs">
                        <span className="text-base shrink-0">📝</span>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-black text-amber-800 block mb-0.5">ملاحظات العميل:</span>
                          <p className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-relaxed" title={order.notes || order.orderNotes}>
                            {order.notes || order.orderNotes}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* تنبيه منطقة مخصصة من العميل (تحتاج تحديد منطقة أو رسوم التوصيل) */}
                    {order.orderType === 'DELIVERY' &&
                      String(order.deliveryZoneName || '').startsWith('[منطقة مخصصة]') &&
                      !isCompleted &&
                      !isRejected && (
                        <div
                          onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
                          className="bg-amber-50 border-2 border-amber-300 rounded-xl p-2.5 text-xs text-amber-950 space-y-2"
                        >
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <span className="text-[10px] font-black text-amber-800 block">
                                منطقة العميل (غير مدرجة بالقائمة):
                              </span>
                              <span className="text-xs font-black text-slate-900 break-words">
                                {String(order.deliveryZoneName).replace(/^\s*\[منطقة مخصصة\]\s*/, '')}
                              </span>
                            </div>
                          </div>
                          {handleOpenEditZoneModal && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditZoneModal(order)}
                              className="w-full py-1.5 px-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-black transition-colors cursor-pointer"
                            >
                              تحديد المنطقة / رسوم التوصيل 📍
                            </button>
                          )}
                        </div>
                      )}

                    {/* حالة اقتراح إضافة خاصة للعميل على الكارت */}
                    {(() => {
                      let proposal: any = null;
                      if (order.customAddonProposal) {
                        try { proposal = JSON.parse(order.customAddonProposal); } catch {}
                      }
                      if (!proposal) return null;
                      const isPropPending = proposal?.status === 'PENDING';
                      const isPropAccepted = proposal?.status === 'ACCEPTED';
                      const isPropRejected = proposal?.status === 'REJECTED';

                      return (
                        <div className={`p-2 rounded-xl border text-[11px] space-y-1 ${
                          isPropPending ? 'bg-indigo-50 border-indigo-200 text-indigo-950 animate-pulse' :
                          isPropAccepted ? 'bg-emerald-50 border-emerald-200 text-emerald-950' :
                          'bg-slate-100 border-slate-200 text-slate-700'
                        }`}>
                          <div className="flex items-center justify-between font-black">
                            <span>
                              {isPropPending && '⏳ اقتراح إضافة معلق:'}
                              {isPropAccepted && '✅ قبل العميل الإضافة:'}
                              {isPropRejected && '❌ رفض العميل الإضافة:'}
                            </span>
                            <span className="font-mono text-purple-700 font-bold">+{proposal.price} ج.م</span>
                          </div>
                          <div className="font-bold truncate text-slate-900">{proposal.name}</div>
                        </div>
                      );
                    })()}

                    {/* شريط تتبع الطيار الحي على بطاقة الطلب (قبل الاستلام وبعد الاستلام) */}
                    {order.orderType === 'DELIVERY' && (order.driver || order.driverId) && !isCompleted && !isRejected && (() => {
                      const drv = order.driver || drivers.find((d: any) => d.id === order.driverId);
                      const isPickedUp = Boolean(order.driverPickedUpAt) || order.status === 'READY';
                      const drvCoords = (drv?.id && liveDriverLocations?.[drv.id]) || null;
                      
                      let cardDistMeters: number | null = null;
                      let cardEtaMins: number | null = null;
                      if (drvCoords) {
                        const targetPos = isPickedUp
                          ? (extractCoordinatesFromAddress(order.addressText) || { lat: 30.031, lng: 31.212 })
                          : (branch?.latitude && branch?.longitude ? { lat: branch.latitude, lng: branch.longitude } : DEFAULT_CAMPUS_RESTAURANT_COORDS);
                        cardDistMeters = calculateDistanceMeters(drvCoords.lat, drvCoords.lng, targetPos.lat, targetPos.lng);
                        cardEtaMins = calculateEtaMinutes(cardDistMeters);
                      }

                      return (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrackingOrderMap(order);
                          }}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                            isPickedUp
                              ? 'bg-emerald-50 hover:bg-emerald-100/80 border-emerald-300 text-emerald-950 shadow-2xs'
                              : 'bg-indigo-50 hover:bg-indigo-100/80 border-indigo-300 text-indigo-950 shadow-2xs'
                          }`}
                          title="اضغط لعرض خريطة تتبع الكابتن المباشرة"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-base shrink-0 animate-pulse">
                              {isPickedUp ? '🚀' : '🛵'}
                            </span>
                            <div className="min-w-0">
                              <span className="text-[11px] font-black block truncate leading-tight">
                                {isPickedUp ? 'الكابتن في طريقه للعميل' : 'الكابتن في طريقه للمطعم'}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 block truncate mt-0.5">
                                {cleanDriverName(drv?.name)}
                                {cardEtaMins !== null ? ` • ~${cardEtaMins} د (${formatDistance(cardDistMeters!)})` : ''}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black flex items-center gap-1 shadow-2xs shrink-0 active:scale-90 transition-transform ${
                              isPickedUp ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
                            }`}
                          >
                            <Navigation className="w-3 h-3" />
                            <span>خريطة</span>
                          </span>
                        </div>
                      );
                    })()}

                    {/* Quick Acceptance Action Buttons on Card for PENDING orders */}
                    {isPending ? (
                      <div className="pt-2 flex items-center gap-1.5 border-t border-amber-200/80" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            const defaultMins = (order.orderType === 'DELIVERY' || !order.orderType) ? 60 : 20;
                            setAcceptingOrder(order);
                            setPrepMinutes(defaultMins);
                            setAcceptDriverId(order.driverId || '');
                          }}
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-1 active:scale-95 transition-all"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>قبول وبدء التجهيز</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrder(order);
                            setRejectionReason('نفاد المكونات المطلوبة');
                            setCompensationType('NONE');
                            setCompensationValue('15');
                            setCompensationDiscountType('PERCENT');
                            setCompensationNote('');
                          }}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold active:scale-95 transition-all"
                        >
                          رفض
                        </button>
                      </div>
                    ) : (isPreparing || isReady) ? (
                      <div className="pt-2 flex items-center justify-between gap-1.5 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrder(order);
                            setRejectionReason(isPreparing ? 'عطل طارئ وضغط شديد في المطبخ' : 'تعذر تسليم أو توصيل الطلب');
                            setCompensationType('COUPON');
                            setCompensationValue('15');
                            setCompensationDiscountType('PERCENT');
                            setCompensationNote('');
                          }}
                          className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 border border-rose-200/80 rounded-lg transition-all"
                          title="إلغاء الطلب مع خيار تعويض العميل"
                        >
                          إلغاء الطلب
                        </button>
                        <span className="text-[10px] text-slate-400 font-bold">
                          {isPreparing ? 'قيد التحضير 👨‍🍳' : 'جاهز للاستلام 📦'}
                        </span>
                      </div>
                    ) : null}

                    {/* 4. Footer link to open */}
                    <div className="pt-1 flex items-center justify-between text-[11px] font-black text-indigo-600 group-hover:text-indigo-700 border-t border-slate-100">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        <span>عرض تفاصيل الأوردر</span>
                      </span>
                      <span className="text-slate-400 group-hover:translate-x-[-3px] transition-transform">←</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
    </>
  );
};
