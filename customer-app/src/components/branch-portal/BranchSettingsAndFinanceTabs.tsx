import React from 'react';
import {
  CheckCircle2,
  Store,
  Clock,
  CreditCard,
  Printer,
  ShieldCheck,
  RotateCw,
  TrendingUp,
} from 'lucide-react';

interface BranchSettingsAndFinanceTabsProps {
  activeTab: string;
  // Settings props
  profileSaveSuccess: boolean;
  onSaveBranchSettings: (e: React.FormEvent) => void;
  editName: string;
  setEditName: (val: string) => void;
  editPhone: string;
  setEditPhone: (val: string) => void;
  editAddress: string;
  setEditAddress: (val: string) => void;
  editSupportPhone: string;
  setEditSupportPhone: (val: string) => void;
  editRecommenderEnabled: boolean;
  setEditRecommenderEnabled: (val: boolean) => void;
  editCuisine: string;
  setEditCuisine: (val: string) => void;
  editStoreDisplayMode: 'RESTAURANT' | 'MARKET';
  setEditStoreDisplayMode: (val: 'RESTAURANT' | 'MARKET') => void;
  editOpeningTime: string;
  setEditOpeningTime: (val: string) => void;
  editClosingTime: string;
  setEditClosingTime: (val: string) => void;
  editWorkingDays: string;
  setEditWorkingDays: (val: string) => void;
  editCashEnabled: boolean;
  setEditCashEnabled: (val: boolean) => void;
  editVodafoneCashEnabled: boolean;
  setEditVodafoneCashEnabled: (val: boolean) => void;
  editVodafoneCashNumber: string;
  setEditVodafoneCashNumber: (val: string) => void;
  editInstapayEnabled: boolean;
  setEditInstapayEnabled: (val: boolean) => void;
  editInstapayUsername: string;
  setEditInstapayUsername: (val: string) => void;
  editPaymentProofMode: 'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER';
  setEditPaymentProofMode: (val: 'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER') => void;
  editReceiptHeader: string;
  setEditReceiptHeader: (val: string) => void;
  editReceiptFooter: string;
  setEditReceiptFooter: (val: string) => void;
  cashbackEnabled: boolean;
  setCashbackEnabled: (val: boolean) => void;
  cashbackPercentage: number;
  setCashbackPercentage: (val: number) => void;
  savingCashback: boolean;
  onSaveCashback: () => void;
  onOpenChangePassword: () => void;
  savingProfile: boolean;
  // Finance props
  stats: any;
  loadingStats: boolean;
  onRefreshStats: () => void;
}

export const BranchSettingsAndFinanceTabs: React.FC<BranchSettingsAndFinanceTabsProps> = ({
  activeTab,
  profileSaveSuccess,
  onSaveBranchSettings,
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  editAddress,
  setEditAddress,
  editSupportPhone,
  setEditSupportPhone,
  editRecommenderEnabled,
  setEditRecommenderEnabled,
  editCuisine,
  setEditCuisine,
  editStoreDisplayMode,
  setEditStoreDisplayMode,
  editOpeningTime,
  setEditOpeningTime,
  editClosingTime,
  setEditClosingTime,
  editWorkingDays,
  setEditWorkingDays,
  editCashEnabled,
  setEditCashEnabled,
  editVodafoneCashEnabled,
  setEditVodafoneCashEnabled,
  editVodafoneCashNumber,
  setEditVodafoneCashNumber,
  editInstapayEnabled,
  setEditInstapayEnabled,
  editInstapayUsername,
  setEditInstapayUsername,
  editPaymentProofMode,
  setEditPaymentProofMode,
  editReceiptHeader,
  setEditReceiptHeader,
  editReceiptFooter,
  setEditReceiptFooter,
  cashbackEnabled,
  setCashbackEnabled,
  cashbackPercentage,
  setCashbackPercentage,
  savingCashback,
  onSaveCashback,
  onOpenChangePassword,
  savingProfile,
  stats,
  loadingStats,
  onRefreshStats,
}) => {
  if (activeTab === 'SETTINGS') {
    return (
      <form onSubmit={onSaveBranchSettings} className="space-y-6">
        {profileSaveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-black flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>تم حفظ وتحديث بيانات وإعدادات المطعم بنجاح! 🎉</span>
          </div>
        )}

        {/* General Info */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Store className="w-4 h-4 text-purple-600" />
            <span>بيانات المطعم الأساسية</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">اسم المطعم *</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                هاتف المطعم / الكاشير *
              </label>
              <input
                type="text"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">عنوان المطعم</label>
              <input
                type="text"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                رقم واتساب الشكاوى والبلاغات الخاص بالفرع
              </label>
              <input
                type="text"
                placeholder="مثال: 01012345678 (يظهر للعملاء في صفحة الشكاوى)"
                value={editSupportPhone}
                onChange={(e) => setEditSupportPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                نوع المأكولات / التصنيف
              </label>
              <input
                type="text"
                value={editCuisine}
                onChange={(e) => setEditCuisine(e.target.value)}
                placeholder="مثلاً: وافل وكريب وحلويات أو سوبر ماركت وبقالة"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
          </div>

          {/* تفعيل أو إيقاف خاصية مش عارف تختار */}
          <label className="flex items-center justify-between p-3 bg-amber-50/70 rounded-2xl border border-amber-200 cursor-pointer">
            <div>
              <span className="font-black text-xs text-amber-950 block">
                🎲 تفعيل ميزة &quot;مش عارف تختار؟&quot; للعملاء
              </span>
              <span className="text-[11px] text-amber-800 block mt-0.5">
                إظهار أو إخفاء زر الترشيح الذكي العشوائي في واجهة المنيو
              </span>
            </div>
            <input
              type="checkbox"
              checked={editRecommenderEnabled}
              onChange={(e) => setEditRecommenderEnabled(e.target.checked)}
              className="w-4 h-4 text-amber-600 rounded cursor-pointer"
            />
          </label>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div>
              <span className="text-xs font-black text-slate-800 block">
                نمط واجهة العرض للعملاء (نوع المتجر):
              </span>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                اختر كيف تظهر الأقسام والمنتجات لعملائك؛ وضع السوبر ماركت يعرض الأقسام الرئيسية ككروت وبداخلها الأقسام الفرعية والمنتجات.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  key: 'RESTAURANT' as const,
                  title: '🍔 واجهة مطعم',
                  desc: 'شريط أقسام سريع وعرض الوجبات بشكل أفقي للمطاعم والكافيهات',
                },
                {
                  key: 'MARKET' as const,
                  title: '🛒 واجهة سوبر ماركت',
                  desc: 'عرض الأقسام الرئيسية ككروت وعند الدخول يظهر بداخلها الأقسام الفرعية والأصناف',
                },
              ].map((modeOpt) => {
                const isSelected = editStoreDisplayMode === modeOpt.key;
                return (
                  <button
                    key={modeOpt.key}
                    type="button"
                    onClick={() => setEditStoreDisplayMode(modeOpt.key)}
                    className={`p-3 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50/70 shadow-xs'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-black text-slate-900">{modeOpt.title}</div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                      {modeOpt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Working Hours */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-600" />
            <span>مواعيد العمل اليومية</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">ساعة الفتح يومياً</label>
              <input
                type="time"
                value={editOpeningTime}
                onChange={(e) => setEditOpeningTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">ساعة الإغلاق يومياً</label>
              <input
                type="time"
                value={editClosingTime}
                onChange={(e) => setEditClosingTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-bold text-slate-700">أيام العمل الرسمية:</label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'SAT', label: 'السبت' },
                { key: 'SUN', label: 'الأحد' },
                { key: 'MON', label: 'الاثنين' },
                { key: 'TUE', label: 'الثلاثاء' },
                { key: 'WED', label: 'الأربعاء' },
                { key: 'THU', label: 'الخميس' },
                { key: 'FRI', label: 'الجمعة' },
              ].map((day) => {
                const activeDays = (editWorkingDays || '')
                  .split(',')
                  .map((d: string) => d.trim().toUpperCase())
                  .filter(Boolean);
                const isSelected = activeDays.includes(day.key);
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => {
                      const next = isSelected
                        ? activeDays.filter((d: string) => d !== day.key)
                        : [...activeDays, day.key];
                      setEditWorkingDays(next.join(','));
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-purple-50'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-purple-600" />
            <span>طرق الدفع الإلكتروني واستلام الأموال</span>
          </h3>
          <div className="space-y-3 text-xs">
            {/* Cash */}
            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
              <span className="font-bold text-slate-900">
                الدفع كاش عند الاستلام (Cash on Delivery)
              </span>
              <input
                type="checkbox"
                checked={editCashEnabled}
                onChange={(e) => setEditCashEnabled(e.target.checked)}
                className="w-4 h-4 text-purple-600 rounded"
              />
            </label>

            {/* Vodafone Cash */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-bold text-slate-900">
                  محفظة فودافون كاش (Vodafone Cash)
                </span>
                <input
                  type="checkbox"
                  checked={editVodafoneCashEnabled}
                  onChange={(e) => setEditVodafoneCashEnabled(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded"
                />
              </label>
              {editVodafoneCashEnabled && (
                <input
                  type="text"
                  placeholder="رقم محفظة فودافون كاش للتحويل"
                  value={editVodafoneCashNumber}
                  onChange={(e) => setEditVodafoneCashNumber(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-xs"
                />
              )}
            </div>

            {/* Instapay */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-bold text-slate-900">تحويل انستاباي (InstaPay)</span>
                <input
                  type="checkbox"
                  checked={editInstapayEnabled}
                  onChange={(e) => setEditInstapayEnabled(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded"
                />
              </label>
              {editInstapayEnabled && (
                <input
                  type="text"
                  placeholder="اسم المستخدم أو رابط حساب انستاباي (IPA / Username)"
                  value={editInstapayUsername}
                  onChange={(e) => setEditInstapayUsername(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-xs"
                />
              )}
            </div>

            {/* 3-mode transfer confirmation */}
            <div className="p-3.5 bg-purple-50/50 rounded-2xl border border-purple-200 space-y-2.5">
              <div>
                <span className="font-bold text-purple-950 block">
                  سياسة الدفع عند اختيار فودافون كاش أو إنستاباي
                </span>
                <span className="text-[11px] text-purple-700 block mt-0.5">
                  اختر كيف يتعامل النظام مع تحصيل التحويل وإثبات الإيصال:
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    key: 'BEFORE_ORDER' as const,
                    title: '🔒 إلزام الدفع ورفع الإيصال قبل إتمام الطلب',
                    desc: 'يُطلب من العميل إدخال رقم المحفظة/الحساب ورفع صورة الإيصال قبل تأكيد الطلب',
                  },
                  {
                    key: 'AFTER_ORDER' as const,
                    title: '🧾 الطلب أولاً ثم رفع الإيصال بعد الطلب',
                    desc: 'يُنشأ الطلب مباشرة ويرفع العميل صورة الإيصال من شاشة متابعة الطلب للتأكيد',
                  },
                  {
                    key: 'WITH_DRIVER' as const,
                    title: '🛵 الدفع والتحويل عند الاستلام مع الطيار',
                    desc: 'يتم عرض بيانات التحويل للعميل للدفع المباشر عند وصول الطيار بدون رفع إيصال',
                  },
                ].map((opt) => {
                  const active = editPaymentProofMode === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditPaymentProofMode(opt.key)}
                      className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                        active
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-purple-50'
                      }`}
                    >
                      <div className="font-black text-xs">{opt.title}</div>
                      <p className={`text-[10px] mt-0.5 ${active ? 'text-purple-100' : 'text-slate-500'}`}>
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Receipt & Bill Settings */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Printer className="w-4 h-4 text-purple-600" />
            <span>تخصيص البون وفاتورة الاستلام المطبوعة</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                اسم المطعم في أعلى البون
              </label>
              <input
                type="text"
                value={editReceiptHeader}
                onChange={(e) => setEditReceiptHeader(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">رسالة أسفل البون</label>
              <input
                type="text"
                value={editReceiptFooter}
                onChange={(e) => setEditReceiptFooter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Cashback & Loyalty Program Settings */}
        <div className="bg-gradient-to-br from-amber-50 via-white to-purple-50 p-4 sm:p-5 rounded-3xl border-2 border-amber-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black text-base shadow-sm">
                💰
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  برنامج الكاش باك ومكافأة العملاء (Cashback)
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  التحكم في تشغيل أو إيقاف الكاش باك لفرعك وتحديد النسبة المئوية للمكافأة
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-black ${
                cashbackEnabled
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border border-slate-300'
              }`}
            >
              {cashbackEnabled ? `مفعل بنسبة ${cashbackPercentage}%` : 'الكاش باك متوقف'}
            </span>
          </div>

          {/* Toggle switch */}
          <label className="flex items-center justify-between p-3.5 bg-white rounded-2xl border border-amber-200 shadow-2xs cursor-pointer hover:bg-amber-50/40 transition-colors">
            <div>
              <span className="font-black text-xs text-slate-900 block">
                تشغيل الكاش باك على طلبات هذا الفرع
              </span>
              <span className="text-[11px] text-slate-500">
                يحصل العميل على نقاط كاش باك في محفظته فور استلام واكتمال كل طلب ناجح
              </span>
            </div>
            <input
              type="checkbox"
              checked={cashbackEnabled}
              onChange={(e) => setCashbackEnabled(e.target.checked)}
              className="w-5 h-5 text-amber-600 rounded cursor-pointer"
            />
          </label>

          {cashbackEnabled && (
            <div className="space-y-3 p-3.5 bg-white rounded-2xl border border-amber-200 shadow-2xs animate-fadeIn">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800">
                  نسبة الكاش باك المئوية (%)
                </label>
                <span className="text-xs font-mono font-black text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-lg border border-purple-200">
                  {cashbackPercentage}% كاش باك
                </span>
              </div>

              <div className="flex items-center gap-2">
                {[3, 5, 10, 15, 20].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setCashbackPercentage(rate)}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      cashbackPercentage === rate
                        ? 'bg-purple-600 text-white shadow-sm scale-105'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="0.5"
                  value={cashbackPercentage}
                  onChange={(e) =>
                    setCashbackPercentage(
                      Math.max(0, Math.min(100, parseFloat(e.target.value) || 0))
                    )
                  }
                  className="w-28 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-slate-900 text-center"
                />
                <span className="text-xs text-slate-600 font-bold">% مئوية من قيمة الطلب</span>
                <button
                  type="button"
                  disabled={savingCashback}
                  onClick={onSaveCashback}
                  className="mr-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl text-xs font-black transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {savingCashback ? 'جاري الحفظ...' : 'حفظ الكاش باك فوراً 💾'}
                </button>
              </div>

              {/* Simulation Box */}
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                <span className="text-lg">💡</span>
                <span>
                  <strong>مثال توضيحي:</strong> إذا طلب العميل وجبة بمبلغ{' '}
                  <strong>100 ج.م</strong>، سيكسب{' '}
                  <strong>{Math.round(100 * (cashbackPercentage / 100))} ج.م</strong> نقاط كاش
                  باك تضاف لمحفظته فور اكتمال الطلب.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Manager Account & Security */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-600" />
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  أمان وحساب مدير المطعم (الإدارة)
                </h3>
                <p className="text-[11px] text-slate-500">
                  هذا الحساب مخصص فقط لإدارة المتجر ومنفصل عن حساب كاشير استقبال الطلبات
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenChangePassword}
              className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-black transition-colors cursor-pointer"
            >
              تغيير كلمة المرور 🔑
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {savingProfile ? (
            <>
              <RotateCw className="w-4 h-4 animate-spin" />
              <span>جاري حفظ الإعدادات...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              <span>حفظ إعدادات وتعديلات المطعم</span>
            </>
          )}
        </button>
      </form>
    );
  }

  if (activeTab === 'FINANCE') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-2xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">تقرير المبيعات وأرباح المطعم</h3>
              <p className="text-[11px] text-slate-500">
                إحصائيات مالية دقيقة خاصة بمطعمك فقط
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshStats}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCw className={`w-4 h-4 ${loadingStats ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Quick Financial Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 block">مبيعات اليوم</span>
            <div className="text-lg sm:text-2xl font-black font-mono text-emerald-600">
              {stats?.todayRevenue ?? 0} <span className="text-xs font-normal">ج.م</span>
            </div>
            <span className="text-[10px] text-slate-500 block">
              {stats?.todayCompletedCount ?? 0} طلب مكتمل اليوم
            </span>
          </div>

          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 block">مبيعات هذا الشهر</span>
            <div className="text-lg sm:text-2xl font-black font-mono text-purple-700">
              {stats?.monthRevenue ?? 0} <span className="text-xs font-normal">ج.م</span>
            </div>
            <span className="text-[10px] text-slate-500 block">إجمالي مبيعات الشهر</span>
          </div>

          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 block">
              إجمالي المبيعات الكلية
            </span>
            <div className="text-lg sm:text-2xl font-black font-mono text-slate-900">
              {stats?.totalRevenue ?? 0} <span className="text-xs font-normal">ج.م</span>
            </div>
            <span className="text-[10px] text-slate-500 block">
              {stats?.completedOrdersCount ?? 0} طلب إجمالي
            </span>
          </div>

          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 block">متوسط قيمة الطلب</span>
            <div className="text-lg sm:text-2xl font-black font-mono text-indigo-600">
              {stats?.averageOrderValue ?? 0} <span className="text-xs font-normal">ج.م</span>
            </div>
            <span className="text-[10px] text-slate-500 block">لكل طلب مكتمل</span>
          </div>
        </div>

        {/* Payment Method Breakdown */}
        {stats?.paymentBreakdown && stats.paymentBreakdown.length > 0 && (
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-black text-slate-900">
              توزيع المبيعات حسب طريقة الدفع
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {stats.paymentBreakdown.map((pb: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-slate-700 block">
                      {pb.method === 'VODAFONE_CASH'
                        ? 'فودافون كاش 📱'
                        : pb.method === 'INSTAPAY'
                          ? 'انستاباي 💳'
                          : 'كاش عند الاستلام 💵'}
                    </span>
                    <span className="text-[11px] text-slate-400">{pb.count} طلب</span>
                  </div>
                  <div className="text-sm font-black font-mono text-slate-900">
                    {pb.total} ج.م
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};
