import React, { useState, useEffect } from 'react';
import { 
  Store, 
  Phone, 
  MapPin, 
  DollarSign, 
  CreditCard, 
  ShieldCheck,
  Save,
  CheckCircle,
  Truck,
  ShoppingBag,
  RotateCw,
  AlertCircle,
  Check,
  Smartphone,
  Zap,
  Info,
  Upload,
  Image as ImageIcon,
  Printer,
  Plus,
  Trash2,
  Settings2,
  Clock,
  Calendar,
  Link2,
  Copy,
  Lock,
  Receipt,
  UserX,
  Unlock,
  Search,
  Users,
  Tag,
  Download,
  FileSpreadsheet,
  Sparkles,
  ExternalLink,
  Layers,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  RotateCcw,
  Sliders,
  FileText,
  LayoutTemplate,
  Type,
  AlignRight
} from 'lucide-react';
import { api, getFullImageUrl, getPublicWebUrl } from '../../services/api';
import { toast } from '../../utils/toast';
import { cleanAddressText, getDisplayAddress, cleanZoneName } from '../../utils/address';
import {
  ARABIC_DAYS_ORDERED,
  parseWeeklySchedule,
  isOvernightShift,
  type WeeklySchedule,
  type ShiftWindow,
} from '../../utils/weeklySchedule';
import { ConfirmModal } from '../ConfirmModal';
import { 
  getAutoPrintEnabled, 
  setAutoPrintEnabled, 
  getPreferredPrinter, 
  setPreferredPrinter, 
  getSilentPrintEnabled,
  setSilentPrintEnabled,
  printTestReceipt,
  type ReceiptConfig,
  DEFAULT_RECEIPT_CONFIG,
  getReceiptConfig,
  saveReceiptConfig,
  resetReceiptConfig
} from '../../services/printer';

export type SettingsTab = 'PROFILE' | 'PAYMENT' | 'MARKETING' | 'PRINTER' | 'HOURS' | 'SECURITY' | 'BLOCKED';

export interface SpinWheelPrizeItem {
  id: string;
  label: string;
  type: 'COUPON' | 'POINTS' | 'FREE_ITEM' | 'FREE_DELIVERY' | 'BETTER_LUCK';
  discountType?: 'PERCENT' | 'FIXED';
  value: string | number;
  minOrder?: number;
  weight: number;
  icon: string;
  color?: string;
}

const DEFAULT_SPIN_PRIZES: SpinWheelPrizeItem[] = [
  { id: 'prize_1', label: '10 نقاط ولاء للمحفظة', type: 'POINTS', value: 10, weight: 25, icon: '🌟', color: '#6366f1' },
  { id: 'prize_2', label: 'خصم 10% على طلبك القادم', type: 'COUPON', discountType: 'PERCENT', value: 10, minOrder: 0, weight: 20, icon: '🏷️', color: '#f59e0b' },
  { id: 'prize_3', label: '5 نقاط ولاء للمحفظة', type: 'POINTS', value: 5, weight: 20, icon: '🎁', color: '#ec4899' },
  { id: 'prize_4', label: 'وجبة / صنف هدية (كانز بيبسي)', type: 'FREE_ITEM', value: 'كانز بيبسي هدية', weight: 15, icon: '🍔', color: '#10b981' },
  { id: 'prize_5', label: 'توصيل مجاني لطلبك القادم', type: 'FREE_DELIVERY', value: 100, weight: 10, icon: '🚚', color: '#06b6d4' },
  { id: 'prize_6', label: 'حظ أوفر في المرة القادمة', type: 'BETTER_LUCK', value: 0, weight: 10, icon: '🍀', color: '#8b5cf6' },
];


export const BranchHoursSecurityAndBlockedTabs: React.FC<any> = ({
  branch,
  onLockSettings,
  name,
  phone,
  p,
  openingTime,
  setOpeningTime,
  closingTime,
  setClosingTime,
  workingDays,
  setWorkingDays,
  scheduledLeadMins,
  setScheduledLeadMins,
  hoursLoading,
  hoursSuccess,
  hoursError,
  blockedCustomers,
  loadingBlocked,
  blockedSearchQuery,
  setBlockedSearchQuery,
  confirmUnblockUser,
  setConfirmUnblockUser,
  unblockingUserId,
  activeSettingsTab,
  fetchBlockedCustomers,
  handleExecuteUnblock,
  confirmDeleteZone,
  setConfirmDeleteZone,
  deletingZone,
  handleExecuteDeleteZone,
  handleSaveWorkingHours,
  currSettingsPassword,
  setCurrSettingsPassword,
  newSettingsPassword,
  setNewSettingsPassword,
  showSettingsPinText,
  setShowSettingsPinText,
  securityLoading,
  securitySuccess,
  securityError,
  handleUpdateSettingsPassword,
  handleRemoveSettingsPassword,
}) => {
  return (
    <>
      {/* 5. Official Working Hours & Scheduled Orders Settings Card */}
      {activeSettingsTab === 'HOURS' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">مواعيد العمل الرسمية والطلب المسبق (بريك المحاضرات)</h3>
              <p className="text-xs text-slate-400">تحديد أوقات عمل الفرع التي تظهر للعملاء ومهلة تجهيز الطلبات المحجوزة</p>
            </div>
          </div>
        </div>

        {hoursError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{hoursError}</span>
          </div>
        )}

        {hoursSuccess && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>تم حفظ مواعيد العمل وإعدادات الطلب المسبق بنجاح!</span>
          </div>
        )}

        <form onSubmit={handleSaveWorkingHours} className="space-y-4">
          {(() => {
            const schedule: WeeklySchedule = parseWeeklySchedule(workingDays, openingTime, closingTime);
            const commitSchedule = (next: WeeklySchedule) => {
              setWorkingDays(JSON.stringify(next));
              const firstOpenDay = ARABIC_DAYS_ORDERED.find((d) => !next.days[d.key]?.closed && next.days[d.key]?.shifts?.length > 0);
              if (firstOpenDay) {
                const firstShift = next.days[firstOpenDay.key].shifts[0];
                if (firstShift?.open) setOpeningTime(firstShift.open);
                if (firstShift?.close) setClosingTime(firstShift.close);
              }
            };

            const toggleDayClosed = (dayKey: string) => {
              const curr = schedule.days[dayKey];
              commitSchedule({
                ...schedule,
                days: {
                  ...schedule.days,
                  [dayKey]: {
                    closed: !curr.closed,
                    shifts: curr.shifts?.length ? curr.shifts : [{ open: '09:00', close: '23:00' }],
                  },
                },
              });
            };

            const updateShift = (dayKey: string, idx: number, field: keyof ShiftWindow, val: string) => {
              const curr = schedule.days[dayKey];
              const nextShifts = curr.shifts.map((s, i) => (i === idx ? { ...s, [field]: val } : s));
              commitSchedule({
                ...schedule,
                days: { ...schedule.days, [dayKey]: { ...curr, shifts: nextShifts } },
              });
            };

            const addShift = (dayKey: string) => {
              const curr = schedule.days[dayKey];
              const last = curr.shifts[curr.shifts.length - 1];
              let nextOpen = '18:00';
              if (last?.close) {
                const [ch, cm] = last.close.split(':').map(Number);
                if (!isNaN(ch)) {
                  const total = (ch * 60 + (cm || 0) + 30) % 1440;
                  nextOpen = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
                }
              }
              commitSchedule({
                ...schedule,
                days: {
                  ...schedule.days,
                  [dayKey]: {
                    ...curr,
                    closed: false,
                    shifts: [...curr.shifts, { open: nextOpen, close: '23:00' }],
                  },
                },
              });
            };

            const removeShift = (dayKey: string, idx: number) => {
              const curr = schedule.days[dayKey];
              if (curr.shifts.length <= 1) return;
              commitSchedule({
                ...schedule,
                days: {
                  ...schedule.days,
                  [dayKey]: { ...curr, shifts: curr.shifts.filter((_, i) => i !== idx) },
                },
              });
            };

            const applyDayToAll = (sourceKey: string) => {
              const src = schedule.days[sourceKey];
              const nextDays: WeeklySchedule['days'] = {};
              for (const d of ARABIC_DAYS_ORDERED) {
                nextDays[d.key] = {
                  closed: src.closed,
                  shifts: src.shifts.map((s) => ({ ...s })),
                };
              }
              commitSchedule({ v: 2, days: nextDays });
              toast.success('تم نسخ مواعيد هذا اليوم على جميع أيام الأسبوع');
            };

            return (
              <div className="space-y-3">
                <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl text-[11px] text-indigo-900 flex items-center gap-2">
                  <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    يمكنك تحديد مواعيد مستقلة لكل يوم أو إغلاقه، وإضافة أكثر من فترة عمل في نفس اليوم (بريك بين الفترات). إذا كان وقت الإغلاق أقل من وقت الفتح (مثال: 19:00 → 02:00) فهذا يعني استمرار العمل لما بعد 12 منتصف الليل تلقائياً.
                  </span>
                </div>

                <div className="space-y-2.5">
                  {ARABIC_DAYS_ORDERED.map((day) => {
                    const dayCfg = schedule.days[day.key];
                    return (
                      <div
                        key={day.key}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          dayCfg.closed
                            ? 'bg-slate-50/70 border-slate-200/80 opacity-80'
                            : 'bg-white border-slate-200 shadow-2xs'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5">
                            <span className="font-black text-xs text-slate-900 w-16">{day.label}</span>
                            <button
                              type="button"
                              onClick={() => toggleDayClosed(day.key)}
                              className={`px-3 py-1 rounded-xl text-[11px] font-black transition-all cursor-pointer border ${
                                dayCfg.closed
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              }`}
                            >
                              {dayCfg.closed ? 'مغلق طوال اليوم' : 'مفتوح للعمل'}
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!dayCfg.closed && (
                              <button
                                type="button"
                                onClick={() => addShift(day.key)}
                                className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>إضافة فترة / بريك</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => applyDayToAll(day.key)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                              title="تطبيق مواعيد هذا اليوم على كل الأيام"
                            >
                              <Copy className="w-3 h-3" />
                              <span>نسخ للكل</span>
                            </button>
                          </div>
                        </div>

                        {!dayCfg.closed && (
                          <div className="space-y-2 pt-1.5 border-t border-slate-100">
                            {dayCfg.shifts.map((shift, idx) => {
                              const overnight = isOvernightShift(shift);
                              return (
                                <div key={idx} className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-[10px] font-black text-slate-500 w-16">
                                    فترة {idx + 1}:
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-slate-400 font-bold">من</span>
                                    <input
                                      type="time"
                                      value={shift.open}
                                      onChange={(e) => updateShift(day.key, idx, 'open', e.target.value)}
                                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold focus:ring-2 focus:ring-indigo-600"
                                      required
                                    />
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-slate-400 font-bold">إلى</span>
                                    <input
                                      type="time"
                                      value={shift.close}
                                      onChange={(e) => updateShift(day.key, idx, 'close', e.target.value)}
                                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold focus:ring-2 focus:ring-indigo-600"
                                      required
                                    />
                                  </div>
                                  {overnight && (
                                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                                      يمتد لبعد 12 منتصف الليل 🌙
                                    </span>
                                  )}
                                  {dayCfg.shifts.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeShift(day.key, idx)}
                                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                                      title="حذف هذه الفترة"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Scheduled Lead Time in minutes */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl max-w-sm space-y-1.5 text-xs">
                  <label className="block font-bold text-slate-700">مهلة التجهيز قبل موعد الحجز (بالدقائق):</label>
                  <input
                    type="number"
                    min="5"
                    max="120"
                    value={scheduledLeadMins}
                    onChange={(e) => setScheduledLeadMins(e.target.value)}
                    placeholder="20"
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl font-mono text-xs font-bold focus:ring-2 focus:ring-indigo-600"
                    required
                  />
                  <span className="text-[10px] text-slate-400 block">
                    تظهر الطلبات المحجوزة للمطبخ قبل موعد الاستلام بهذه المهلة.
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="flex justify-end pt-3">
            <button
              type="submit"
              disabled={hoursLoading}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/20 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              {hoursLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>حفظ مواعيد العمل والطلب المسبق</span>
            </button>
          </div>
        </form>
      </div>
      )}

      {/* 6. Security & Settings Lock Tab */}
      {activeSettingsTab === 'SECURITY' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Status & Instant Lock Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                branch?.hasSettingsPassword
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                  : 'bg-amber-50 text-amber-600 border-amber-200'
              }`}>
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900">حالة حماية لوحة التحكمات والإعدادات</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                    branch?.hasSettingsPassword
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border-amber-200'
                  }`}>
                    {branch?.hasSettingsPassword ? 'محمية برمز سري 🔒' : 'مفتوحة دون رمز ⚠️'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {branch?.hasSettingsPassword
                    ? 'اللوحة مقفلة برمز PIN، ويطلب من الكاشير إدخال الرمز كلما خرج من الصفحة أو عاد إليها لحماية بيانات المطعم.'
                    : 'يمكن لأي كاشير فتح شاشة إعدادات الفرع وتعديل الأسعار والبيانات. يُنصح بتعيين رمز PIN للحماية.'}
                </p>
              </div>
            </div>

            {onLockSettings && (
              <button
                type="button"
                onClick={onLockSettings}
                className="px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-xs rounded-2xl shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>قفل اللوحة والعودة لشاشة الطلبات فوراً 🔒</span>
              </button>
            )}
          </div>

          {/* Change / Set / Remove PIN Form */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {branch?.hasSettingsPassword ? 'تغيير أو إزالة رمز قفل الإعدادات (Settings PIN)' : 'تعيين رمز سري لقفل الإعدادات (Settings PIN)'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    الرمز السري المكون من أرقام أو حروف لمنع العبث في إعدادات الفرع وأسعار التوصيل
                  </p>
                </div>
              </div>
            </div>

            {securityError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{securityError}</span>
              </div>
            )}

            {securitySuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{securitySuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdateSettingsPassword} className="space-y-4 max-w-xl">
              {branch?.hasSettingsPassword && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">كلمة المرور / الرمز الحالي:</label>
                  <div className="relative">
                    <input
                      type={showSettingsPinText ? 'text' : 'password'}
                      value={currSettingsPassword}
                      onChange={e => setCurrSettingsPassword(e.target.value)}
                      placeholder="أدخل الرمز الحالي لتأكيد التغيير"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold focus:ring-2 focus:ring-indigo-600"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSettingsPinText(!showSettingsPinText)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showSettingsPinText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {branch?.hasSettingsPassword ? 'كلمة المرور / الرمز الجديد:' : 'رمز القفل الجديد (PIN):'}
                </label>
                <div className="relative">
                  <input
                    type={showSettingsPinText ? 'text' : 'password'}
                    value={newSettingsPassword}
                    onChange={e => setNewSettingsPassword(e.target.value)}
                    placeholder="مثال: 1234 أو كود سري"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold focus:ring-2 focus:ring-indigo-600"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSettingsPinText(!showSettingsPinText)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showSettingsPinText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <span className="text-[10px] text-slate-400 block">
                  سيُطلب هذا الرمز في كل مرة يحاول الكاشير الدخول إلى شاشة «بيانات الفرع والدفع».
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={securityLoading}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/20 transition-all active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {securityLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{branch?.hasSettingsPassword ? 'حفظ الرمز الجديد' : 'تفعيل قفل الإعدادات 🔒'}</span>
                </button>

                {branch?.hasSettingsPassword && (
                  <button
                    type="button"
                    onClick={handleRemoveSettingsPassword}
                    disabled={securityLoading}
                    className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>إلغاء كلمة المرور وإتاحة اللوحة دون قفل 🔓</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Blocked Customers Card */}
      {activeSettingsTab === 'BLOCKED' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900">العملاء المحظورون من الطلب</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                  {blockedCustomers.length} {blockedCustomers.length === 1 ? 'عميل محظور' : 'عملاء محظورين'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                قائمة العملاء الموقوفين عن إرسال طلبات جديدة لمطعمك مع إمكانية رفع الحظر عنهم فوراً
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchBlockedCustomers}
            disabled={loadingBlocked}
            className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto shadow-2xs"
            title="تحديث قائمة المحظورين"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-500 ${loadingBlocked ? 'animate-spin' : ''}`} />
            <span>تحديث القائمة</span>
          </button>
        </div>

        {/* Search input when there are items */}
        {blockedCustomers.length > 0 && (
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={blockedSearchQuery}
              onChange={e => setBlockedSearchQuery(e.target.value)}
              placeholder="البحث باسم العميل أو رقم الهاتف..."
              className="w-full pr-10 pl-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
        )}

        {/* Content list or Empty State */}
        {loadingBlocked && blockedCustomers.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <RotateCw className="w-4 h-4 animate-spin text-indigo-600" />
            <span>جاري استرجاع قائمة العملاء المحظورين...</span>
          </div>
        ) : blockedCustomers.length === 0 ? (
          <div className="p-8 sm:p-10 bg-emerald-50/40 border border-emerald-200/70 rounded-2xl text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-black text-emerald-950">سجل الحظر نظيف تماماً!</h4>
            <p className="text-[11px] text-emerald-800 max-w-md mx-auto leading-relaxed">
              لا يوجد أي عميل محظور في فرعك حالياً. عندما تقوم بحظر أي عميل من شاشة تفاصيل الطلبات، سيظهر هنا مع إمكانية فك الحظر عنه في أي وقت.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {blockedCustomers
              .filter((c: any) => {
                if (!blockedSearchQuery.trim()) return true;
                const q = blockedSearchQuery.trim().toLowerCase();
                return (
                  c.name?.toLowerCase().includes(q) ||
                  c.phone?.toLowerCase().includes(q) ||
                  c.notes?.toLowerCase().includes(q)
                );
              })
              .map((customer: any) => (
                <div
                  key={customer.userId}
                  className="p-4 rounded-2xl border border-rose-200/80 bg-rose-50/20 hover:bg-rose-50/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 font-black text-sm border border-rose-200">
                      {customer.name ? customer.name.slice(0, 1) : <UserX className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-xs text-slate-900">{customer.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                          🚫 محظور
                        </span>
                        {customer.orderCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            {customer.orderCount} طلبات سابقة
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                        <div className="flex items-center gap-1 font-mono font-bold text-slate-700">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span dir="ltr">{customer.phone}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(customer.phone);
                              toast.success('تم نسخ رقم الهاتف');
                            }}
                            className="p-0.5 text-slate-400 hover:text-indigo-600 transition-colors"
                            title="نسخ الرقم"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <span>•</span>
                        <span className="text-[10px] text-slate-400">
                          تاريخ الحظر: {new Date(customer.blockedAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      {customer.notes ? (
                        <div className="text-[11px] text-amber-900 bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200/70 inline-block font-bold">
                          <span className="text-amber-700 ml-1">سبب الحظر / الملاحظة:</span>
                          <span>{customer.notes}</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic block">
                          لا توجد ملاحظة إضافية مسجلة
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmUnblockUser(customer)}
                    disabled={unblockingUserId === customer.userId}
                    className="px-4 py-2 bg-white hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 border border-emerald-300 hover:border-emerald-400 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 shrink-0 self-end sm:self-center"
                    title="فك الحظر عن هذا العميل"
                  >
                    {unblockingUserId === customer.userId ? (
                      <RotateCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>إلغاء الحظر 🔓</span>
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>
      )}

      {/* تأكيد فك الحظر عن العميل */}
      <ConfirmModal
        isOpen={!!confirmUnblockUser}
        title="إلغاء الحظر عن العميل"
        message={`هل أنت متأكد من رغبتك في إلغاء الحظر عن العميل "${confirmUnblockUser?.name}" (${confirmUnblockUser?.phone})؟ سيتمكن من إرسال طلبات جديدة لمطعمك فوراً.`}
        confirmText="نعم، إلغاء الحظر"
        cancelText="تراجع"
        variant="primary"
        loading={!!unblockingUserId}
        onConfirm={handleExecuteUnblock}
        onClose={() => !unblockingUserId && setConfirmUnblockUser(null)}
      />

      {/* تأكيد حذف منطقة التوصيل */}
      <ConfirmModal
        isOpen={!!confirmDeleteZone}
        title="حذف منطقة توصيل"
        message={`هل أنت متأكد من حذف منطقة التوصيل "${confirmDeleteZone?.name}"؟`}
        confirmText="نعم، احذف المنطقة"
        cancelText="إلغاء"
        variant="danger"
        loading={deletingZone}
        onConfirm={handleExecuteDeleteZone}
        onClose={() => !deletingZone && setConfirmDeleteZone(null)}
      />
    </>
  );
};
