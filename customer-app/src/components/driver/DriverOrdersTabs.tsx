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


export const DriverOrdersTabs: React.FC<any> = ({
  loadingOrders,
  setSelectedOrder,
  showToast,
  isMuted,
  setIsMuted,
  driverTab,
  playAlertSound,
  activeOrders,
  finishedOrders,
}) => {
  return (
    <>
        {/* TAB 1: ACTIVE ORDERS */}
        {driverTab === 'ACTIVE' && (
          <>
            {loadingOrders ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <RotateCw className="w-6 h-6 mx-auto animate-spin mb-2" />
                <span>جاري تحديث بيانات الطلبات...</span>
              </div>
            ) : activeOrders.length === 0 ? (
              /* Enhanced Friendly Empty State with Radar pulse and Test sound button */
              <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-slate-200 text-slate-400 space-y-4 shadow-sm">
                <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-indigo-500/10 animate-ping" />
                  <span className="absolute inset-2 rounded-full bg-indigo-500/20 animate-pulse" />
                  <div className="relative w-14 h-14 bg-gradient-to-tr from-indigo-600 to-purple-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                    <Truck className="w-7 h-7" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-black text-slate-800 text-base">في انتظار إسناد طلبات جديدة 🛵</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    أنت متصل بالخدمة وجاهز لاستقبال الطلبات. سيصلك إشعار صوتي فوري بمجرد إسناد أي أوردر جديد لك من المطاعم.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isMuted) setIsMuted(false);
                      playAlertSound();
                      showToast('تم تجربة نغمة الرنين بنجاح 🔔', 'success');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-black transition-colors"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-600" />
                    <span>تجربة نغمة التنبيه الآن</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeOrders.map((order: any) => {
                  const isPickedUp = Boolean(order.driverPickedUpAt);
                  const isReady = order.status === 'READY';

                  return (
                    <div
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className={`bg-white rounded-2xl border p-3.5 shadow-xs hover:shadow-md transition-all cursor-pointer hover:border-indigo-400 active:scale-[0.99] flex flex-col justify-between gap-2.5 ${
                        isPickedUp
                          ? 'border-indigo-300 ring-2 ring-indigo-100 bg-gradient-to-b from-indigo-50/25 to-white'
                          : isReady
                            ? 'border-emerald-300 ring-2 ring-emerald-100 bg-gradient-to-b from-emerald-50/30 to-white'
                            : !order.isDriverAccepted
                              ? 'border-amber-300 ring-2 ring-amber-100 bg-gradient-to-b from-amber-50/25 to-white'
                              : 'border-slate-200'
                      }`}
                    >
                      {/* السطر الأول: رقم الأوردر وشارة الحالة */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-black text-base text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-xl border border-slate-200 shadow-2xs">
                          #{order.orderNumber}
                        </span>

                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                          isPickedUp
                            ? 'bg-purple-600 text-white shadow-xs'
                            : !order.isDriverAccepted
                              ? 'bg-amber-500 text-white animate-pulse'
                              : isReady
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-indigo-600 text-white'
                        }`}>
                          {isPickedUp
                            ? '🛵 جاري التوصيل'
                            : !order.isDriverAccepted
                              ? '⚡ بانتظار قبولك'
                              : isReady
                                ? '✅ جاهز للاستلام'
                                : '👍 تم القبول'}
                        </span>
                      </div>

                      {/* السطر الثاني: اسم المطعم واسم العميل */}
                      <div className="space-y-1.5 pt-0.5">
                        <div className="flex items-center gap-2 text-xs font-black text-slate-800 truncate">
                          <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-xs shrink-0">
                            🏪
                          </span>
                          <span className="truncate">{order.branch?.name || 'مطعم غير محدد'}</span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 truncate">
                          <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs shrink-0">
                            👤
                          </span>
                          <span className="truncate">{order.customerName || 'عميل'}</span>
                        </div>
                      </div>

                      {/* السطر الثالث: زر/تنبيه النقر لعرض تفاصيل الطلب والخريطة */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-indigo-600">
                        <span>عرض تفاصيل الطلب والخريطة</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: HISTORY (COMPLETED ORDERS TODAY) */}
        {driverTab === 'HISTORY' && (
          <div className="space-y-3">
            {finishedOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400 space-y-2">
                <CheckCircle className="w-12 h-12 mx-auto text-slate-300" />
                <h4 className="font-bold text-slate-700 text-sm">لا توجد طلبات مكتملة حتى الآن</h4>
                <p className="text-xs text-slate-400">الطلبات التي تقوم بتسليمها اليوم ستظهر هنا مع تفاصيل المبالغ</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {finishedOrders.map((order: any) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs hover:shadow-sm cursor-pointer space-y-2 hover:border-indigo-300 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-sm text-slate-900">#{order.orderNumber}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <CheckCheck className="w-3 h-3 text-emerald-600" />
                        <span>تم التسليم</span>
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 font-bold truncate">
                      🏪 {order.branch?.name || 'المطعم'}
                    </div>

                    <div className="text-[11px] text-slate-500 truncate">
                      👤 {order.customerName} {order.deliveryZoneName ? `• ${order.deliveryZoneName}` : ''}
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100 font-mono">
                      <span className="text-slate-500 font-sans text-[11px]">
                        {new Date(order.driverDeliveredAt || order.updatedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-black text-slate-900">
                        {order.total} ج.م {order.paymentMethod === 'CASH' ? '💵' : ((order.paymentMethod === 'VODAFONE_CASH' || order.paymentMethod === 'INSTAPAY') && !order.paymentProofUrl && !order.paymentSenderPhone) ? '📱' : '💳'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
    </>
  );
};
