import React from 'react';
import {
  X,
  Trash2,
  Truck,
  ShoppingBag,
  MapPin,
  AlertCircle,
  CheckCircle,
  Check,
  Navigation,
  Crosshair,
  MapPinOff,
  ChevronDown,
  PowerOff,
  Map as MapIcon,
  Pencil,
} from 'lucide-react';
import {
  getDisplayAddress,
  extractCoordinatesFromAddress,
  extractZoneFromAddress,
  cleanZoneName,
} from '../../services/campusLocations';
import { SAVE_ADDRESS_PRESETS } from './checkoutUtils';

export const CheckoutDeliveryAndAddressSection: React.FC<any> = ({
  branch,
  onClose,
  orderType,
  setOrderType,
  isScheduled,
  setIsScheduled,
  scheduledTime,
  setScheduledTime,
  isBranchFullyClosed,
  isBranchClosed,
  scheduledTimePresets,
  isScheduledTimeValid,
  addressText,
  addressTitle,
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
  detectedPlaceLabel,
  error,
  setError,
  isUsingSavedAddress,
  deliveryZoneCheck,
  isOutOfDeliveryZone,
  acquireGpsLocation,
  handleDeleteSavedAddress,
  handleSelectSavedAddress,
  hasZones,
  setIsZoneModalOpen,
  selectedZone,
  isCustomZone,
  customZoneName,
  isZoneSelectionMissing,
  freeDeliveryTimeActive,
  freeDeliveryThreshold,
  dealsConditionMet,
  remainingForFreeDelivery,
  isFreeDeliveryApplied,
  baseDeliveryFee,
  currentAddressCoords,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. طريقة وتوقيت الاستلام بشكل مبسط ومرتب */}
      <section className="space-y-2.5">
        {branch && isBranchClosed && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-[11px] text-rose-800 font-bold">
            <PowerOff className="w-4 h-4 text-rose-600 shrink-0" />
            <span>الفرع مغلق حالياً للطلبات الفورية — يمكنك اختيار الحجز لوقت لاحق إن أمكن.</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {branch.allowDelivery && (
            <button
              type="button"
              onClick={() => setOrderType('DELIVERY')}
              className={`p-2.5 rounded-xl border text-right transition-all flex items-center gap-2.5 cursor-pointer ${
                orderType === 'DELIVERY'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-black ring-2 ring-indigo-500/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  orderType === 'DELIVERY' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs block truncate">توصيل لمكانك</span>
                <span className="text-[10px] text-slate-500 block truncate">
                  {isFreeDeliveryApplied ? (
                    <span className="text-emerald-600 font-bold">توصيل مجاني ✨</span>
                  ) : hasZones ? (
                    'حسب المنطقة'
                  ) : (
                    `الرسوم: ${branch.deliveryFee || 0} ج.م`
                  )}
                </span>
              </div>
            </button>
          )}

          {branch.allowPickup && (
            <button
              type="button"
              onClick={() => setOrderType('PICKUP')}
              className={`p-2.5 rounded-xl border text-right transition-all flex items-center gap-2.5 cursor-pointer ${
                orderType === 'PICKUP'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-black ring-2 ring-indigo-500/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  orderType === 'PICKUP' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs block truncate">استلام من الفرع</span>
                <span className="text-[10px] text-emerald-600 font-bold block truncate">بدون رسوم توصيل</span>
              </div>
            </button>
          )}
        </div>

        {/* التوقيت: الآن أم لوقت لاحق */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isBranchClosed}
            onClick={() => setIsScheduled(false)}
            className={`py-2 px-3 rounded-xl border text-xs transition-all cursor-pointer ${
              isBranchClosed
                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                : !isScheduled
                ? 'border-indigo-600 bg-indigo-600 text-white font-black'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold'
            }`}
          >
            ⚡ طلب فوري (الآن)
          </button>

          <button
            type="button"
            disabled={isBranchFullyClosed}
            onClick={() => {
              if (!isBranchFullyClosed) setIsScheduled(true);
            }}
            className={`py-2 px-3 rounded-xl border text-xs transition-all cursor-pointer ${
              isBranchFullyClosed
                ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                : isScheduled
                ? 'border-indigo-600 bg-indigo-600 text-white font-black'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold'
            }`}
          >
            🕒 حجز لوقت لاحق
          </button>
        </div>

        {isScheduled && (
          <div className="p-2.5 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-2 animate-fadeIn">
            <div className="flex flex-wrap gap-1.5">
              {scheduledTimePresets.map((t: any) => (
                <button
                  key={t.val}
                  type="button"
                  onClick={() => setScheduledTime(t.val)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    scheduledTime === t.val
                      ? 'bg-indigo-600 text-white font-black'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold"
              />
            </div>

            {!isScheduledTimeValid && (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-[11px] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  الموعد المختار ({scheduledTime}) خارج ساعات العمل ({branch.openingTime || '08:00'} - {branch.closingTime || '22:00'}).
                </span>
              </div>
            )}
          </div>
        )}

        {/* إشعار مختصر لحالة التوصيل المجاني */}
        {orderType === 'DELIVERY' && branch?.freeDeliveryEnabled && freeDeliveryTimeActive && dealsConditionMet && (
          <div
            className={`px-3 py-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
              isFreeDeliveryApplied
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-bold'
                : 'bg-amber-50 border-amber-200 text-amber-900 font-bold'
            }`}
          >
            {isFreeDeliveryApplied ? (
              <span>🎁 مبروك! حصلت على توصيل مجاني {baseDeliveryFee > 0 ? `(وفرت ${baseDeliveryFee} ج.م)` : ''}</span>
            ) : (
              <>
                <span>🚀 أضف أصنافاً بقيمة {remainingForFreeDelivery} ج.م للحصول على توصيل مجاني</span>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px] font-black shrink-0 cursor-pointer"
                >
                  + إضافة
                </button>
              </>
            )}
          </div>
        )}
      </section>

      {/* 2. المنطقة والعنوان (للتوصيل فقط) */}
      {orderType === 'DELIVERY' && (
        <section className="pt-3 border-t border-slate-200 space-y-3">
          {/* اختيار المنطقة إن وجدت */}
          {hasZones && (
            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                <span>منطقة التوصيل *</span>
              </label>

              <button
                type="button"
                onClick={() => setIsZoneModalOpen(true)}
                className={`w-full border rounded-xl px-3.5 py-2.5 text-right flex items-center justify-between transition-all cursor-pointer ${
                  isZoneSelectionMissing
                    ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-200'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-xs font-bold truncate ${isZoneSelectionMissing ? 'text-amber-900 font-black' : 'text-slate-900'}`}>
                    {selectedZone
                      ? cleanZoneName(selectedZone.name)
                      : isCustomZone && customZoneName
                      ? customZoneName
                      : 'يرجى اختيار المنطقة'}
                  </span>
                  {selectedZone && (
                    <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md shrink-0">
                      (+{selectedZone.fee} ج.م)
                    </span>
                  )}
                  {!selectedZone && isCustomZone && customZoneName && (
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md shrink-0">
                      منطقة مخصصة
                    </span>
                  )}
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          )}

          {isOutOfDeliveryZone && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800 text-[11px] font-bold">
              <MapPinOff className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                موقعك خارج نطاق التوصيل ({deliveryZoneCheck.distKm.toFixed(1)} كم / الحد {deliveryZoneCheck.radiusKm} كم). يرجى تعديل الموقع أو اختيار الاستلام من الفرع.
              </span>
            </div>
          )}

          {/* العناوين المحفوظة */}
          {savedAddresses.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-slate-700">
                  {isUsingSavedAddress ? 'العنوان المختار:' : 'عناوينك المحفوظة:'}
                </span>
                {isUsingSavedAddress && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId(null);
                      setIsWritingNewAddress(true);
                    }}
                    className="text-[11px] font-black text-indigo-600 hover:underline cursor-pointer"
                  >
                    + كتابة عنوان جديد
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {savedAddresses.map((addr: any) => {
                  const isSelected = !isWritingNewAddress && selectedAddressId === addr.id;
                  const savedZone = extractZoneFromAddress(addr.details);
                  return (
                    <div
                      key={addr.id}
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={`p-2.5 rounded-xl text-right border transition-all cursor-pointer flex items-start justify-between gap-2 text-xs ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-black text-xs truncate">{addr.title}</span>
                          {savedZone && (
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                                isSelected ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              {savedZone.zoneName}
                            </span>
                          )}
                        </div>
                        <p className={`text-[11px] truncate ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                          {getDisplayAddress(addr.details, addr.title || 'العنوان المسجل')}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={deletingAddressId === addr.id}
                        onClick={(e) => handleDeleteSavedAddress(e, addr.id)}
                        className={`p-1 rounded-lg shrink-0 ${
                          isSelected ? 'text-indigo-200 hover:text-white' : 'text-slate-400 hover:text-rose-600'
                        }`}
                        title="حذف العنوان"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* الحالة (أ): عند اختيار عنوان محفوظ */}
          {isUsingSavedAddress ? (
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 animate-fadeIn">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-black text-emerald-800">
                    التوصيل إلى ({addressTitle || 'عنوانك المحفوظ'}):
                  </div>
                  <p className="text-xs font-bold text-slate-800 break-words">
                    {getDisplayAddress(addressText, addressTitle || 'العنوان المختار')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-emerald-200/70">
                <button
                  type="button"
                  onClick={() => setIsMapPickerOpen(true)}
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 text-emerald-700" />
                  <span>تعديل الدبوس على الخريطة</span>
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
                  className="py-1.5 px-3 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>عنوان آخر</span>
                </button>
              </div>
            </div>
          ) : (
            /* الحالة (ب): نموذج عنوان جديد مبسط وواضح */
            <div className="space-y-2.5 animate-fadeIn">
              {savedAddresses.length > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-bold text-slate-500 shrink-0">أو اكتب عنواناً جديداً</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-black text-slate-800 mb-1">
                  الشارع / المنطقة <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="اكتب اسم الشارع أو المنطقة..."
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
                    className="w-full pr-3 pl-8 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    required
                  />
                  {streetArea && (
                    <button
                      type="button"
                      onClick={() => {
                        setStreetArea('');
                        setUserEditedStreet(true);
                      }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-rose-600"
                      title="مسح"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="العمارة / المبنى"
                  value={buildingNo}
                  onChange={(e) => setBuildingNo(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                <input
                  type="text"
                  placeholder="الدور"
                  value={floorNo}
                  onChange={(e) => setFloorNo(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                <input
                  type="text"
                  placeholder="الشقة"
                  value={apartmentNo}
                  onChange={(e) => setApartmentNo(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <input
                type="text"
                placeholder="علامة مميزة للطيار (اختياري) - مثال: أمام صيدلية..."
                value={landmarkNote}
                onChange={(e) => setLandmarkNote(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />

              {/* شريط مدمج لتحديد الموقع الجغرافي */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={detectingGps}
                  onClick={() => {
                    setUserEditedStreet(false);
                    acquireGpsLocation({ silent: false, overwriteWrittenText: true });
                  }}
                  className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                    currentAddressCoords
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white'
                  }`}
                >
                  {currentAddressCoords ? (
                    <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Crosshair className={`w-3.5 h-3.5 ${detectingGps ? 'animate-spin' : ''}`} />
                  )}
                  <span>
                    {detectingGps
                      ? 'جاري التحديد...'
                      : currentAddressCoords
                      ? 'تم تحديد الموقع ✓'
                      : 'تحديد موقعي (GPS)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsMapPickerOpen(true)}
                  className="flex-1 py-2 px-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>اختيار من الخريطة</span>
                </button>
              </div>

              {/* حفظ العنوان في الحساب */}
              <div className="pt-1 space-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveAddressToProfile}
                    onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span className="font-bold">حفظ هذا العنوان في عناويني المحفوظة</span>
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
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer flex items-center gap-1 ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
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
                        placeholder="اكتب اسماً للعنوان (مثال: بيت جدي...)"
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
    </div>
  );
};
