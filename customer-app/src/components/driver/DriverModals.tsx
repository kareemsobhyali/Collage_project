import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Truck, 
  Phone, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  LogOut, 
  RotateCw, 
  BellRing, 
  Volume2, 
  VolumeX, 
  KeyRound, 
  AlertCircle, 
  ShoppingBag, 
  User, 
  ArrowRight,
  ShieldCheck,
  Building2,
  Clock,
  Smartphone,
  X,
  ChevronDown,
  Eye,
  MessageSquare,
  Store,
  Check,
  CheckCheck,
  CheckCircle2,
  Wallet,
  Sparkles,
  Radio,
  Navigation,
  RotateCcw,
  ChevronLeft
} from 'lucide-react';
import { api, API_BASE_URL } from '../../services/api';
import { registerServiceWorker, requestPushPermission, sendWebNotification, isRunningInNativeApk, openExternalLink, registerNativeBackgroundSession, clearNativeBackgroundSession } from '../../services/notifications';
import { cleanAddressText, getDisplayAddress, getNearestLocationName, extractCoordinatesFromAddress, getStoredRestaurantCoords, setStoredRestaurantCoords } from '../../services/campusLocations';
import { DriverRouteMap } from '../DriverRouteMap';


export const DriverModals: React.FC<any> = ({
  driver,
  orders,
  selectedOrder,
  setSelectedOrder,
  deliveringOrder,
  setDeliveringOrder,
  inputPin,
  setInputPin,
  pinError,
  deliveringLoading,
  returningOrder,
  setReturningOrder,
  returnPin,
  setReturnPin,
  returnReason,
  setReturnReason,
  returnError,
  setReturnError,
  returnLoading,
  driverConfirmDialog,
  setDriverConfirmDialog,
  toast,
  setToast,
  currentCoords,
  driverLocationName,
  getOrderRestaurantCoords,
  getOrderCustomerCoords,
  getEffectiveDriverCoords,
  handleBroadcastRealLocation,
  handleSimulateOrSendLocation,
  showDriverExitDialog,
  setShowDriverExitDialog,
  quickMessagesByOrder,
  driverCustomQuickText,
  setDriverCustomQuickText,
  handleSendDriverQuickMessage,
  handleLogout,
  handleAccept,
  handleReject,
  handlePickup,
  handleConfirmDelivery,
  handleConfirmReturn,
}) => {
  return (
    <>
      {/* PIN Verification Modal */}
      {deliveringOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 overscroll-contain">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-slate-800">تأكيد التسليم بأمان</h3>
              <p className="text-xs text-slate-500">
                اطلب رمز الأمان (PIN) المكون من 4 أرقام من العميل {deliveringOrder.customerName} عند تسليمه الطلب
              </p>
            </div>

            {pinError && (
              <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold text-center">
                {pinError}
              </div>
            )}

            <form onSubmit={handleConfirmDelivery} className="space-y-4">
              <div>
                <input
                  type="text"
                  maxLength={4}
                  value={inputPin}
                  onChange={(e) => setInputPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  autoFocus
                  className="w-full text-center text-3xl font-black tracking-widest p-3 bg-slate-50 border-2 border-indigo-200 rounded-2xl focus:border-indigo-600 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveringOrder(null)}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={deliveringLoading || inputPin.length !== 4}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  {deliveringLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  <span>إنهاء التسليم</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return to Branch PIN Modal */}
      {returningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 overscroll-contain">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center mx-auto">
                <RotateCcw className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-slate-800">إرجاع الطلب للمطعم #{returningOrder.orderNumber}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                اطلب رمز الاستلام (PIN) المكون من 4 أرقام المعروض على شاشة كاشير مطعم ({returningOrder.branch?.name || 'الفرع'}) لتأكيد تسليم الوجبة وإلغاء مسؤوليته عنك.
              </p>
            </div>

            {returnError && (
              <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold text-center">
                {returnError}
              </div>
            )}

            <form onSubmit={handleConfirmReturn} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 text-right">رمز تأكيد استلام الفرع (PIN):</label>
                <input
                  type="text"
                  maxLength={4}
                  value={returnPin}
                  onChange={(e) => setReturnPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  autoFocus
                  className="w-full text-center text-3xl font-black tracking-widest p-3 bg-slate-50 border-2 border-amber-200 rounded-2xl focus:border-amber-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 text-right">سبب الإرجاع (اختياري):</label>
                <input
                  type="text"
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="مثال: عطل في الدراجة، تعذر الوصول..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:border-amber-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setReturningOrder(null);
                    setReturnPin('');
                    setReturnReason('');
                    setReturnError(null);
                  }}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={returnLoading || returnPin.length !== 4}
                  className="py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  {returnLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  <span>تأكيد الإرجاع</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Order Details View for Driver */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white w-full h-[100dvh] overflow-hidden animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-white w-full h-full flex flex-col overflow-hidden overscroll-contain">
            {/* Sticky Header */}
            <div className="px-3.5 py-3 sm:px-5 sm:py-3.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shrink-0"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع</span>
                </button>
                <div className="px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-100 font-mono font-black text-xs text-indigo-700 shrink-0">
                  #{selectedOrder.orderNumber}
                </div>
                <h3 className="font-black text-xs sm:text-sm text-slate-900 truncate">
                  {selectedOrder.branch?.name || 'تفاصيل الطلب'}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                  selectedOrder.driverPickedUpAt
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : selectedOrder.isDriverAccepted
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}>
                  {selectedOrder.driverPickedUpAt ? '🛵 توصيل' : selectedOrder.isDriverAccepted ? '🏪 استلام' : 'طلب جديد'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
                  title="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs overscroll-contain pb-28 sm:pb-32">
              {/* Live Route Map inside Modal: To Restaurant after accept, To Customer after pickup */}
              {selectedOrder.status !== 'COMPLETED' && (selectedOrder.isDriverAccepted || selectedOrder.driverPickedUpAt) && (
                <DriverRouteMap
                  mode={selectedOrder.driverPickedUpAt ? 'TO_CUSTOMER' : 'TO_RESTAURANT'}
                  driverCoords={getEffectiveDriverCoords(selectedOrder, Boolean(selectedOrder.driverPickedUpAt))}
                  targetCoords={
                    selectedOrder.driverPickedUpAt
                      ? getOrderCustomerCoords(selectedOrder)
                      : getOrderRestaurantCoords(selectedOrder)
                  }
                  targetTitle={
                    selectedOrder.driverPickedUpAt
                      ? selectedOrder.customerName || 'العميل'
                      : selectedOrder.branch?.name || 'المطعم'
                  }
                  targetSubtitle={
                    selectedOrder.driverPickedUpAt
                      ? `${selectedOrder.deliveryZoneName ? `${selectedOrder.deliveryZoneName} • ` : ''}${getDisplayAddress(selectedOrder.addressText, 'موقع العميل')}`
                      : getDisplayAddress(selectedOrder.branch?.address, 'موقع المطعم')
                  }
                  driverName={driver?.name}
                  hasLiveGps={Boolean(currentCoords)}
                  onRefreshGps={() => handleBroadcastRealLocation()}
                />
              )}

              {/* DELIVERY STAGE: Show Customer Delivery Destination First */}
              {selectedOrder.driverPickedUpAt ? (
                <div className="p-4 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-slate-50 rounded-2xl border-2 border-emerald-400/60 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-emerald-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-black text-emerald-800 uppercase tracking-wider block">
                          🎯 وجهة التوصيل الحالية:
                        </span>
                        <span className="text-sm font-black text-slate-900">{selectedOrder.customerName}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`https://wa.me/20${selectedOrder.customerPhone.replace(/^0+/, '')}?text=${encodeURIComponent(
                          `مرحباً أستاذ ${selectedOrder.customerName}، كابتن التوصيل معك بخصوص طلبك رقم #${selectedOrder.orderNumber}...`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1 font-bold text-xs"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>واتساب</span>
                      </a>
                      <a
                        href={`tel:${selectedOrder.customerPhone}`}
                        className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1 font-bold text-xs"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>اتصال</span>
                      </a>
                    </div>
                  </div>

                  {selectedOrder.deliveryZoneName && (
                    <div className="flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50/80 px-2.5 py-1.5 rounded-xl border border-indigo-100">
                      <Building2 className="w-4 h-4 shrink-0 text-indigo-600" />
                      <span>منطقة التوصيل: {selectedOrder.deliveryZoneName}</span>
                    </div>
                  )}

                  <div className="text-xs text-slate-700 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <span className="font-bold text-slate-500 shrink-0">العنوان:</span>
                      <span className="font-bold text-slate-800 leading-relaxed">
                        {getDisplayAddress(selectedOrder.addressText, 'موقع العميل')}
                      </span>
                    </div>
                    {selectedOrder.notes && (
                      <div className="p-2 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] font-bold">
                        <span>ملاحظات العميل: </span>
                        <span>{selectedOrder.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* PICKUP STAGE: Prominent Restaurant Pickup Header Card */
                <div className="p-4 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-amber-500/5 rounded-2xl border-2 border-amber-400/70 shadow-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                      <Store className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block mb-0.5">
                        🏪 مطعم الاستلام (توجه إلى):
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 break-words leading-snug">
                        {selectedOrder.branch?.name || 'مطعم غير محدد'}
                      </h3>
                      {selectedOrder.branch?.address && (
                        <p className="text-xs text-slate-600 font-medium flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>{getDisplayAddress(selectedOrder.branch.address, 'موقع المطعم')}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {selectedOrder.branch?.phone && (
                    <a
                      href={`tel:${selectedOrder.branch.phone}`}
                      className="px-3 py-2 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 text-xs font-bold shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>اتصال</span>
                    </a>
                  )}
                </div>
              )}

              {/* Subtle Restaurant Badge during delivery stage */}
              {selectedOrder.driverPickedUpAt && (
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 font-bold block">تم استلام الوجبة من المطعم:</span>
                      <span className="text-xs font-black text-slate-800 truncate block">
                        {selectedOrder.branch?.name || 'المطعم'}
                      </span>
                    </div>
                  </div>
                  {selectedOrder.branch?.phone && (
                    <a
                      href={`tel:${selectedOrder.branch.phone}`}
                      className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <Phone className="w-3 h-3" />
                      <span>المطعم</span>
                    </a>
                  )}
                </div>
              )}

              {/* Pickup Stage: Customer Contact & Delivery Details */}
              {!selectedOrder.driverPickedUpAt && (
                <>
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold block">بيانات العميل:</span>
                      <span className="text-sm font-black text-slate-800">{selectedOrder.customerName}</span>
                      <span className="text-xs font-mono text-slate-600 block">{selectedOrder.customerPhone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://wa.me/20${selectedOrder.customerPhone.replace(/^0+/, '')}?text=${encodeURIComponent(
                          `مرحباً أستاذ ${selectedOrder.customerName}، كابتن التوصيل معك بخصوص طلبك رقم #${selectedOrder.orderNumber}...`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1 font-bold"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>واتساب</span>
                      </a>
                      <a
                        href={`tel:${selectedOrder.customerPhone}`}
                        className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1 font-bold"
                      >
                        <Phone className="w-4 h-4" />
                        <span>اتصال</span>
                      </a>
                    </div>
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-1.5 shadow-xs">
                    {selectedOrder.deliveryZoneName && (
                      <div className="font-bold text-indigo-700 flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>منطقة التوصيل: {selectedOrder.deliveryZoneName}</span>
                      </div>
                    )}
                    <div className="flex items-start gap-2 text-slate-700">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <span className="font-black text-slate-800">عنوان التوصيل المحدد: </span>
                        <span className="text-slate-600">{getDisplayAddress(selectedOrder.addressText, 'موقع العميل')}</span>
                      </div>
                    </div>
                    {selectedOrder.notes && (
                      <div className="mt-2 p-2 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] font-bold">
                        <span>ملاحظات العميل: </span>
                        <span>{selectedOrder.notes}</span>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Live GPS Broadcast Card when delivering */}
              {selectedOrder.status !== 'COMPLETED' && selectedOrder.driverPickedUpAt && (
                <div className="p-3.5 bg-gradient-to-r from-emerald-500/15 to-teal-500/10 border-2 border-emerald-500/40 rounded-2xl flex items-center justify-between gap-2 shadow-xs animate-fadeIn">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="relative flex h-3 w-3 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 block">بث الـ GPS الحي للعميل مفعل 🛰️</span>
                      <span className="text-[10px] text-emerald-700 block truncate font-medium">
                        {currentCoords ? (driverLocationName ? `موقعك: ${driverLocationName}` : 'موقعك محدد بدقة عبر الـ GPS 🛰️') : 'جاري بث تحركاتك للعميل على الخريطة'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSimulateOrSendLocation()}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs transition-all active:scale-95 flex items-center gap-1 shrink-0"
                    title="تحديث وبث موقعي الحالي فوراً"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>تحديث الموقع</span>
                  </button>
                </div>
              )}

              {/* Quick In-App Status Messages inside Order Details Modal */}
              {selectedOrder.status !== 'COMPLETED' && selectedOrder.status !== 'REJECTED' && (
                <div className="p-3.5 bg-white border border-indigo-200 rounded-2xl shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-900 flex items-center gap-1.5 text-xs">
                      <span>💬</span>
                      <span>رسائل سريعة لحظية مع العميل داخل التطبيق</span>
                    </span>
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                      فوري ⚡
                    </span>
                  </div>

                  {/* Message Thread */}
                  {(quickMessagesByOrder[selectedOrder.id]?.length || 0) > 0 && (
                    <div className="max-h-64 min-h-[140px] overflow-y-auto space-y-2 p-3 bg-slate-50 rounded-2xl border border-slate-200/80 overscroll-contain">
                      {quickMessagesByOrder[selectedOrder.id].map((msg: any) => {
                        const isMe = msg.senderRole === 'DRIVER';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow-2xs ${
                              isMe
                                ? 'mr-auto bg-indigo-600 text-white rounded-tl-xs'
                                : 'ml-auto bg-amber-100 text-amber-950 border border-amber-200 rounded-tr-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] opacity-85 font-bold mb-0.5">
                              <span>{isMe ? 'أنت (الكابتن)' : `👤 العميل (${msg.senderName})`}</span>
                              <span className="font-mono">
                                {new Date(msg.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="font-bold leading-relaxed text-[13px]">{msg.text}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Preset Quick Chips (Horizontal Scroll) */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {[
                      '📍 أنا وصلت عند البوابة الآن',
                      '🛵 دقيقتين وأكون عندك جهز نفسك',
                      '🏪 استلمت الأوردر من المطعم وجاي في الطريق',
                      '📞 حاولت أتصل بك، افتح التليفون',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSendDriverQuickMessage(selectedOrder, preset)}
                        className="shrink-0 whitespace-nowrap text-[11px] font-bold px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-900 border border-indigo-200 transition-all active:scale-95"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  {/* Custom short message */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <input
                      type="text"
                      value={driverCustomQuickText}
                      onChange={(e) => setDriverCustomQuickText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && driverCustomQuickText.trim()) {
                          e.preventDefault();
                          handleSendDriverQuickMessage(selectedOrder, driverCustomQuickText);
                        }
                      }}
                      maxLength={140}
                      placeholder="اكتب رسالة سريعة للعميل..."
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={!driverCustomQuickText.trim()}
                      onClick={() => handleSendDriverQuickMessage(selectedOrder, driverCustomQuickText)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-black transition-all shrink-0"
                    >
                      إرسال
                    </button>
                  </div>
                </div>
              )}

              {/* Group Cart / Bag Division if present */}
              {selectedOrder.groupCartDetails && (() => {
                try {
                  const bags = typeof selectedOrder.groupCartDetails === 'string'
                    ? JSON.parse(selectedOrder.groupCartDetails)
                    : selectedOrder.groupCartDetails;
                  if (Array.isArray(bags) && bags.length > 0) {
                    return (
                      <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-1.5">
                        <span className="font-black text-purple-900 block">🛍️ الطلب مقسم أكياس منفصلة للمشتركين:</span>
                        {bags.map((b: any, bIdx: number) => (
                          <div key={bIdx} className="bg-white p-2 rounded-xl text-[11px] font-bold text-slate-700 flex justify-between border border-purple-100">
                            <span>كيس: {b.label || `شخص ${bIdx + 1}`}</span>
                            <span className="font-mono text-purple-700">{b.totalAmount || b.subtotal || ''} ج.م</span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                } catch (_e) {}
                return null;
              })()}

              {/* Order Items Breakdown */}
              <div className="space-y-1.5">
                <span className="font-black text-slate-700 block text-xs">أصناف ومحتويات الوجبة:</span>
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2">
                  {selectedOrder.items?.map((it: any) => (
                    <div key={it.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-200/60 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 font-mono text-[10px] flex items-center justify-center font-black">
                          {it.quantity}x
                        </span>
                        <span className="font-bold text-slate-800">{it.itemName}</span>
                        {it.sizeName && <span className="text-[10px] text-slate-500">({it.sizeName})</span>}
                      </div>
                      <span className="font-mono font-bold text-slate-700">{it.totalPrice} ج.م</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-emerald-800 font-bold block">المبلغ المطلوب تحصيله من العميل:</span>
                  <span className="text-xl font-black text-emerald-700 font-mono">
                    {selectedOrder.paymentMethod === 'CASH'
                      ? `${selectedOrder.total} ج.م`
                      : ((selectedOrder.paymentMethod === 'VODAFONE_CASH' || selectedOrder.paymentMethod === 'INSTAPAY') && !selectedOrder.paymentProofUrl && !selectedOrder.paymentSenderPhone)
                      ? `${selectedOrder.total} ج.م (تحويل عند الاستلام)`
                      : '0.00 ج.م (مدفوع مسبقاً)'}
                  </span>
                </div>
                <div className="text-left font-bold text-xs text-emerald-900">
                  <span className="block">
                    {selectedOrder.paymentMethod === 'CASH'
                      ? '💵 تحصيل نقدي'
                      : ((selectedOrder.paymentMethod === 'VODAFONE_CASH' || selectedOrder.paymentMethod === 'INSTAPAY') && !selectedOrder.paymentProofUrl && !selectedOrder.paymentSenderPhone)
                      ? (selectedOrder.paymentMethod === 'VODAFONE_CASH' ? '📱 فودافون كاش (تحويل مباشر)' : '⚡ إنستاباي (تحويل مباشر)')
                      : '💳 مدفوع إلكترونياً بإيصال'}
                  </span>
                  <span className="text-[10px] text-emerald-700">إجمالي الفاتورة: {selectedOrder.total} ج.م</span>
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="p-3.5 sm:p-4 bg-white/95 backdrop-blur-md border-t border-slate-200 flex gap-2 shrink-0">
              {/* Accept button if not yet accepted */}
              {selectedOrder.status !== 'COMPLETED' && !selectedOrder.driverPickedUpAt && !selectedOrder.isDriverAccepted && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleAccept(selectedOrder.id);
                      setSelectedOrder({ ...selectedOrder, isDriverAccepted: true });
                    }}
                    className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>قبول الطلب والتوجه للمطعم</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleReject(selectedOrder);
                    }}
                    className="px-4 py-3.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-2xl font-bold text-xs"
                  >
                    اعتذار
                  </button>
                </>
              )}

              {/* Pickup button if already accepted */}
              {selectedOrder.status !== 'COMPLETED' && !selectedOrder.driverPickedUpAt && selectedOrder.isDriverAccepted && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handlePickup(selectedOrder);
                    }}
                    className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Truck className="w-4 h-4" />
                    <span>تأكيد الاستلام وبدء التوصيل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleReject(selectedOrder);
                    }}
                    className="px-4 py-3.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-2xl font-bold text-xs"
                    title="الاعتذار عن الطلب وإعادته للمطعم"
                  >
                    اعتذار
                  </button>
                </>
              )}

              {/* Deliver button with PIN */}
              {selectedOrder.status !== 'COMPLETED' && selectedOrder.driverPickedUpAt && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveringOrder(selectedOrder);
                      setSelectedOrder(null);
                    }}
                    className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>تأكيد التسليم للعميل (PIN)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReturningOrder(selectedOrder);
                      setSelectedOrder(null);
                    }}
                    className="px-4 py-3.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-2xl font-bold text-xs flex items-center gap-1 shrink-0"
                    title="إرجاع الوجبة للمطعم وإلغاء مسؤوليته عنك"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>إرجاع للفرع</span>
                  </button>
                </>
              )}

              {/* Close button for completed or cancelled orders */}
              {(selectedOrder.status === 'COMPLETED' || selectedOrder.status === 'REJECTED' || selectedOrder.status === 'CANCELLED') && (
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs transition-colors"
                >
                  إغلاق النافذة
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation / Alert Dialog */}
      {driverConfirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-4 animate-scaleUp border border-slate-100 overscroll-contain">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                driverConfirmDialog.isDanger 
                  ? 'bg-rose-50 text-rose-600 border border-rose-200' 
                  : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
              }`}>
                {driverConfirmDialog.isDanger ? <AlertCircle className="w-6 h-6" /> : <Store className="w-6 h-6" />}
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-sm">
                  {driverConfirmDialog.title}
                </h3>
                <span className="text-[10px] text-slate-400 font-bold block">
                  تطبيق كابتن التوصيل
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-line">
              {driverConfirmDialog.message}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDriverConfirmDialog(null)}
                className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors"
              >
                {driverConfirmDialog.cancelText || 'تراجع'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = driverConfirmDialog.onConfirm;
                  setDriverConfirmDialog(null);
                  action();
                }}
                className={`py-2.5 text-white rounded-xl font-black text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                  driverConfirmDialog.isDanger
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                }`}
              >
                <span>{driverConfirmDialog.confirmText || 'تأكيد'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-11/12 max-w-sm" dir="rtl">
          <div className={`p-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-black border ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : toast.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-slate-900 text-white border-slate-800'
          }`}>
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle className="w-4 h-4 shrink-0" />}
            <span className="flex-1">{toast.message}</span>
            <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Driver Exit Confirmation Dialog */}
      {showDriverExitDialog && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-scaleUp text-center overscroll-contain">
            <div className="w-14 h-14 bg-rose-500/15 text-rose-400 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <LogOut className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-black text-white text-base">
                الخروج من تطبيق الكابتن
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                هل تريد إنهاء وردية التوصيل وتسجيل الخروج من التطبيق؟
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDriverExitDialog(false)}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs transition-colors border border-slate-700/60"
              >
                البقاء في الخدمة
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDriverExitDialog(false);
                  handleLogout();
                }}
                className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs shadow-md shadow-rose-600/20 transition-all active:scale-95"
              >
                إنهاء وخروج
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
