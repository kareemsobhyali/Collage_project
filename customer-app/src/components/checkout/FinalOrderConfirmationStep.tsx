import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  X,
  Trash2,
  Truck,
  ShoppingBag,
  MapPin,
  Phone,
  User,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Tag,
  Upload,
  Image as ImageIcon,
  Check,
  RotateCw,
  Plus,
  Minus,
  Clock,
  Wallet,
  Gift,
  Navigation,
  Copy,
  Crosshair,
  MapPinOff,
  ChevronDown,
  PowerOff,
  Map as MapIcon,
  Home,
  Building2,
  Briefcase,
  GraduationCap,
  Pencil,
  Sparkles,
  Search,
} from 'lucide-react';
import { api, getFullImageUrl, isBranchOpenByHours, sanitizePromoCodeValue } from '../../services/api';
import { LocationPickerModal, type LocationPickerResult } from '../LocationPickerModal';
import { requestPushPermission } from '../../services/notifications';
import {
  formatAddressWithCoordinates,
  cleanAddressText,
  getDisplayAddress,
  getNearestLocationName,
  extractCoordinatesFromAddress,
  getStoredClientCoords,
  isBranchInDeliveryZone,
  cleanZoneName,
  extractZoneGeo,
  calculateDistanceMeters,
  isCustomerWithinZoneGeo,
  formatDistance,
} from '../../services/campusLocations';
import {
  formatWorkingDaysArabic,
  formatTime12Arabic,
  ADDRESS_QUICK_CHIPS,
  SAVE_ADDRESS_PRESETS,
  ORDER_NOTE_CHIPS,
  checkIsTimeInBranchHours,
  checkIsFreeDeliveryValid,
} from './checkoutUtils';

export const FinalOrderConfirmationStep: React.FC<any> = ({
  cart,
  branch,
  user,
  orderType,
  isScheduled,
  scheduledTime,
  paymentMethod,
  addressText,
  customerPhone,
  notes,
  setCheckoutStep,
  countdownSeconds,
  countdownTimerRef,
  composedNewAddressDetails,
  isUsingSavedAddress,
  appliedPromo,
  subtotal,
  deliveryFee,
  discount,
  walletDiscount,
  total,
  isBranchCashback,
  branchCashbackPct,
  pointsToEarn,
  isPointsFeatureEnabled = false,
  isCustomZone = false,
  deliveryZoneName,
}) => {
  return (
    <>
        <div className="space-y-4 animate-fadeIn">
          {/* A. بطاقة العداد التنازلي التفاعلية (Countdown Hero Card) */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white shadow-xl space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-2xl shrink-0 shadow-inner">
                  ⏱️
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm sm:text-base leading-snug">
                    تأكيد الطلب التلقائي
                  </h3>
                  <p className="text-[11px] text-white/85 mt-0.5 leading-relaxed">
                    راجع تفاصيل طلبك بالأسفل، سيتم إرسال الطلب تلقائياً بعد انتهاء الوقت أو يمكنك التأكيد فوراً!
                  </p>
                </div>
              </div>

              {/* العداد الرقمي المباشر */}
              <div className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-white text-indigo-700 shadow-md shrink-0">
                <span className="font-mono text-2xl font-black leading-none">{countdownSeconds}</span>
                <span className="text-[9px] font-bold text-indigo-500 mt-0.5">ثواني</span>
              </div>
            </div>

            {/* شريط التقدم الزمني المتحرك */}
            <div className="w-full bg-white/25 rounded-full h-2 overflow-hidden p-0.5">
              <div
                className="bg-emerald-400 h-full rounded-full transition-all duration-1000 ease-linear shadow-xs"
                style={{ width: `${Math.max(0, Math.min(100, (countdownSeconds / 8) * 100))}%` }}
              />
            </div>
          </div>

          {/* B. تفاصيل الأصناف المطلوبة بالكامل */}
          <section className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black text-xs shrink-0">
                  🍔
                </div>
                <h4 className="text-xs sm:text-sm font-black text-slate-900">
                  تفاصيل الأصناف المطلوبة ({cart.length})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
                  setCheckoutStep('DETAILS');
                }}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-xl flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>تعديل</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {cart.map((item: any, idx: any) => (
                <div key={idx} className="py-2.5 first:pt-1 last:pb-0 text-xs space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap font-black text-slate-900">
                        <span className="font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded-md font-bold text-[11px]">
                          {item.quantity}×
                        </span>
                        <span>{item.itemName}</span>
                        {item.sizeName && (
                          <span className="text-[10px] bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded-md font-bold">
                            {item.sizeName}
                          </span>
                        )}
                      </div>

                      {item.selectedModifiers?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.selectedModifiers.map((m: any, mIdx: number) => (
                            <span
                              key={mIdx}
                              className="text-[10px] bg-slate-50 text-slate-600 border border-slate-200/70 px-1.5 py-0.5 rounded-md"
                            >
                              + {m.optionName} ({m.price} ج.م)
                            </span>
                          ))}
                        </div>
                      )}

                      {item.notes && (
                        <div className="mt-1 text-[11px] text-amber-900 bg-amber-50/80 px-2.5 py-1 rounded-xl border border-amber-200/70 font-medium inline-block">
                          📝 ملاحظة: {item.notes}
                        </div>
                      )}
                    </div>

                    <span className="font-black text-slate-900 min-w-[55px] text-left font-mono text-xs sm:text-sm">
                      {item.totalPrice} ج.م
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* C. بيانات الاستلام والعنوان والدفع */}
          <section className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <span>📍</span>
              <span>بيانات الاستلام والتوصيل</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 block">طريقة الاستلام</span>
                <span className="font-black text-slate-900 flex items-center gap-1.5">
                  {orderType === 'DELIVERY' ? (
                    <>
                      <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>توصيل دليفري للعنوان</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>استلام مباشر من فرع ({branch.name})</span>
                    </>
                  )}
                </span>
                {isScheduled && scheduledTime && (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md inline-block mt-1">
                    ⏰ حجز مسبق: {scheduledTime}
                  </span>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 block">طريقة الدفع</span>
                <span className="font-black text-slate-900">
                  {paymentMethod === 'CASH' && '💵 نقداً عند الاستلام'}
                  {paymentMethod === 'INSTAPAY' && '⚡ تحويل إنستاباي'}
                  {paymentMethod === 'VODAFONE_CASH' && '📱 تحويل فودافون كاش'}
                  {paymentMethod === 'ONLINE_CARD' && '💳 بطاقة بنكية (فيزا / ماستركارد)'}
                </span>
              </div>
            </div>

            {orderType === 'DELIVERY' && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs">
                <span className="text-[10px] font-bold text-slate-500 block">عنوان التوصيل المعتمد</span>
                <p className="font-bold text-slate-800 leading-relaxed">
                  {cleanAddressText(isUsingSavedAddress ? addressText : composedNewAddressDetails) || 'الموقع المحدد'}
                </p>
                <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500">
                  <Phone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="font-mono font-bold">{user?.phone || customerPhone}</span>
                </div>
              </div>
            )}

            {notes.trim() && (
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70 text-xs space-y-1">
                <span className="text-[10px] font-bold text-amber-700 block">ملاحظاتك للمطعم أو الكابتن</span>
                <p className="text-amber-900 font-bold">{notes.trim()}</p>
              </div>
            )}
          </section>

          {/* D. ملخص الفاتورة النهائي */}
          <section className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs space-y-2.5 text-xs">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <span>🧾</span>
              <span>ملخص الفاتورة والحساب</span>
            </h4>
            <div className="space-y-1.5 text-slate-600">
              <div className="flex justify-between">
                <span>المجموع الفرعي للأصناف:</span>
                <span className="font-bold font-mono text-slate-900">{subtotal} ج.م</span>
              </div>
              {orderType === 'DELIVERY' && (
                <div className="flex justify-between items-center">
                  <span>رسوم التوصيل{deliveryZoneName ? ` (${deliveryZoneName})` : ''}:</span>
                  {isCustomZone ? (
                    <span className="font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 text-[11px]">
                      تُحدد من الفرع ⏳
                    </span>
                  ) : (
                    <span className="font-bold font-mono text-slate-900">
                      {deliveryFee > 0 ? `${deliveryFee} ج.م` : 'مجاناً ✨'}
                    </span>
                  )}
                </div>
              )}
              {appliedPromo && discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>خصم الكوبون ({appliedPromo.code}):</span>
                  <span className="font-mono">-{discount} ج.م</span>
                </div>
              )}
              {walletDiscount > 0 && (
                <div className="flex justify-between text-indigo-600 font-bold">
                  <span>خصم المحفظة:</span>
                  <span className="font-mono">-{walletDiscount} ج.م</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-slate-900 border-t border-slate-200 pt-2.5">
                <span>الإجمالي المطلوب سداده:</span>
                <span className="text-indigo-700 font-mono text-lg">{total} ج.م</span>
              </div>
              {isPointsFeatureEnabled && pointsToEarn > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-700 font-bold bg-amber-50 px-2.5 py-1.5 rounded-xl border border-amber-200/70 mt-2">
                  <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    ستكسب <strong>+{pointsToEarn} نقطة {isBranchCashback ? `كاش باك (${branchCashbackPct}%)` : 'ولاء'}</strong> في محفظتك فور إتمام الطلب!
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>
    </>
  );
};
