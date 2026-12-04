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

export const CheckoutPaymentAndPromoSection: React.FC<any> = ({
  user,
  onRequireAuth,
  orderType,
  paymentConfig,
  paymentProofMode = 'BEFORE_ORDER',
  paymentMethod,
  setPaymentMethod,
  notes,
  setNotes,
  useWallet,
  setUseWallet,
  walletBalance,
  loyaltyPoints,
  pointsRedemptionRate,
  convertingPoints,
  copiedField,
  error,
  setError,
  handleQuickConvertPoints,
  promoCodeInput,
  setPromoCodeInput,
  appliedPromo,
  promoLoading,
  promoError,
  setPromoError,
  paymentSenderPhone,
  setPaymentSenderPhone,
  paymentProofUrl,
  setPaymentProofUrl,
  uploadingProof,
  subtotal,
  isFreeDeliveryApplied,
  baseDeliveryFee,
  deliveryZoneName,
  deliveryFee,
  discount,
  preWalletTotal,
  walletDiscount,
  total,
  isBranchCashback,
  branchCashbackPct,
  pointsToEarn,
  isPointsFeatureEnabled = false,
  showSummary = true,
  cleanEgyptianPhoneInput,
  isSenderPhoneValid,
  handleCopyText,
  handleApplyPromoCode,
  handleRemovePromo,
  handleProofUpload,
}) => {
  return (
    <>
          {/* طريقة الدفع والخصومات */}
          <section className="space-y-3">
            <h4 className="text-xs font-black text-slate-800">طريقة الدفع</h4>

            <div className="space-y-2">
              {paymentConfig?.cashEnabled && (
                <label
                  className={`flex items-center justify-between p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                    paymentMethod === 'CASH'
                      ? 'border-indigo-600 bg-indigo-50/60 font-black text-indigo-950 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-bold'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="payment"
                      value="CASH"
                      checked={paymentMethod === 'CASH'}
                      onChange={() => setPaymentMethod('CASH')}
                      className="text-indigo-600"
                    />
                    <span>💵 الدفع نقداً عند الاستلام (كاش)</span>
                  </div>
                </label>
              )}

              {paymentConfig?.vodafoneCashEnabled && (
                <div
                  onClick={() => setPaymentMethod('VODAFONE_CASH')}
                  className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all space-y-2 ${
                    paymentMethod === 'VODAFONE_CASH'
                      ? 'border-indigo-600 bg-indigo-50/60 font-black text-indigo-950 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-bold'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="payment"
                        value="VODAFONE_CASH"
                        checked={paymentMethod === 'VODAFONE_CASH'}
                        onChange={() => setPaymentMethod('VODAFONE_CASH')}
                        className="text-indigo-600"
                      />
                      <span>📱 فودافون كاش ومحافظ إلكترونية</span>
                    </div>
                  </div>

                  {paymentConfig.vodafoneCashNumber && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-indigo-100"
                    >
                      <div className="text-[11px] text-slate-700">
                        <span>رقم التحويل: </span>
                        <strong className="font-mono text-indigo-700">
                          {paymentConfig.vodafoneCashNumber}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(paymentConfig.vodafoneCashNumber, 'vodafone')
                        }
                        className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black flex items-center gap-1 transition-colors"
                      >
                        {copiedField === 'vodafone' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>نسخ الرقم</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {paymentConfig?.instapayEnabled && (
                <div
                  onClick={() => setPaymentMethod('INSTAPAY')}
                  className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all space-y-2 ${
                    paymentMethod === 'INSTAPAY'
                      ? 'border-indigo-600 bg-indigo-50/60 font-black text-indigo-950 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-bold'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="payment"
                        value="INSTAPAY"
                        checked={paymentMethod === 'INSTAPAY'}
                        onChange={() => setPaymentMethod('INSTAPAY')}
                        className="text-indigo-600"
                      />
                      <span>⚡ إنستاباي (InstaPay)</span>
                    </div>
                  </div>

                  {paymentConfig.instapayHandle && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-indigo-100"
                    >
                      <div className="text-[11px] text-slate-700 truncate">
                        <span>معرف التحويل: </span>
                        <strong className="font-mono text-indigo-700">
                          {paymentConfig.instapayHandle}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyText(paymentConfig.instapayHandle, 'instapay')}
                        className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black flex items-center gap-1 transition-colors shrink-0"
                      >
                        {copiedField === 'instapay' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>نسخ المعرف</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {paymentConfig?.cardEnabled && (
                <label
                  className={`flex items-center justify-between p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                    paymentMethod === 'CARD'
                      ? 'border-indigo-600 bg-indigo-50/60 font-black text-indigo-950 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-bold'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="payment"
                      value="CARD"
                      checked={paymentMethod === 'CARD'}
                      onChange={() => setPaymentMethod('CARD')}
                      className="text-indigo-600"
                    />
                    <span>💳 بطاقة بنكية (فيزا / ماستركارد)</span>
                  </div>
                </label>
              )}
            </div>

            {/* في حال تفعيل خيار الدفع والتحويل عند استلام الطلب مع الطيار */}
            {paymentProofMode === 'WITH_DRIVER' && (paymentMethod === 'VODAFONE_CASH' || paymentMethod === 'INSTAPAY') && (
              <div className="p-3.5 bg-indigo-50/90 rounded-2xl border border-indigo-200/90 space-y-2 animate-fadeIn">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 bg-indigo-100 text-indigo-700 rounded-xl text-base shrink-0">🛵</span>
                  <div>
                    <h4 className="text-xs font-black text-indigo-950">
                      الدفع والتحويل عند استلام الطلب مع الطيار
                    </h4>
                    <p className="text-[11px] text-indigo-800 leading-relaxed mt-0.5">
                      يمكنك نسخ {paymentMethod === 'VODAFONE_CASH' ? 'رقم المحفظة' : 'معرف إنستاباي'} الموضح أعلاه، والتحويل المباشر بمبلغ <strong className="font-mono text-indigo-950 font-black">({total} ج.م)</strong> فور وصول الطيار إليك دون الحاجة لرفع إيصال الآن.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* في حال تفعيل خيار إتمام الطلب أولاً ثم رفع الإيصال من شاشة متابعة الطلب */}
            {paymentProofMode === 'AFTER_ORDER' && (paymentMethod === 'VODAFONE_CASH' || paymentMethod === 'INSTAPAY') && (
              <div className="p-3.5 bg-sky-50/90 rounded-2xl border border-sky-200 space-y-2 animate-fadeIn">
                <div className="flex items-start gap-2.5">
                  <span className="p-2 bg-sky-100 text-sky-700 rounded-xl text-base shrink-0">🧾</span>
                  <div>
                    <h4 className="text-xs font-black text-sky-950">
                      إتمام الطلب أولاً ثم رفع إيصال التحويل بعد الطلب
                    </h4>
                    <p className="text-[11px] text-sky-800 leading-relaxed mt-0.5">
                      أكّد الطلب الآن بدون رفع إيصال؛ وفور تسجيل الطلب سيظهر لك في شاشة متابعة الطلب خيار التحويل بمبلغ <strong className="font-mono text-sky-950 font-black">({total} ج.م)</strong> ورفع صورة الإيصال ليقوم المطعم بمراجعتها وتأكيدها.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* إثبات التحويل الإلزامي قبل الطلب في حالة فودافون كاش أو إنستاباي */}
            {paymentProofMode === 'BEFORE_ORDER' && (paymentMethod === 'VODAFONE_CASH' || paymentMethod === 'INSTAPAY') && (
              <div className="p-3.5 bg-amber-50/80 rounded-2xl border border-amber-200 space-y-2.5 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-amber-700" />
                    <h4 className="text-xs font-black text-amber-950">
                      بيانات تأكيد التحويل ({total} ج.م)
                    </h4>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-amber-900 mb-1">
                    {paymentMethod === 'VODAFONE_CASH'
                      ? 'رقم المحفظة التي تم التحويل منها (مطلوب) *'
                      : 'اسم حسابك أو رقمك على إنستاباي (مطلوب) *'}
                  </label>
                  <input
                    type={paymentMethod === 'VODAFONE_CASH' ? 'tel' : 'text'}
                    placeholder={
                      paymentMethod === 'VODAFONE_CASH'
                        ? 'رقم مصري مكون من 11 رقماً (مثال: 01012345678)'
                        : 'مثال: username@instapay أو 01012345678'
                    }
                    value={paymentSenderPhone}
                    onChange={(e) => {
                      if (paymentMethod === 'VODAFONE_CASH') {
                        const clean = cleanEgyptianPhoneInput(e.target.value);
                        setPaymentSenderPhone(clean);
                      } else {
                        setPaymentSenderPhone(e.target.value);
                      }
                      if (error) setError(null);
                    }}
                    className={`w-full px-3 py-2 bg-white border rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 transition-colors ${
                      paymentMethod === 'VODAFONE_CASH' && paymentSenderPhone
                        ? isSenderPhoneValid
                          ? 'border-emerald-400 focus:ring-emerald-500 text-emerald-950'
                          : 'border-rose-400 focus:ring-rose-500 text-rose-950'
                        : 'border-amber-200 focus:ring-amber-500'
                    }`}
                  />
                  {paymentMethod === 'VODAFONE_CASH' && paymentSenderPhone && (
                    <div className="mt-1 text-[10px] font-bold">
                      {isSenderPhoneValid ? (
                        <span className="text-emerald-700 flex items-center gap-1">
                          ✓ رقم محفظة مصري صحيح
                        </span>
                      ) : (
                        <span className="text-rose-600 flex items-center gap-1">
                          ⚠ يجب أن يكون رقماً مصرياً مكوناً من 11 رقماً ويبدأ بـ (010, 011, 012, 015)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-amber-900">
                      صورة إيصال التحويل (Screenshot) *
                    </label>
                    <span className="text-[10px] font-black text-rose-600 bg-rose-100/80 px-2 py-0.5 rounded-md">
                      مطلوب إرفاقها
                    </span>
                  </div>
                  {paymentProofUrl ? (
                    <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-emerald-300 ring-1 ring-emerald-500/20">
                      <img
                        src={getFullImageUrl(paymentProofUrl)}
                        alt="إيصال التحويل"
                        className="w-11 h-11 rounded-lg object-cover border"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-bold text-emerald-700 block">
                          تم إرفاق الإيصال بنجاح ✓
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          سيقوم المطعم بمراجعته وتأكيد الطلب
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPaymentProofUrl('')}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="حذف الصورة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex items-center justify-center gap-2 p-3 bg-white hover:bg-amber-100/50 border border-dashed border-amber-300 hover:border-amber-400 rounded-xl text-xs font-bold text-amber-800 transition-all">
                      <Upload className="w-4 h-4 text-amber-600" />
                      <span>
                        {uploadingProof ? 'جاري رفع الإيصال...' : 'اضغط لرفع لقطة شاشة التحويل (إجباري)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingProof}
                        onChange={handleProofUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* كوبون الخصم */}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-600">
                كوبون الخصم (Promo Code)
              </label>
              {appliedPromo ? (
                <div className="flex items-center justify-between gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs animate-fadeIn">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-black min-w-0">
                    {appliedPromo.isAutoApplied ? (
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span className="truncate">
                      {appliedPromo.isPersonal
                        ? `🎁 تم تطبيق كوبونك الخاص (${appliedPromo.code})`
                        : appliedPromo.isAutoApplied
                        ? `⚡ تم تطبيق الخصم التلقائي (${appliedPromo.code})`
                        : `تم تطبيق الكوبون (${appliedPromo.code})`}{' '}
                      — خصم {discount} ج.م
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="text-rose-600 hover:text-rose-700 font-bold text-xs shrink-0 cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="أدخل كود الخصم (اختياري)"
                      value={/^(null|undefined)$/i.test(promoCodeInput.trim()) ? '' : promoCodeInput}
                      onChange={(e) => {
                        const rawVal = e.target.value.toUpperCase();
                        setPromoCodeInput(/^(NULL|UNDEFINED)$/i.test(rawVal.trim()) ? '' : rawVal);
                        if (promoError) setPromoError(null);
                      }}
                      className="w-full pr-8 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={promoLoading || !sanitizePromoCodeValue(promoCodeInput)}
                    onClick={handleApplyPromoCode}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-40 cursor-pointer"
                  >
                    {promoLoading ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : 'تطبيق'}
                  </button>
                </div>
              )}
              {promoError && <p className="text-[11px] text-rose-600 font-bold">{promoError}</p>}
            </div>

            {/* المحفظة ونقاط الولاء */}
            {user && (isPointsFeatureEnabled || walletBalance > 0) && (
              <div className="p-3 rounded-2xl bg-gradient-to-l from-indigo-50/90 via-purple-50/70 to-amber-50/70 border border-indigo-200/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 bg-indigo-600 text-white rounded-xl shrink-0">
                      <Wallet className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900">
                        {isPointsFeatureEnabled ? 'المحفظة ونقاط الولاء' : 'المحفظة النقدية'}
                      </div>
                      <div className="text-[11px] text-slate-600 font-bold truncate">
                        رصيدك: <strong className="text-indigo-700 font-mono">{walletBalance.toFixed(0)} ج.م</strong>
                        {isPointsFeatureEnabled && (
                          <>
                            {' '}• نقاطك: <strong className="text-amber-600 font-mono">{loyaltyPoints} نقطة</strong>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {isPointsFeatureEnabled && loyaltyPoints > 0 && (
                    <button
                      type="button"
                      disabled={convertingPoints}
                      onClick={handleQuickConvertPoints}
                      className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl text-[10px] font-black shadow-2xs transition-all shrink-0 cursor-pointer"
                    >
                      {convertingPoints
                        ? 'جاري التحويل...'
                        : `تحويل ${loyaltyPoints} نقطة لـ ${(Math.round(loyaltyPoints * pointsRedemptionRate * 100) / 100).toFixed((loyaltyPoints * pointsRedemptionRate) % 1 === 0 ? 0 : 1)} ج.م`}
                    </button>
                  )}
                </div>

                {walletBalance > 0 && (
                  <label className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-indigo-100 cursor-pointer hover:border-indigo-300 transition-colors">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-800 min-w-0">
                      <input
                        type="checkbox"
                        checked={useWallet}
                        onChange={(e) => setUseWallet(e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 shrink-0"
                      />
                      <span className="truncate">استخدام رصيد المحفظة للخصم</span>
                    </div>
                    <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 font-mono shrink-0">
                      -{Math.min(preWalletTotal, walletBalance).toFixed(0)} ج.م
                    </span>
                  </label>
                )}

                {isPointsFeatureEnabled && pointsToEarn > 0 && (
                  <div className="flex items-center gap-1.5 text-[10px] text-indigo-800 font-bold bg-white/70 px-2.5 py-1 rounded-xl border border-indigo-100/80">
                    <Gift className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>
                      ستكسب <strong>+{pointsToEarn} نقطة {isBranchCashback ? `كاش باك (${branchCashbackPct}%)` : 'ولاء'}</strong> فور إتمام هذا الطلب
                    </span>
                  </div>
                )}
              </div>
            )}

            {!user && isPointsFeatureEnabled && pointsToEarn > 0 && (
              <div className="p-2.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    سجل دخولك لكسب <strong>+{pointsToEarn} نقطة {isBranchCashback ? `كاش باك (${branchCashbackPct}%)` : ''}</strong> في محفظتك!
                  </span>
                </div>
                {onRequireAuth && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-black shrink-0 cursor-pointer"
                  >
                    دخول
                  </button>
                )}
              </div>
            )}
          </section>

          {/* ملاحظات إضافية للفرع */}
          <section className="pt-3 border-t border-slate-100 space-y-3">
            <div>
              <label className="block text-xs font-black text-slate-800 mb-1.5">
                ملاحظات إضافية للفرع أو الكابتن
              </label>
              <input
                type="text"
                placeholder="مثال: بدون بصل، زيادة كاتشب، اتصل عند الوصول..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {ORDER_NOTE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setNotes((prev: any) =>
                        prev ? (prev.includes(chip) ? prev : `${prev} - ${chip}`) : chip
                      )
                    }
                    className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200/80 text-[10px] font-bold transition-colors"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* ملخص الحساب */}
            {showSummary && (
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>المجموع الفرعي:</span>
                  <span className="font-bold font-mono">{subtotal} ج.م</span>
                </div>
                {orderType === 'DELIVERY' && (
                  <div className="flex justify-between items-center text-slate-600">
                    <span>
                      رسوم التوصيل{deliveryZoneName ? ` (${deliveryZoneName})` : ''}:
                    </span>
                    {isFreeDeliveryApplied ? (
                      <div className="flex items-center gap-1.5">
                        {baseDeliveryFee > 0 && (
                          <span className="line-through text-[11px] text-slate-400 font-mono">
                            {baseDeliveryFee} ج.م
                          </span>
                        )}
                        <span className="font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-xs">
                          مجاناً ✨
                        </span>
                      </div>
                    ) : (
                      <span className="font-bold font-mono">{deliveryFee} ج.م</span>
                    )}
                  </div>
                )}
                {appliedPromo && (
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
                <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-2">
                  <span>الإجمالي المطلوب سداده:</span>
                  <span className="text-indigo-700 font-mono text-base">{total} ج.م</span>
                </div>
              </div>
            )}
          </section>
    </>
  );
};
