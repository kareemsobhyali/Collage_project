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

export const CheckoutDeliveryAndAddressSection: React.FC<any> = ({
  cart,
  branch,
  onClose,
  orderType,
  setOrderType,
  isScheduled,
  setIsScheduled,
  scheduledTime,
  setScheduledTime,
  isBranchClosedByHours,
  isBranchFullyClosed,
  isBranchOffline,
  isBranchClosed,
  scheduledTimePresets,
  isScheduledTimeValid,
  addressText,
  setAddressText,
  addressTitle,
  setAddressTitle,
  selectedAddressId,
  setSelectedAddressId,
  isWritingNewAddress,
  setIsWritingNewAddress,
  streetArea,
  setStreetArea,
  setUserEditedStreet,
  buildingNo,
  setBuildingNo,
  floorNo,
  setFloorNo,
  apartmentNo,
  setApartmentNo,
  landmarkNote,
  setLandmarkNote,
  selectedLandmarkChips,
  saveLabelPreset,
  setSaveLabelPreset,
  customSaveLabel,
  setCustomSaveLabel,
  setIsMapPickerOpen,
  savedAddresses,
  deletingAddressId,
  saveAddressToProfile,
  setSaveAddressToProfile,
  detectingGps,
  capturedCoords,
  setCapturedCoords,
  detectedPlaceLabel,
  gpsStatusMessage,
  error,
  setError,
  composedNewAddressDetails,
  isUsingSavedAddress,
  deliveryZoneCheck,
  isOutOfDeliveryZone,
  acquireGpsLocation,
  handleDeleteSavedAddress,
  hasZones,
  setIsZoneModalOpen,
  autoDetectedZoneName,
  selectedZone,
  isZoneSelectionMissing,
  subtotal,
  freeDeliveryTimeActive,
  freeDeliveryThreshold,
  dealsConditionMet,
  remainingForFreeDelivery,
  isFreeDeliveryApplied,
  baseDeliveryFee,
  deliveryFee,
  currentAddressCoords,
  handleToggleAddressChip,
}) => {
  return (
    <>
              {/* ملخص مصغر للأصناف عند فتح شاشة الطلب دون إظهار تفاصيل الأصناف بالكامل */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-base shrink-0">
                    🛍️
                  </div>
                  <div className="min-w-0">
                    <span className="font-black text-xs sm:text-sm text-slate-900 block truncate">
                      {cart.reduce((acc: any, i: any) => acc + i.quantity, 0)} أصناف في السلة
                    </span>
                    <span className="text-[11px] text-indigo-700 font-bold font-mono block">
                      المجموع الفرعي: {subtotal} ج.م
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200/70 transition-all active:scale-95 shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>تعديل السلة</span>
                </button>
              </div>

              {/* 2. طريقة وتوقيت الاستلام */}
          <section className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-black text-[11px] flex items-center justify-center">
                  2
                </span>
                <h4 className="text-xs font-black text-slate-800">طريقة وتوقيت الاستلام</h4>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isBranchOffline
                    ? 'bg-slate-800 text-rose-300 border border-slate-700'
                    : isBranchClosed
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isBranchOffline
                  ? 'غير متصل (مغلق)'
                  : isBranchFullyClosed
                  ? 'الفرع مغلق حالياً'
                  : isBranchClosedByHours
                  ? 'خارج مواعيد العمل'
                  : isBranchClosed
                  ? 'الفرع مغلق حالياً'
                  : 'متاح الآن'}
              </span>
            </div>

            {isBranchOffline && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs text-rose-850 font-bold">
                <PowerOff className="w-4 h-4 text-rose-600 shrink-0" />
                <span>سيستم استقبال الطلبات لدى المطعم غير متصل بالإنترنت حالياً (مغلق مؤقتاً). لا يمكن استقبال طلبات جديدة الآن.</span>
              </div>
            )}

            {/* توصيل أو استلام من الفرع */}
            <div className="grid grid-cols-2 gap-2">
              {branch.allowDelivery && (
                <button
                  type="button"
                  onClick={() => setOrderType('DELIVERY')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex items-center gap-2.5 ${
                    orderType === 'DELIVERY'
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-black shadow-2xs ring-2 ring-indigo-500/20'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      orderType === 'DELIVERY'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                  </div>
                  <div className="text-right min-w-0">
                    <span className="text-xs block truncate">توصيل لمكانك</span>
                    <span className="text-[10px] text-slate-500 block truncate">
                      {isFreeDeliveryApplied ? (
                        <span className="text-emerald-600 font-bold">توصيل مجاني ✨</span>
                      ) : (
                        hasZones ? 'حسب المنطقة' : `الرسوم: ${branch.deliveryFee || 0} ج.م`
                      )}
                    </span>
                  </div>
                </button>
              )}

              {branch.allowPickup && (
                <button
                  type="button"
                  onClick={() => setOrderType('PICKUP')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex items-center gap-2.5 ${
                    orderType === 'PICKUP'
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-black shadow-2xs ring-2 ring-indigo-500/20'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      orderType === 'PICKUP'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div className="text-right min-w-0">
                    <span className="text-xs block truncate">استلام من الفرع</span>
                    <span className="text-[10px] text-emerald-600 font-bold block truncate">
                      بدون رسوم توصيل
                    </span>
                  </div>
                </button>
              )}
            </div>

            {/* بطاقة التوصيل المجاني التفاعلية والتحفيزية */}
            {orderType === 'DELIVERY' && branch?.freeDeliveryEnabled && freeDeliveryTimeActive && (
              <div>
                {isFreeDeliveryApplied ? (
                  <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50/50 border border-emerald-300 shadow-2xs animate-fadeIn flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs text-lg">
                        🎉
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-black text-emerald-950 block">
                          مبروك! حصلت على توصيل مجاني 🎁
                        </span>
                        <p className="text-[11px] text-emerald-800 font-medium leading-tight mt-0.5">
                          تم إلغاء رسوم التوصيل بالكامل لتجاوز طلبك الحد الأدنى ({freeDeliveryThreshold} ج.م)
                        </p>
                      </div>
                    </div>
                    {baseDeliveryFee > 0 && (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-100/90 text-emerald-900 border border-emerald-300/80 text-[10px] sm:text-xs font-black shrink-0 whitespace-nowrap shadow-2xs">
                        وفرت {baseDeliveryFee} ج.م
                      </span>
                    )}
                  </div>
                ) : !dealsConditionMet ? (
                  <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                    <span className="text-base shrink-0">⚠️</span>
                    <span className="text-[11px] font-bold">
                      التوصيل المجاني لا يسري على طلبات قسم العروض حسب سياسة المطعم.
                    </span>
                  </div>
                ) : (
                  <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white border border-amber-300 shadow-2xs space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">🚀</span>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-black text-amber-950 block">
                            زود <span className="text-indigo-700 underline font-black">{remainingForFreeDelivery} ج.م</span> فقط واحصل على توصيل مجاني! 🎁
                          </span>
                          <span className="text-[10px] text-slate-500 block leading-tight">
                            الحد الأدنى لقيمة الأصناف {freeDeliveryThreshold} ج.م (أصنافك الحالية: {subtotal} ج.م)
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black transition-all shrink-0 whitespace-nowrap shadow-xs active:scale-95"
                      >
                        + إضافة أصناف
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="w-full bg-amber-100/80 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-amber-500 to-indigo-600 h-full rounded-full transition-all duration-500 ease-out"
                          style={{
                            width: `${Math.min(100, Math.max(8, Math.round((subtotal / freeDeliveryThreshold) * 100)))}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold px-0.5">
                        <span>{subtotal} ج.م</span>
                        <span className="text-indigo-600 font-black">{freeDeliveryThreshold} ج.م (توصيل مجاني 🚚)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* فوري أم حجز لوقت لاحق */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <button
                type="button"
                disabled={isBranchClosed}
                onClick={() => setIsScheduled(false)}
                className={`py-2 px-3 rounded-xl border text-center transition-all flex items-center justify-center gap-1.5 ${
                  isBranchClosed
                    ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                    : !isScheduled
                    ? 'border-indigo-600 bg-indigo-600 text-white font-black shadow-2xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 font-bold'
                }`}
              >
                <span className="text-xs">⚡ طلب فوري (الآن)</span>
              </button>

              <button
                type="button"
                disabled={isBranchFullyClosed}
                onClick={() => {
                  if (isBranchFullyClosed) return;
                  setIsScheduled(true);
                }}
                className={`py-2 px-3 rounded-xl border text-center transition-all flex items-center justify-center gap-1.5 ${
                  isBranchFullyClosed
                    ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                    : isScheduled
                    ? 'border-indigo-600 bg-indigo-600 text-white font-black shadow-2xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 font-bold'
                }`}
              >
                <span className="text-xs">🕒 حجز لوقت لاحق</span>
              </button>
            </div>

            {isScheduled && (
              <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-2.5 animate-fadeIn">
                <span className="text-[11px] font-bold text-slate-700 block">
                  اختر وقت الاستلام المطلوب (حجز مسبق):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {scheduledTimePresets.map((t: any) => (
                    <button
                      key={t.val}
                      type="button"
                      onClick={() => setScheduledTime(t.val)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        scheduledTime === t.val
                          ? 'bg-indigo-600 text-white shadow-xs font-black'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[10px] text-slate-500 font-bold shrink-0">أو حدد وقتاً مخصصاً:</span>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                {!isScheduledTimeValid && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2 animate-fadeIn">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      ⚠️ المطعم غير متاح في هذا التوقيت ({scheduledTime}). مواعيد العمل الرسمية: من{' '}
                      <strong>{branch.openingTime || '08:00'}</strong> إلى <strong>{branch.closingTime || '22:00'}</strong>. يرجى اختيار موعد آخر.
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 3. موقع وعنوان التوصيل المطور (واضح وسهل بدون تكرار) */}
          {orderType === 'DELIVERY' && (
            <section className="bg-white p-3.5 sm:p-4 rounded-2xl border-2 border-indigo-100 shadow-2xs space-y-3.5">
              {/* رأس القسم */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-black text-[11px] flex items-center justify-center shrink-0">
                    3
                  </span>
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    عنوان وموقع التوصيل *
                  </h4>
                </div>
                {currentAddressCoords ? (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>الموقع محدد</span>
                    <Check className="w-3 h-3 text-emerald-600 inline -mr-0.5" />
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0">
                    يرجى تحديد الموقع
                  </span>
                )}
              </div>

              {/* اختيار منطقة التوصيل إن كان الفرع يعتمد Zones */}
              {hasZones && (
                <div className="space-y-1.5 pb-2.5 border-b border-slate-100">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    <span>منطقة التوصيل لحساب الرسوم:</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setIsZoneModalOpen(true)}
                    className={`w-full border rounded-xl px-3.5 py-2.5 text-right flex items-center justify-between transition-all cursor-pointer shadow-2xs group ${
                      isZoneSelectionMissing
                        ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-300'
                        : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200 focus:border-indigo-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`text-xs sm:text-sm font-bold truncate ${isZoneSelectionMissing ? 'text-amber-900 font-black' : 'text-slate-900'}`}>
                        {selectedZone ? cleanZoneName(selectedZone.name) : '⚠️ -- برجاء اختيار المنطقة * --'}
                      </span>
                      {selectedZone && (
                        <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md shrink-0">
                          (+{selectedZone.fee} ج.م)
                        </span>
                      )}
                    </div>
                    <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0" />
                  </button>

                  {autoDetectedZoneName && (
                    <div className="text-[10px] text-emerald-800 font-bold flex items-center gap-1.5 bg-emerald-50/80 border border-emerald-200/80 px-2.5 py-1.5 rounded-xl animate-fadeIn">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span>تم اختيار منطقة ({autoDetectedZoneName}) تلقائياً حسب موقعك</span>
                    </div>
                  )}
                </div>
              )}

              {/* تحذير في حال كان موقع العميل خارج نطاق التوصيل للمطعم */}
              {isOutOfDeliveryZone && (
                <div className="p-3 bg-rose-50 border-2 border-rose-200 rounded-2xl flex items-start gap-2.5 text-rose-800 text-xs font-bold animate-fadeIn">
                  <MapPinOff className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-rose-700">موقعك خارج نطاق التوصيل لهذا المطعم 📍</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-200/70 text-rose-900">
                        المسافة: {deliveryZoneCheck.distKm.toFixed(1)} كم / أقصى نطاق: {deliveryZoneCheck.radiusKm} كم
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-600 font-normal mt-0.5 leading-relaxed">
                      يمكنك تعديل موقع التوصيل من الخريطة أو التبديل إلى "استلام من الفرع".
                    </p>
                  </div>
                </div>
              )}

              {/* أزرار اختيار العناوين المحفوظة أو إضافة عنوان جديد */}
              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-slate-700">
                      اختر من عناوينك المحفوظة:
                    </span>
                    {!isWritingNewAddress ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(null);
                          setIsWritingNewAddress(true);
                          if (!streetArea.trim() && detectedPlaceLabel) {
                            setStreetArea(detectedPlaceLabel);
                          } else if (!capturedCoords) {
                            acquireGpsLocation({ silent: false, overwriteWrittenText: true });
                          }
                        }}
                        className="text-[11px] font-black text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>عنوان جديد</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const firstSaved = savedAddresses[0];
                          if (firstSaved) {
                            setIsWritingNewAddress(false);
                            setSelectedAddressId(firstSaved.id);
                            setAddressTitle(firstSaved.title);
                            const savedCoords = extractCoordinatesFromAddress(firstSaved.details);
                            if (savedCoords) setCapturedCoords(savedCoords);
                            setAddressText(firstSaved.details);
                          }
                        }}
                        className="text-[11px] font-bold text-slate-600 hover:text-indigo-700 underline cursor-pointer"
                      >
                        الرجوع للعناوين المحفوظة
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {savedAddresses.map((addr: any) => {
                      const isSelected = !isWritingNewAddress && selectedAddressId === addr.id;
                      const hasGpsTag = Boolean(extractCoordinatesFromAddress(addr.details));

                      return (
                        <div
                          key={addr.id}
                          onClick={() => {
                            setIsWritingNewAddress(false);
                            setSelectedAddressId(addr.id);
                            setAddressTitle(addr.title);
                            const savedCoords = extractCoordinatesFromAddress(addr.details);
                            if (savedCoords) {
                              setCapturedCoords(savedCoords);
                              setAddressText(addr.details);
                            } else if (capturedCoords) {
                              setAddressText(
                                formatAddressWithCoordinates(
                                  addr.details,
                                  capturedCoords.lat,
                                  capturedCoords.lng
                                )
                              );
                            } else {
                              setAddressText(addr.details);
                              acquireGpsLocation({ silent: true, overwriteWrittenText: false });
                            }
                          }}
                          className={`p-2.5 rounded-2xl text-right border transition-all cursor-pointer flex items-start justify-between gap-2 text-xs ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm ring-2 ring-indigo-200'
                              : 'bg-slate-50/90 text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <MapPin
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected ? 'text-amber-300' : 'text-indigo-600'
                                }`}
                              />
                              <span className="font-black text-xs truncate">{addr.title}</span>
                              {hasGpsTag && (
                                <span
                                  className={`text-[9px] px-1.5 py-0.5 rounded font-black shrink-0 ${
                                    isSelected
                                      ? 'bg-emerald-400/30 text-white'
                                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}
                                >
                                  خريطة ✓
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-[11px] truncate ${
                                isSelected ? 'text-indigo-100' : 'text-slate-500'
                              }`}
                            >
                              {getDisplayAddress(addr.details, addr.title || 'العنوان المسجل')}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={deletingAddressId === addr.id}
                            onClick={(e) => handleDeleteSavedAddress(e, addr.id)}
                            className={`p-1 rounded-lg transition-colors shrink-0 ${
                              isSelected
                                ? 'text-indigo-200 hover:text-white hover:bg-white/15'
                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                            }`}
                            title="حذف هذا العنوان المحفوظ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* الحالة (أ): عند اختيار عنوان محفوظ جاهز — بطاقة ملخص نظيفة وواضحة بدون حقول مكررة مربكة */}
              {isUsingSavedAddress ? (
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2.5 animate-fadeIn">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-black text-emerald-800">
                          سيتم التوصيل إلى ({addressTitle || 'عنوانك المحفوظ'}):
                        </div>
                        <p className="text-xs font-bold text-slate-800 leading-relaxed mt-0.5 break-words">
                          {getDisplayAddress(addressText, addressTitle || 'العنوان المختار')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-200/70">
                    <button
                      type="button"
                      onClick={() => setIsMapPickerOpen(true)}
                      className="flex-1 min-w-[130px] py-1.5 px-2.5 rounded-xl bg-white hover:bg-emerald-100/70 text-emerald-900 border border-emerald-300 text-[11px] font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MapIcon className="w-3.5 h-3.5 text-emerald-700" />
                      <span>تعديل الدبوس من الخريطة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(null);
                        setIsWritingNewAddress(true);
                        if (!streetArea.trim() && detectedPlaceLabel) {
                          setStreetArea(detectedPlaceLabel);
                        }
                      }}
                      className="py-1.5 px-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>عنوان آخر</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* الحالة (ب): إدخال عنوان توصيل جديد — خطوتان واضحتان بدون أي تكرار */
                <div className="space-y-3 animate-fadeIn">
                  {/* الخطوة 1: بطاقة تحديد الموقع الجغرافي (GPS أو اختيار من الخريطة التفاعلية) */}
                  <div
                    className={`p-3 rounded-2xl border transition-all space-y-2.5 ${
                      currentAddressCoords
                        ? 'bg-emerald-50/75 border-emerald-200'
                        : 'bg-amber-50/85 border-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          currentAddressCoords
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        <Navigation
                          className={`w-4 h-4 ${detectingGps ? 'animate-spin' : ''}`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-slate-900 leading-tight">
                          {detectingGps
                            ? 'جاري تحديد موقعك الحالي...'
                            : currentAddressCoords
                            ? 'تم تحديد موقعك على الخريطة بنجاح ✓'
                            : 'خطوة 1: حدد موقعك على الخريطة للكابتن'}
                        </div>
                        <div className="text-[11px] text-slate-600 font-bold leading-snug mt-0.5 truncate">
                          {currentAddressCoords
                            ? detectedPlaceLabel
                              ? `📍 بالقرب من: ${detectedPlaceLabel}`
                              : gpsStatusMessage || 'تم ربط إحداثيات التوصيل بدقة'
                            : 'اختر موقعك الحالي بالـ GPS أو حدد الدبوس من الخريطة'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={detectingGps}
                        onClick={() => {
                          setUserEditedStreet(false);
                          acquireGpsLocation({ silent: false, overwriteWrittenText: true });
                        }}
                        className={`py-2 px-2.5 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer ${
                          currentAddressCoords
                            ? 'bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <Crosshair className={`w-3.5 h-3.5 shrink-0 ${detectingGps ? 'animate-spin' : ''}`} />
                        <span>{detectingGps ? 'جاري التحديد...' : 'موقعي الحالي'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsMapPickerOpen(true)}
                        className="py-2 px-2.5 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs active:scale-95 cursor-pointer"
                      >
                        <MapIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>اختيار من الخريطة</span>
                      </button>
                    </div>
                  </div>

                  {/* الخطوة 2: تفاصيل المكان مقسمة بوضوح وسهولة تامة بدون تكرار */}
                  <div className="space-y-2.5 bg-slate-50/70 p-3 rounded-2xl border border-slate-200/80">
                    {/* اسم الشارع أو المنطقة (خانة واحدة واضحة مع زر مسح سريع) */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-black text-slate-800">
                          الشارع / المنطقة <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-bold">
                          يمكنك تعديله بحرية
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="مثال: الشيخ زايد، المجاورة 3، شارع النزهة..."
                          value={streetArea}
                          onFocus={() => {
                            if (!capturedCoords && !detectingGps) {
                              acquireGpsLocation({ silent: true, overwriteWrittenText: false });
                            }
                          }}
                          onChange={(e) => {
                            setStreetArea(e.target.value);
                            setUserEditedStreet(true);
                            if (error) setError(null);
                          }}
                          className="w-full pr-3 pl-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          required
                        />
                        {streetArea && (
                          <button
                            type="button"
                            onClick={() => {
                              setStreetArea('');
                              setUserEditedStreet(true);
                            }}
                            className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors"
                            title="مسح النص لكتابة اسم شارع آخر"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* خانات العمارة - الدور - الشقة (جنباً إلى جنب لتسهيل الإدخال في ثانية) */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">
                          العمارة / المبنى
                        </label>
                        <input
                          type="text"
                          placeholder="مثال: 12"
                          value={buildingNo}
                          onChange={(e) => setBuildingNo(e.target.value)}
                          className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">
                          الدور
                        </label>
                        <input
                          type="text"
                          placeholder="مثال: 3"
                          value={floorNo}
                          onChange={(e) => setFloorNo(e.target.value)}
                          className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-1">
                          الشقة / الغرفة
                        </label>
                        <input
                          type="text"
                          placeholder="مثال: 5"
                          value={apartmentNo}
                          onChange={(e) => setApartmentNo(e.target.value)}
                          className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>
                    </div>

                    {/* علامة مميزة أو توجيه للكابتن */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        علامة مميزة للكابتن (اختياري)
                      </label>
                      <input
                        type="text"
                        placeholder="مثال: أمام صيدلية، البوابة الجانبية، عمارة سوبر ماركت..."
                        value={landmarkNote}
                        onChange={(e) => setLandmarkNote(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />

                      {/* اختصارات سريعة قابلة للتحديد والإلغاء بلمسة واحدة */}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {ADDRESS_QUICK_CHIPS.map((chip) => {
                          const isChipActive = selectedLandmarkChips.includes(chip);
                          return (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => handleToggleAddressChip(chip)}
                              className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                isChipActive
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                  : 'bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border-slate-200'
                              }`}
                            >
                              {isChipActive ? <Check className="w-2.5 h-2.5" /> : <span>+</span>}
                              <span>{chip}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* معاينة مريحة لما سيصل للكابتن */}
                    {composedNewAddressDetails.trim() && (
                      <div className="p-2 bg-indigo-50/70 border border-indigo-100 rounded-xl text-[11px] text-indigo-950 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="font-black text-indigo-700">العنوان للكابتن: </span>
                          <span className="font-bold break-words">{composedNewAddressDetails}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* حفظ العنوان في الحساب مع تسمية سريعة (المنزل / السكن / العمل / الجامعة) */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={saveAddressToProfile}
                        onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                      />
                      <span className="font-bold">حفظ هذا العنوان في عناويني لطلباتك القادمة</span>
                    </label>

                    {saveAddressToProfile && (
                      <div className="pr-6 space-y-2 animate-fadeIn">
                        <div className="flex flex-wrap gap-1.5">
                          {SAVE_ADDRESS_PRESETS.map((preset) => {
                            const active = saveLabelPreset === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => setSaveLabelPreset(preset.id)}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-black border transition-all cursor-pointer flex items-center gap-1 ${
                                  active
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                                }`}
                              >
                                <span>{preset.emoji}</span>
                                <span>{preset.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        {saveLabelPreset === 'أخرى' && (
                          <input
                            type="text"
                            placeholder="اكتب اسماً مميزاً للعنوان (مثال: بيت جدي، النادي...)"
                            value={customSaveLabel}
                            onChange={(e) => setCustomSaveLabel(e.target.value)}
                            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}
    </>
  );
};
