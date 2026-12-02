import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  Power,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
  Trash2,
  Unlink,
  Zap,
} from 'lucide-react';
import { api } from '../../services/api';

type BranchVerificationMode = 'INHERIT' | 'ENABLED' | 'DISABLED';

interface BranchWhatsAppAccount {
  id: string;
  name: string;
  phoneNumber: string | null;
  isConnected: boolean;
  isInitializing: boolean;
  qrCode: string | null;
  isActive: boolean;
  sendOtp: boolean;
  sendCustomerOrders: boolean;
  sendAdminAlerts: boolean;
  createdAt: string;
}

interface BranchVerificationWhatsAppState {
  branchSetting: boolean | null;
  globalSetting: boolean;
  effectiveEnabled: boolean;
  platformHasOtp: boolean;
  accounts: BranchWhatsAppAccount[];
}

interface BranchWhatsAppTabProps {
  branchName: string;
}

const MAX_BRANCH_ACCOUNTS = 3;

const resolveModeFromSetting = (setting: boolean | null): BranchVerificationMode => {
  if (setting === true) return 'ENABLED';
  if (setting === false) return 'DISABLED';
  return 'INHERIT';
};

export const BranchWhatsAppTab: React.FC<BranchWhatsAppTabProps> = ({ branchName }) => {
  const [data, setData] = useState<BranchVerificationWhatsAppState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [savingMode, setSavingMode] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [newName, setNewName] = useState<string>('');
  const [newSendOtp, setNewSendOtp] = useState<boolean>(true);
  const [newSendCustomerOrders, setNewSendCustomerOrders] = useState<boolean>(true);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const fetchStatus = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await api.getBranchVerificationWhatsApp();
      setData(res);
    } catch (err: any) {
      if (!silent) {
        showFeedback('error', err?.message || 'تعذر تحميل إعدادات الواتساب والتفعيل للمتجر');
      }
    } finally {
      setLoading(false);
      if (!silent) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus(true);
  }, [fetchStatus]);

  useEffect(() => {
    const hasPendingConnection = Boolean(
      data?.accounts?.some((acc: BranchWhatsAppAccount) => !acc.isConnected || acc.isInitializing),
    );
    if (!hasPendingConnection) return;

    const timer = window.setInterval(() => {
      fetchStatus(true);
    }, 3000);

    return () => window.clearInterval(timer);
  }, [data?.accounts, fetchStatus]);

  const handleModeChange = async (mode: BranchVerificationMode) => {
    if (savingMode) return;
    setSavingMode(true);
    setFeedback(null);
    try {
      const res = await api.updateBranchVerificationSettings(mode);
      setData((prev: BranchVerificationWhatsAppState | null) =>
        prev
          ? {
              ...prev,
              branchSetting: res.branchSetting,
              globalSetting: res.globalSetting,
              effectiveEnabled: res.effectiveEnabled,
            }
          : prev,
      );
      showFeedback('success', res.message || 'تم تحديث إعداد تفعيل العملاء للمتجر بنجاح');
    } catch (err: any) {
      showFeedback('error', err?.message || 'فشل تحديث إعداد التفعيل');
    } finally {
      setSavingMode(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setFeedback(null);
    try {
      const trimmedName = newName.trim();
      const res = await api.createBranchWhatsAppAccount({
        name: trimmedName || `واتساب ${branchName}`,
        sendOtp: newSendOtp,
        sendCustomerOrders: newSendCustomerOrders,
      });
      if (res.success) {
        setNewName('');
        setNewSendOtp(true);
        setNewSendCustomerOrders(true);
        showFeedback('success', 'تم إنشاء جلسة الواتساب. امسح رمز QR الظاهر أدناه لربط رقم متجرك.');
        await fetchStatus(true);
      }
    } catch (err: any) {
      showFeedback('error', err?.message || 'تعذر إضافة رقم الواتساب للمتجر');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleAccountField = async (
    account: BranchWhatsAppAccount,
    field: 'isActive' | 'sendOtp' | 'sendCustomerOrders',
  ) => {
    if (busyId) return;
    setBusyId(account.id);
    setFeedback(null);
    try {
      await api.updateBranchWhatsAppAccount(account.id, {
        [field]: !account[field],
      });
      await fetchStatus(true);
      showFeedback('success', 'تم تحديث صلاحيات الرقم بنجاح');
    } catch (err: any) {
      showFeedback('error', err?.message || 'تعذر تحديث إعدادات الرقم');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefreshQr = async (accountId: string) => {
    if (busyId) return;
    setBusyId(accountId);
    setFeedback(null);
    try {
      const res = await api.refreshBranchWhatsAppQr(accountId);
      showFeedback('success', res.message || 'جاري توليد رمز QR جديد...');
      await fetchStatus(true);
    } catch (err: any) {
      showFeedback('error', err?.message || 'تعذر تحديث رمز QR');
    } finally {
      setBusyId(null);
    }
  };

  const handleDisconnect = async (accountId: string) => {
    if (busyId) return;
    setBusyId(accountId);
    setFeedback(null);
    try {
      const res = await api.disconnectBranchWhatsAppAccount(accountId);
      showFeedback('success', res.message || 'تم فصل اتصال الرقم بنجاح');
      await fetchStatus(true);
    } catch (err: any) {
      showFeedback('error', err?.message || 'تعذر فصل الاتصال');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (accountId: string) => {
    if (busyId) return;
    setBusyId(accountId);
    setFeedback(null);
    try {
      const res = await api.deleteBranchWhatsAppAccount(accountId);
      setConfirmDeleteId(null);
      showFeedback('success', res.message || 'تم حذف الرقم بنجاح');
      await fetchStatus(true);
    } catch (err: any) {
      showFeedback('error', err?.message || 'تعذر حذف الرقم');
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-bold">جاري تحميل إعدادات الواتساب وتفعيل الحسابات...</p>
      </div>
    );
  }

  const currentMode = resolveModeFromSetting(data?.branchSetting ?? null);
  const accounts = data?.accounts || [];
  const hasBranchOtpReady = accounts.some(
    (acc: BranchWhatsAppAccount) => acc.isConnected && acc.isActive && acc.sendOtp,
  );
  const canAddMore = accounts.length < MAX_BRANCH_ACCOUNTS;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-sm font-bold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs px-2.5 py-1 rounded-lg bg-white/70 hover:bg-white transition-colors"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Top Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                تفعيل العملاء الجدد وواتساب {branchName}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                تحكم في طلب كود التفعيل عند تسجيل العميل لأول مرة في متجرك، واربط رقم واتساب الخاص بمطعمك لإرسال الأكواد وإشعارات الطلبات.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchStatus(false)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>تحديث الحالة</span>
          </button>
        </div>

        {/* Status Pills */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div
            className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
              data?.effectiveEnabled
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-amber-50/70 border-amber-200 text-amber-900'
            }`}
          >
            {data?.effectiveEnabled ? (
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Zap className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div>
              <div className="text-[11px] font-bold opacity-75">الحالة الفعلية لمتجرك الآن</div>
              <div className="text-xs sm:text-sm font-black">
                {data?.effectiveEnabled ? 'التفعيل بكود واتساب مفعّل' : 'التفعيل الفوري بدون كود'}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center gap-3 text-slate-800">
            <Globe className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <div className="text-[11px] font-bold text-slate-500">إعداد المنصة العام</div>
              <div className="text-xs sm:text-sm font-black">
                {data?.globalSetting ? 'التفعيل مفعّل على المنصة' : 'التفعيل معطّل على المنصة'}
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
              hasBranchOtpReady
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-slate-50/70 border-slate-200 text-slate-800'
            }`}
          >
            <Smartphone
              className={`w-5 h-5 shrink-0 ${hasBranchOtpReady ? 'text-emerald-600' : 'text-slate-500'}`}
            />
            <div>
              <div className="text-[11px] font-bold opacity-75">مرسل أكواد متجرك</div>
              <div className="text-xs sm:text-sm font-black">
                {hasBranchOtpReady
                  ? 'رقم متجرك متصل وجاهز ✅'
                  : data?.platformHasOtp
                    ? 'يستخدم واتساب المنصة كاحتياطي'
                    : 'لا يوجد رقم واتساب متصل حالياً'}
              </div>
            </div>
          </div>
        </div>

        {/* Warning when OTP is enabled but no WhatsApp session is available */}
        {data?.effectiveEnabled && !hasBranchOtpReady && !data?.platformHasOtp && (
          <div className="mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              تنبيه مهم: التفعيل مطلوب للعملاء الجدد حالياً، ولا يوجد رقم واتساب متصل لمتجرك أو للمنصة. يرجى ربط رقم واتساب أدناه أو تعطيل التفعيل مؤقتاً حتى لا يتوقف تسجيل العملاء.
            </span>
          </div>
        )}
      </div>

      {/* Section 1: Store Verification Policy Selector */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>سياسة التحقق عند إنشاء حساب العميل لأول مرة</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              اختر ما إذا كان عملاء متجرك يحتاجون تأكيد رقم الهاتف بكود واتساب عند التسجيل لأول مرة.
            </p>
          </div>
          {savingMode && <Loader2 className="w-5 h-5 animate-spin text-emerald-600 shrink-0" />}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleModeChange('ENABLED')}
            className={`text-right p-4 rounded-2xl border-2 transition-all ${
              currentMode === 'ENABLED'
                ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700">
                <Store className="w-4 h-4" />
                مفعّل لمتجري
              </span>
              {currentMode === 'ENABLED' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
              يتطلب إرسال كود تفعيل عبر الواتساب لأي عميل يسجل لأول مرة في متجرك (مستقل عن المنصة).
            </p>
          </button>

          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleModeChange('DISABLED')}
            className={`text-right p-4 rounded-2xl border-2 transition-all ${
              currentMode === 'DISABLED'
                ? 'border-amber-500 bg-amber-50/70 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-700">
                <Zap className="w-4 h-4" />
                معطّل (دخول فوري)
              </span>
              {currentMode === 'DISABLED' && (
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
              )}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
              يتم تفعيل حساب العميل وتسجيل دخوله فوراً عند التسجيل لأول مرة دون طلب كود تحقق.
            </p>
          </button>

          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleModeChange('INHERIT')}
            className={`text-right p-4 rounded-2xl border-2 transition-all ${
              currentMode === 'INHERIT'
                ? 'border-indigo-500 bg-indigo-50/70 shadow-sm'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700">
                <Globe className="w-4 h-4" />
                حسب إعداد المنصة
              </span>
              {currentMode === 'INHERIT' && (
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              )}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
              يتبع الإعداد العام للمنصة تلقائياً (حالياً:{' '}
              <strong className="text-slate-900">
                {data?.globalSetting ? 'مفعّل' : 'معطّل'}
              </strong>
              ).
            </p>
          </button>
        </div>
      </div>

      {/* Section 2: Store WhatsApp Accounts Linking */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-600" />
              <span>أرقام الواتساب المربوطة بمتجرك ({accounts.length}/{MAX_BRANCH_ACCOUNTS})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>أرقام متجرك معزولة تماماً وتُستخدم فقط لإرسال أكواد التفعيل وإشعارات الطلبات لعملاء متجرك.</span>
            </p>
          </div>
        </div>

        {/* Add New Store WhatsApp Form */}
        {canAddMore ? (
          <form
            onSubmit={handleCreateAccount}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewName(e.target.value)}
                placeholder={`اسم الجلسة (مثال: واتساب ${branchName})`}
                maxLength={50}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black shadow-sm transition-colors disabled:opacity-50 shrink-0"
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>ربط رقم واتساب جديد</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newSendOtp}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewSendOtp(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>إرسال أكواد التفعيل للعملاء (OTP)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newSendCustomerOrders}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setNewSendCustomerOrders(e.target.checked)
                  }
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>إرسال تحديثات الطلبات للعملاء</span>
              </label>
            </div>
          </form>
        ) : (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
            وصلت للحد الأقصى ({MAX_BRANCH_ACCOUNTS} أرقام واتساب لهذا المتجر). يمكنك حذف أو تحديث أحد الأرقام أدناه.
          </div>
        )}

        {/* Accounts List */}
        {accounts.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
            <QrCode className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-black text-slate-700">لم يتم ربط أي رقم واتساب للمتجر بعد</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              أضف رقماً جديداً أعلاه ثم امسح كود QR من تطبيق واتساب على هاتفك ليتم إرسال أكواد التفعيل باسم ورقم مطعمك.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {accounts.map((acc: BranchWhatsAppAccount) => {
              const isBusy = busyId === acc.id;
              return (
                <div
                  key={acc.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-4 ${
                    acc.isConnected
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-black text-slate-900">{acc.name}</h4>
                        {acc.isConnected ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            متصل وجاهز
                          </span>
                        ) : acc.qrCode ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-100 text-blue-700">
                            <QrCode className="w-3 h-3" />
                            بانتظار مسح الكود
                          </span>
                        ) : acc.isInitializing ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-700">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            جاري التجهيز...
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 text-slate-600">
                            غير متصل
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-bold text-slate-500 mt-1" dir="ltr">
                        {acc.phoneNumber ? `+${acc.phoneNumber}` : 'لم يتم مسح كود الربط بعد'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleAccountField(acc, 'isActive')}
                        title={acc.isActive ? 'إيقاف الرقم مؤقتاً' : 'تفعيل الرقم'}
                        className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                          acc.isActive
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        <Power className="w-4 h-4" />
                      </button>

                      {confirmDeleteId === acc.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(acc.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(acc.id)}
                          title="حذف الرقم"
                          className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Permission Toggles */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleAccountField(acc, 'sendOtp')}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                        acc.sendOtp
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      <span>أكواد التفعيل (OTP)</span>
                      <span className="text-[10px] font-black">
                        {acc.sendOtp ? 'مفعّل' : 'متوقف'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleAccountField(acc, 'sendCustomerOrders')}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                        acc.sendCustomerOrders
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      <span>إشعارات الطلبات</span>
                      <span className="text-[10px] font-black">
                        {acc.sendCustomerOrders ? 'مفعّل' : 'متوقف'}
                      </span>
                    </button>
                  </div>

                  {/* QR Linking Area or Connected Actions */}
                  {!acc.isConnected ? (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center gap-3">
                      {acc.qrCode ? (
                        <>
                          <div className="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm">
                            {acc.qrCode.startsWith('data:image') ? (
                              <img
                                src={acc.qrCode}
                                alt={`QR Code - ${acc.name}`}
                                className="w-48 h-48 object-contain"
                              />
                            ) : (
                              <div className="w-48 h-48 flex items-center justify-center p-2 text-[10px] break-all font-mono text-slate-700">
                                {acc.qrCode}
                              </div>
                            )}
                          </div>
                          <p className="text-[11px] font-bold text-slate-600 leading-relaxed">
                            افتح تطبيق <strong className="text-emerald-700">WhatsApp</strong> على هاتفك ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز ثم وجّه الكاميرا للكود.
                          </p>
                        </>
                      ) : (
                        <div className="py-6 flex flex-col items-center gap-2 text-slate-500">
                          {acc.isInitializing ? (
                            <>
                              <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
                              <span className="text-xs font-bold">جاري تجهيز رمز QR...</span>
                            </>
                          ) : (
                            <>
                              <QrCode className="w-8 h-8 text-slate-400" />
                              <span className="text-xs font-bold">اضغط على تحديث QR لتوليد كود الربط</span>
                            </>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRefreshQr(acc.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                        <span>تحديث رمز QR</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-bold text-emerald-700">
                        {acc.isActive
                          ? 'الرقم جاهز لإرسال رسائل متجرك فوراً.'
                          : 'الرقم متصل لكنه متوقف مؤقتاً (اضغط زر الطاقة لتفعيله).'}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDisconnect(acc.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition-colors shrink-0"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>فصل الاتصال</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
