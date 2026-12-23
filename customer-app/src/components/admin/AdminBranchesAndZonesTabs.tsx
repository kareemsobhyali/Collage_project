import React from 'react';
import {
  Search,
  FileSpreadsheet,
  Plus,
  Store,
  MapPin,
  Phone,
  Power,
  Trash2,
  Edit2,
  CreditCard,
  Key,
  ArrowUpDown,
  Share2,
  Smartphone,
  UserX,
  CheckCircle,
  Compass,
  Navigation,
  Crosshair,
  Check,
  RotateCw,
  Save,
  ChevronDown,
  Award,
  Calendar,
} from 'lucide-react';
import { api, getFullImageUrl } from '../../services/api';
import { formatDistance } from '../../services/campusLocations';

const SUBSCRIPTION_PLAN_LABELS: Record<string, string> = {
  FREE: 'تجريبي / مجاني',
  MONTHLY: 'باقة شهرية',
  QUARTERLY: 'باقة ربع سنوية',
  YEARLY: 'باقة سنوية',
  COMMISSION: 'نظام العمولة',
  CUSTOM: 'باقة مخصصة',
};

function addDaysToIsoDate(days: number, currentStr?: string | null): string {
  const now = new Date();
  const cur = currentStr ? new Date(currentStr) : null;
  const base = cur && !isNaN(cur.getTime()) && cur.getTime() > now.getTime() ? cur : now;
  const target = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  return target.toISOString().slice(0, 10);
}

export const AdminBranchesAndZonesTabs: React.FC<any> = ({
  activeTab,
  branchSearch,
  verificationSettings,
  setBranchSearch,
  setBulkImportBranch,
  filteredBranches,
  branches,
  setShowAddBranchModal,
  fetchDashboardData,
  getDisplayAddress,
  handleToggleStatus,
  handleDeleteBranch,
  handleOpenEditBranch,
  handleOpenPaymentSettings,
  handleOpenCredentials,
  setReorderMenuBranch,
  handleOpenBlockedCustomers,
  globalZoneSuccessMsg,
  editingGlobalZoneKey,
  setEditingGlobalZoneKey,
  setGlobalZoneName,
  setGlobalZoneLat,
  setGlobalZoneLng,
  setSelectedBranchIdsForZone,
  setBranchCustomFees,
  handleSaveGlobalZone,
  globalZoneName,
  setLocationPickerTarget,
  globalZoneIsDirectional,
  globalZoneDirections,
  handleCaptureGlobalZoneGps,
  globalZoneGpsLoading,
  globalZoneLat,
  globalZoneLng,
  globalZoneRadius,
  setGlobalZoneRadius,
  globalZoneTargetType,
  setGlobalZoneTargetType,
  selectedBranchIdsForZone,
  globalDefaultFee,
  setGlobalDefaultFee,
  branchCustomFees,
  savingGlobalZone,
  aggregatedZones,
  globalZoneSearch,
  setGlobalZoneSearch,
  expandedMasterZoneKey,
  setExpandedMasterZoneKey,
  handleEditGlobalZone,
  handleDeleteGlobalZone,
}) => {
  const [renewModalBranch, setRenewModalBranch] = React.useState<any | null>(null);
  const [renewPlan, setRenewPlan] = React.useState('MONTHLY');
  const [renewDurationDays, setRenewDurationDays] = React.useState('30');
  const [renewExpiresAt, setRenewExpiresAt] = React.useState('');
  const [renewPrice, setRenewPrice] = React.useState('0');
  const [renewCommission, setRenewCommission] = React.useState('0');
  const [renewReactivate, setRenewReactivate] = React.useState(true);
  const [renewNotes, setRenewNotes] = React.useState('');
  const [renewSubmitting, setRenewSubmitting] = React.useState(false);

  const openRenewModal = (branch: any) => {
    setRenewModalBranch(branch);
    setRenewPlan(branch.subscriptionPlan && branch.subscriptionPlan !== 'FREE' ? branch.subscriptionPlan : 'MONTHLY');
    setRenewDurationDays('30');
    setRenewExpiresAt(addDaysToIsoDate(30, branch.subscriptionExpiresAt));
    setRenewPrice(String(branch.subscriptionPrice ?? 0));
    setRenewCommission(String(branch.commissionRate ?? 0));
    setRenewReactivate(true);
    setRenewNotes(branch.subscriptionNotes || '');
  };

  const handleConfirmRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewModalBranch) return;
    try {
      setRenewSubmitting(true);
      await api.renewAdminBranchSubscription(renewModalBranch.id, {
        subscriptionPlan: renewPlan,
        subscriptionPrice: parseFloat(renewPrice) || 0,
        commissionRate: parseFloat(renewCommission) || 0,
        expiresAt: renewExpiresAt.trim() ? renewExpiresAt.trim() : null,
        durationDays: renewDurationDays ? parseInt(renewDurationDays, 10) : undefined,
        reactivate: renewReactivate,
        notes: renewNotes.trim() || undefined,
      });
      setRenewModalBranch(null);
      await fetchDashboardData?.();
    } catch (err: any) {
      alert(err?.message || 'فشل تجديد اشتراك المتجر');
    } finally {
      setRenewSubmitting(false);
    }
  };
  return (
    <>
      {activeTab === 'BRANCHES' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
              <input
                type="text"
                placeholder="ابحث باسم المطعم أو موقعه..."
                value={branchSearch}
                onChange={e => setBranchSearch(e.target.value)}
                className="w-full pr-10 pl-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkImportBranch(filteredBranches[0] || branches[0] || { id: '', name: '' })}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
                title="استيراد وتحديث منيو أي مطعم بالكامل من ملف Excel أو CSV أو نص مباشر"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>استيراد منيو (Excel)</span>
              </button>
              <button
                onClick={() => setShowAddBranchModal(true)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة فرع مطعم جديد</span>
              </button>
            </div>
          </div>

          {/* Branches Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBranches.map((branch: any) => {
              const staffUser = branch.users?.find((u: any) => u.role === 'STAFF') || branch.users?.find((u: any) => u.role !== 'MANAGER');
              const managerUser = branch.users?.find((u: any) => u.role === 'MANAGER');
              const payment = branch.paymentConfig;

              return (
                <div
                  key={branch.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all bg-white shadow-xs hover:shadow-md hover:border-purple-300 flex flex-col justify-between ${
                    branch.isActive
                      ? 'border-slate-200'
                      : 'border-rose-200 bg-rose-50/20 opacity-80'
                  }`}
                >
                  <div>
                    {/* Header: Logo + Info + Actions */}
                    <div className="flex items-start justify-between gap-2.5 mb-3">
                      {/* Right Side: Logo & Info */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {branch.logoUrl ? (
                          <img
                            src={getFullImageUrl(branch.logoUrl)}
                            alt={branch.name}
                            style={{ width: '48px', height: '48px', minWidth: '48px', maxWidth: '48px' }}
                            className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0 bg-slate-50 shadow-2xs"
                          />
                        ) : (
                          <div
                            style={{ width: '48px', height: '48px', minWidth: '48px', maxWidth: '48px' }}
                            className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 shrink-0 shadow-2xs"
                          >
                            <Store className="w-6 h-6" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          {/* Branch Title & Status Badge */}
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="font-black text-sm sm:text-base text-slate-900 leading-snug">
                              {branch.name}
                            </h3>
                            {branch.isActive ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                نشط
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                معطل
                              </span>
                            )}
                            {(() => {
                              const effectiveOn =
                                branch.requireCustomerVerification !== null && branch.requireCustomerVerification !== undefined
                                  ? Boolean(branch.requireCustomerVerification)
                                  : Boolean(verificationSettings?.requireVerificationOnSignup ?? true);
                              const isOverride =
                                branch.requireCustomerVerification !== null && branch.requireCustomerVerification !== undefined;
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                                    effectiveOn
                                      ? 'bg-teal-50 text-teal-800 border-teal-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                  title={
                                    isOverride
                                      ? 'إعداد مخصص لهذا المتجر'
                                      : 'يتبع إعداد التحقق العام للمنصة'
                                  }
                                >
                                  {effectiveOn ? '🔐 التفعيل: مفعّل' : '⚡ التفعيل: معطّل'}
                                  {!isOverride && ' (المنصة)'}
                                </span>
                              );
                            })()}
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                                branch.storeDisplayMode === 'MARKET'
                                  ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                                  : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              }`}
                            >
                              {branch.storeDisplayMode === 'MARKET' ? '🛒 سوبر ماركت' : '🍔 مطعم'}
                            </span>
                            {(() => {
                              const sub = branch.subscriptionStatus;
                              const st = sub?.status || (branch.subscriptionExpiresAt ? (new Date(branch.subscriptionExpiresAt).getTime() <= Date.now() ? 'EXPIRED' : 'ACTIVE') : 'UNLIMITED');
                              const days = sub?.daysRemaining;
                              const expText = branch.subscriptionExpiresAt
                                ? new Date(branch.subscriptionExpiresAt).toLocaleDateString('ar-EG')
                                : '';
                              const cls =
                                st === 'EXPIRED'
                                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                                  : st === 'EXPIRING_SOON'
                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                    : 'bg-purple-50 text-purple-800 border-purple-200';
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${cls}`}
                                  title={expText ? `تاريخ الانتهاء: ${expText}` : 'مفتوح بدون تاريخ انتهاء'}
                                >
                                  <Award className="w-3 h-3" />
                                  <span>
                                    {SUBSCRIPTION_PLAN_LABELS[branch.subscriptionPlan || 'FREE'] || branch.subscriptionPlan}
                                    {st === 'EXPIRED'
                                      ? ' • منتهي!'
                                      : st === 'EXPIRING_SOON'
                                        ? ` • باقي ${days}ي`
                                        : st === 'ACTIVE'
                                          ? ` • باقي ${days}ي`
                                          : ' • مفتوح'}
                                  </span>
                                  {Number(branch.commissionRate || 0) > 0 && (
                                    <span className="font-mono">({branch.commissionRate}%)</span>
                                  )}
                                </span>
                              );
                            })()}
                          </div>

                          {/* Slug pill */}
                          {branch.slug && (
                            <div className="mb-1">
                              <span
                                className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200/80 truncate max-w-full"
                                dir="ltr"
                              >
                                /{branch.slug}
                              </span>
                            </div>
                          )}

                          {/* Address and Phone */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            {branch.address && (
                              <span className="flex items-center gap-1 min-w-0">
                                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[170px]">{getDisplayAddress(branch.address, 'موقع المطعم')}</span>
                              </span>
                            )}
                            {branch.phone && (
                              <a
                                href={`tel:${branch.phone}`}
                                className="flex items-center gap-1 font-mono font-semibold text-slate-600 hover:text-purple-600 transition-colors shrink-0"
                              >
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{branch.phone}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Left Side: Header Controls (Toggle Active + Delete) */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(branch.id, branch.isActive)}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                            branch.isActive
                              ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200'
                              : 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200'
                          }`}
                          title={branch.isActive ? 'إيقاف الفرع مؤقتاً' : 'تفعيل الفرع'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteBranch(branch)}
                          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-colors"
                          title="حذف الفرع"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Meta info grid */}
                    <div className="grid grid-cols-3 gap-2 p-2 bg-slate-50 rounded-xl text-xs mb-2.5 font-mono border border-slate-100">
                      <div className="bg-white p-2 rounded-lg border border-slate-200/80 shadow-2xs">
                        <span className="text-slate-500 block text-[10px] font-sans mb-0.5">رسوم التوصيل:</span>
                        <span className="font-bold text-slate-900 font-mono text-xs">{branch.deliveryFee} ج.م</span>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-purple-200/80 shadow-2xs min-w-0">
                        <span className="text-purple-700 block text-[10px] font-sans font-bold mb-0.5">مدير المطعم:</span>
                        <span className="font-bold text-purple-800 truncate block text-xs" title={managerUser?.username || 'غير معين'}>
                          {managerUser?.username || 'غير معين'}
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-200/80 shadow-2xs min-w-0">
                        <span className="text-slate-500 block text-[10px] font-sans mb-0.5">يوزر الكاشير:</span>
                        <span className="font-bold text-blue-700 truncate block text-xs" title={staffUser?.username || 'غير معين'}>
                          {staffUser?.username || 'غير معين'}
                        </span>
                      </div>
                    </div>

                    {/* Payment methods badges */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-3 p-2 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-500 font-bold shrink-0">طرق الدفع:</span>
                      {payment?.cashEnabled && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] bg-white text-slate-700 font-bold border border-slate-200 shadow-2xs">
                          كاش
                        </span>
                      )}
                      {payment?.vodafoneCashEnabled && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] bg-rose-50 text-rose-700 font-bold border border-rose-200">
                          فودافون كاش
                        </span>
                      )}
                      {payment?.instapayEnabled && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                          إنستاباي
                        </span>
                      )}
                      {payment?.cardEnabled && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                          فيزا/بطاقة
                        </span>
                      )}
                      {!payment?.cashEnabled && !payment?.vodafoneCashEnabled && !payment?.instapayEnabled && !payment?.cardEnabled && (
                        <span className="text-[10px] text-slate-400 italic">لم تحدد بعد</span>
                      )}
                    </div>
                  </div>

                  {/* Action buttons (Responsive 2-col on mobile, 7-col on desktop) */}
                  <div className="pt-2.5 border-t border-slate-100">
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditBranch(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-all border border-slate-200 shadow-2xs active:scale-95"
                        title="تعديل بيانات الفرع"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPaymentSettings(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-amber-50/70 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold transition-all border border-amber-200 shadow-2xs active:scale-95"
                        title="تخصيص طرق الدفع"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>طرق الدفع</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenCredentials(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-purple-50/70 hover:bg-purple-100 text-purple-800 rounded-xl text-xs font-bold transition-all border border-purple-200 shadow-2xs active:scale-95"
                        title="إنشاء وتعديل حساب مدير المطعم (/manager) وحساب الكاشير"
                      >
                        <Key className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>حسابات المدير والكاشير</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBulkImportBranch(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold transition-all border border-emerald-200 shadow-2xs active:scale-95 cursor-pointer"
                        title="استيراد منيو كامل للمطعم من ملف Excel أو CSV مع تنزيل وحفظ الصور تلقائياً على السيرفر"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                        <span>استيراد منيو</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setReorderMenuBranch(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 rounded-xl text-xs font-bold transition-all border border-indigo-200 shadow-2xs active:scale-95 cursor-pointer"
                        title="التحكم في ترتيب عرض الأقسام والأصناف داخل منيو هذا المطعم"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                        <span>ترتيب المنيو</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const origin = typeof window !== 'undefined' ? window.location.origin : '';
                          const link = `${origin}/${branch.slug || branch.id}`;
                          navigator.clipboard.writeText(link);
                          alert(`تم نسخ رابط الطلب المباشر لمطعم (${branch.name}) بنجاح:\n${link}`);
                        }}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all border border-indigo-200 shadow-2xs active:scale-95"
                        title="نسخ الرابط المباشر للمطعم لمشاركته على السوشيال ميديا أو وضعه في بانر"
                      >
                        <Share2 className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                        <span>رابط مباشر</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const origin = typeof window !== 'undefined' ? window.location.origin : '';
                          const apkLink = `${origin}/${branch.slug || branch.id}/apk`;
                          try {
                            navigator.clipboard.writeText(apkLink);
                          } catch {}
                          const openNow = window.confirm(
                            `تم نسخ رابط صفحة تطبيق (${branch.name}) بنجاح! 📲\n\nالرابط المباشر:\n${apkLink}\n\nاضغط "موافق" (OK) لفتح صفحة تثبيت وتوليد التطبيق الآن.`
                          );
                          if (openNow) {
                            window.open(apkLink, '_blank', 'noopener,noreferrer');
                          }
                        }}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 rounded-xl text-xs font-bold transition-all border border-sky-200 shadow-2xs active:scale-95"
                        title="فتح ونسخ رابط صفحة تثبيت وتوليد تطبيق المطعم (APK) المخصص بشعار واسم المطعم"
                      >
                        <Smartphone className="w-3.5 h-3.5 shrink-0 text-sky-600" />
                        <span>تطبيق المطعم</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenBlockedCustomers(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-rose-50/70 hover:bg-rose-100 text-rose-800 rounded-xl text-xs font-bold transition-all border border-rose-200 shadow-2xs active:scale-95"
                        title="عرض وإلغاء حظر العملاء لهذا المطعم"
                      >
                        <UserX className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>المحظورون</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openRenewModal(branch)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-violet-50 hover:bg-violet-100 text-violet-900 rounded-xl text-xs font-black transition-all border border-violet-200 shadow-2xs active:scale-95 cursor-pointer"
                        title="تحديد أو تجديد باقة واشتراك المتجر"
                      >
                        <Calendar className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                        <span>تجديد الاشتراك</span>
                      </button>

                      <button
                        type="button"
                        disabled={branch.apkStatus === 'BUILDING'}
                        onClick={async () => {
                          try {
                            const res = await api.buildAdminBranchApk(branch.id);
                            alert(res?.message || 'تم بدء بناء ملف APK تلقائياً عبر GitHub Actions (يستغرق 2–3 دقائق)');
                            fetchDashboardData?.();
                          } catch (err: any) {
                            alert(err?.message || 'تعذر بدء بناء ملف APK — تأكد من ضبط GITHUB_TOKEN على السيرفر');
                          }
                        }}
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all border shadow-2xs active:scale-95 ${
                          branch.apkStatus === 'READY'
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 cursor-pointer'
                            : branch.apkStatus === 'BUILDING'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 opacity-85 cursor-wait'
                            : branch.apkStatus === 'FAILED'
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200 cursor-pointer'
                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200 cursor-pointer'
                        }`}
                        title={branch.apkError || 'توليد أو تحديث ملف APK المخصص لهذا المتجر تلقائياً'}
                      >
                        <Smartphone className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {branch.apkStatus === 'READY'
                            ? `تحديث APK${branch.apkSizeBytes ? ` (${(branch.apkSizeBytes / 1048576).toFixed(1)} MB)` : ''}`
                            : branch.apkStatus === 'BUILDING'
                            ? 'جاري بناء APK...'
                            : branch.apkStatus === 'FAILED'
                            ? 'إعادة بناء APK'
                            : 'بناء APK'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Central Delivery Zones Management */}
      {activeTab === 'DELIVERY_ZONES' && (
        <div className="space-y-6 animate-fadeIn pb-32 sm:pb-12">
          {/* Page Header Banner */}
          <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 p-5 sm:p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
            <div className="absolute -left-10 -bottom-10 w-44 h-44 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-purple-300 border border-white/10 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-black">إدارة مناطق ونطاقات التوصيل المركزية</h1>
                  <p className="text-xs text-purple-200 mt-0.5">
                    حدد المناطق على الخريطة واربطها بجميع المطاعم أو بمطاعم محددة، مع تخصيص سعر توصيل خاص بكل مطعم
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Success Notification Alert */}
          {globalZoneSuccessMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-black flex items-center gap-2 shadow-sm animate-fadeIn">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{globalZoneSuccessMsg}</span>
            </div>
          )}

          {/* Grid: 2 Columns on desktop (Add/Edit Form on Right, Existing Master Zones on Left) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* 1. Zone Builder Card (Col 5 / 12) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                      <Plus className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-black text-slate-900">
                      {editingGlobalZoneKey ? `تعديل منطقة: ${editingGlobalZoneKey}` : 'إضافة منطقة توصيل جديدة'}
                    </h2>
                  </div>
                  {editingGlobalZoneKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGlobalZoneKey(null);
                        setGlobalZoneName('');
                        setGlobalZoneLat('');
                        setGlobalZoneLng('');
                        setSelectedBranchIdsForZone([]);
                        setBranchCustomFees({});
                      }}
                      className="text-[11px] text-slate-500 hover:text-slate-800 font-bold transition-colors cursor-pointer"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveGlobalZone} className="space-y-4">
                  {/* Zone Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      اسم المنطقة أو الحي <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: الحي الأول، حي الزهور، الجامعة..."
                      value={globalZoneName}
                      onChange={e => setGlobalZoneName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-bold focus:bg-white focus:border-purple-500 focus:outline-none transition-all"
                    />
                  </div>

                  {/* Map Open Button */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setLocationPickerTarget('GLOBAL_ZONE')}
                      className="w-full py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer shadow-2xs"
                    >
                      <MapPin className="w-4 h-4 text-indigo-600" />
                      <span>🗺️ فتح الخريطة لتحديد الموقع ونطاق التغطية الدائري والاتجاهات</span>
                    </button>

                    {globalZoneIsDirectional && globalZoneDirections && (
                      <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs flex items-center justify-between gap-2 mt-2">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-950 min-w-0">
                          <Compass className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span className="truncate">تغطية مخصصة:</span>
                          <span className="font-mono text-[10px] sm:text-[11px] text-indigo-700 truncate">
                            ⬆️ {globalZoneDirections.north > 0 ? formatDistance(globalZoneDirections.north) : 'مغلق 🚫'} | ➡️ {globalZoneDirections.east > 0 ? formatDistance(globalZoneDirections.east) : 'مغلق 🚫'} | ⬇️ {globalZoneDirections.south > 0 ? formatDistance(globalZoneDirections.south) : 'مغلق 🚫'} | ⬅️ {globalZoneDirections.west > 0 ? formatDistance(globalZoneDirections.west) : 'مغلق 🚫'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLocationPickerTarget('GLOBAL_ZONE')}
                          className="text-[11px] font-black text-indigo-700 hover:text-indigo-900 underline shrink-0 cursor-pointer"
                        >
                          تعديل الخريطة
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Geo Settings Toggle / Coords */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 min-w-0">
                        <Navigation className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span className="truncate">إحداثيات ونطاق المنطقة (اختياري):</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleCaptureGlobalZoneGps}
                        disabled={globalZoneGpsLoading}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Crosshair className={`w-3 h-3 text-emerald-600 ${globalZoneGpsLoading ? 'animate-spin' : ''}`} />
                        <span>{globalZoneGpsLoading ? 'سحب...' : 'موقعي الحالي'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] text-slate-500 block mb-0.5">خط العرض (Lat)</span>
                        <input
                          type="text"
                          placeholder="30.0275"
                          value={globalZoneLat}
                          onChange={e => setGlobalZoneLat(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block mb-0.5">خط الطول (Lng)</span>
                        <input
                          type="text"
                          placeholder="31.2110"
                          value={globalZoneLng}
                          onChange={e => setGlobalZoneLng(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                        />
                      </div>
                    </div>

                    {/* Radius selector & manual input */}
                    <div className="pt-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] text-slate-700 font-bold">نصف قطر التغطية التلقائية:</span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {[
                          { label: '500 م', val: '500' },
                          { label: '1 كم', val: '1000' },
                          { label: '1.5 كم', val: '1500' },
                          { label: '2 كم', val: '2000' },
                          { label: '3 كم', val: '3000' },
                          { label: '5 كم', val: '5000' },
                        ].map(p => (
                          <button
                            key={p.val}
                            type="button"
                            onClick={() => setGlobalZoneRadius(p.val)}
                            className={`py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer text-center ${
                              globalZoneRadius === p.val
                                ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                      {/* Manual range input with inline conversion badge */}
                      <div className="relative mt-2">
                        <input
                          type="number"
                          min="50"
                          step="50"
                          placeholder="أو اكتب النطاق يدوياً بالمتر (مثال: 1500)..."
                          value={globalZoneRadius}
                          onChange={e => setGlobalZoneRadius(e.target.value)}
                          className="w-full pr-3 pl-20 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:bg-white focus:border-purple-500 focus:outline-none"
                        />
                        <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-lg pointer-events-none font-mono">
                          <span>{parseFloat(globalZoneRadius) >= 1000 ? `${(parseFloat(globalZoneRadius) / 1000).toFixed(2)} كم` : `${globalZoneRadius || 0} م`}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Target Branches Selection */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-700">
                      المطاعم المرتبطة بهذه المنطقة:
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGlobalZoneTargetType('ALL');
                          setSelectedBranchIdsForZone(branches.map((b: any) => b.id));
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          globalZoneTargetType === 'ALL'
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>جميع المطاعم ({branches.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGlobalZoneTargetType('SPECIFIC')}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          globalZoneTargetType === 'SPECIFIC'
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>مطاعم محددة</span>
                      </button>
                    </div>

                    {globalZoneTargetType === 'SPECIFIC' && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                        <div className="text-[10px] text-slate-500 font-bold mb-1">اختر المطاعم التي تخدم هذه المنطقة:</div>
                        <div className="space-y-1">
                          {branches.map((b: any) => {
                            const isSelected = selectedBranchIdsForZone.includes(b.id);
                            return (
                              <label
                                key={b.id}
                                className={`flex items-center gap-2 p-1.5 rounded-lg border cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-purple-50/70 border-purple-200 text-purple-900 font-bold'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {
                                    setSelectedBranchIdsForZone((prev: string[]) =>
                                      isSelected ? prev.filter(id => id !== b.id) : [...prev, b.id]
                                    );
                                  }}
                                  className="rounded text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
                                />
                                <span className="text-xs truncate">{b.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Custom Fees per Branch */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        تحديد رسوم التوصيل لكل مطعم:
                      </label>
                    </div>

                    {/* Default Fee Quick Filler */}
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-[11px] font-bold text-slate-600 shrink-0">سعر موحد:</span>
                        <div className="relative w-20 shrink-0">
                          <input
                            type="number"
                            min="0"
                            value={globalDefaultFee}
                            onChange={e => setGlobalDefaultFee(e.target.value)}
                            className="w-full pr-2 pl-7 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                          />
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold pointer-events-none">ج.م</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const feeVal = globalDefaultFee || '15';
                          const targetBranches = globalZoneTargetType === 'ALL'
                            ? branches
                            : branches.filter((b: any) => selectedBranchIdsForZone.includes(b.id));
                          const fees: Record<string, string> = { ...branchCustomFees };
                          targetBranches.forEach((b: any) => {
                            fees[b.id] = feeVal;
                          });
                          setBranchCustomFees(fees);
                        }}
                        className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-black transition-colors cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
                      >
                        تطبيق على الكل
                      </button>
                    </div>

                    {/* Per-branch custom fee inputs */}
                    <div className="max-h-56 overflow-y-auto space-y-1.5 p-2 bg-slate-50/50 rounded-2xl border border-slate-200 custom-scrollbar">
                      {(globalZoneTargetType === 'ALL' ? branches : branches.filter((b: any) => selectedBranchIdsForZone.includes(b.id))).map((b: any) => {
                        const currentFee = branchCustomFees[b.id] ?? globalDefaultFee ?? '15';
                        return (
                          <div
                            key={b.id}
                            className="flex items-center justify-between gap-2 p-2 bg-white rounded-xl border border-slate-200/80 shadow-2xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {b.logoUrl ? (
                                <img src={getFullImageUrl(b.logoUrl)} alt="" className="w-7 h-7 rounded-lg object-cover border border-slate-200" />
                              ) : (
                                <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-[10px] font-black border border-purple-100">
                                  {b.name[0]}
                                </div>
                              )}
                              <span className="text-xs font-black text-slate-800 truncate">{b.name}</span>
                            </div>
                            <div className="relative w-24 shrink-0">
                              <input
                                type="number"
                                min="0"
                                value={currentFee}
                                onChange={e => {
                                  const val = e.target.value;
                                  setBranchCustomFees((prev: Record<string, string>) => ({ ...prev, [b.id]: val }));
                                }}
                                className="w-full pr-2 pl-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-purple-500 text-center"
                              />
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold pointer-events-none">
                                ج.م
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingGlobalZone}
                      className="w-full py-3 bg-purple-600 hover:bg-purple-700 active:scale-98 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {savingGlobalZone ? (
                        <>
                          <RotateCw className="w-4 h-4 animate-spin" />
                          <span>جاري حفظ وتحديث المطاعم...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>{editingGlobalZoneKey ? '✓ حفظ تحديثات المنطقة والأسعار' : '💾 حفظ وتطبيق المنطقة على المطاعم'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* 2. Master Zones Explorer (Col 7 / 12) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span>المناطق المسجلة في المنظومة</span>
                      <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full text-xs font-mono font-black">
                        {aggregatedZones.length}
                      </span>
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      استعرض كافة المناطق المعتمدة وأسعار التوصيل المحددة لكل مطعم مع خيارات التعديل والحذف السريع
                    </p>
                  </div>
                  {/* Quick Search */}
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="ابحث عن منطقة..."
                      value={globalZoneSearch}
                      onChange={e => setGlobalZoneSearch(e.target.value)}
                      className="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                {aggregatedZones.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                    <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
                    <div className="text-xs font-bold text-slate-600">لم يتم إضافة مناطق توصيل موحدة بعد</div>
                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                      استخدم النموذج الموجود على اليمين لإضافة منطقتك الأولى وتحديد موقعها على الخريطة وربطها بالمطاعم.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {aggregatedZones
                      .filter((z: any) => !globalZoneSearch.trim() || z.cleanName.toLowerCase().includes(globalZoneSearch.toLowerCase()))
                      .map((zone: any) => {
                        const isExpanded = expandedMasterZoneKey === zone.cleanName;
                        return (
                          <div
                            key={zone.cleanName}
                            className="border border-slate-200 rounded-2xl bg-white hover:border-purple-200 transition-all shadow-2xs overflow-hidden"
                          >
                            {/* Zone Header Row */}
                            <div className="p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-100">
                                  <MapPin className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-black text-slate-900">{zone.cleanName}</span>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-100 font-mono">
                                      يخدمها {zone.branches.length} {zone.branches.length === 1 ? 'مطعم' : 'مطاعم'}
                                    </span>
                                    {zone.lat && zone.lng ? (
                                      <>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                          <span>📍 نطاق {(zone.radiusMeters ? zone.radiusMeters / 1000 : 1.5).toFixed(1)} كم</span>
                                        </span>
                                        {zone.isDirectional && (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                                            <Compass className="w-3 h-3 text-purple-600" />
                                            <span>اتجاهات مخصصة</span>
                                          </span>
                                        )}
                                      </>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                                        بدون إحداثيات
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                                    <span>متوسط رسوم التوصيل:</span>
                                    <span className="font-mono font-bold text-slate-700">
                                      {zone.branches.length > 0
                                        ? (zone.branches.reduce((acc: number, b: any) => acc + b.fee, 0) / zone.branches.length).toFixed(0)
                                        : 0} ج.م
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="w-full sm:w-auto pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-1.5">
                                {/* Map & Expand Buttons */}
                                <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleEditGlobalZone(zone);
                                      setLocationPickerTarget('GLOBAL_ZONE');
                                    }}
                                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-98"
                                    title="فتح الخريطة وعرض نطاق التغطية الدائري أو المخصص لهذه المنطقة"
                                  >
                                    <MapPin className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
                                    <span className="truncate">الخريطة والنطاق</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedMasterZoneKey(isExpanded ? null : zone.cleanName)}
                                    className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-98"
                                    title={isExpanded ? 'إخفاء قائمة المطاعم' : 'عرض تفاصيل أسعار ومطاعم هذه المنطقة'}
                                  >
                                    <span className="truncate">
                                      {isExpanded ? 'إخفاء المطاعم' : (
                                        <>
                                          <span>عرض المطاعم</span>
                                          <span className="hidden md:inline"> والأسعار</span>
                                        </>
                                      )}
                                    </span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 text-slate-500 ${isExpanded ? 'rotate-180' : ''}`} />
                                  </button>
                                </div>

                                {/* Edit & Delete Buttons */}
                                <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleEditGlobalZone(zone)}
                                    className="px-3 py-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-98"
                                    title="تعديل هذه المنطقة وأسعارها"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                                    <span>تعديل</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGlobalZone(zone.cleanName)}
                                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-98"
                                    title="حذف هذه المنطقة من كافة المطاعم"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                                    <span>حذف</span>
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Expanded Section: Linked branches list with custom fees */}
                            {isExpanded && (
                              <div className="p-3 bg-slate-50/80 border-t border-slate-100 space-y-2 animate-fadeIn">
                                <div className="text-[11px] font-bold text-slate-600">
                                  المطاعم التي تقدم التوصيل إلى "{zone.cleanName}" ورسوم كل مطعم:
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {zone.branches.map((b: any) => (
                                    <div
                                      key={b.branchId}
                                      className="p-2 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-2 shadow-2xs"
                                    >
                                      <span className="text-xs font-bold text-slate-800 truncate">{b.branchName}</span>
                                      <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded-md text-xs font-mono font-black shrink-0">
                                        {b.fee} ج.م
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Renew / Update Branch Subscription (SaaS Billing) */}
      {renewModalBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
          <form
            onSubmit={handleConfirmRenew}
            className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden"
            dir="rtl"
          >
            <div className="px-5 py-4 border-b border-slate-100 bg-violet-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-violet-700" />
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    إدارة وتجديد اشتراك المتجر
                  </h3>
                  <p className="text-[11px] text-violet-700 font-bold">{renewModalBranch.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRenewModalBranch(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">الباقة</label>
                  <select
                    value={renewPlan}
                    onChange={(e) => setRenewPlan(e.target.value)}
                    className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    <option value="FREE">تجريبي / مجاني</option>
                    <option value="MONTHLY">باقة شهرية</option>
                    <option value="QUARTERLY">ربع سنوية</option>
                    <option value="YEARLY">سنوية</option>
                    <option value="COMMISSION">نسبة عمولة</option>
                    <option value="CUSTOM">مخصصة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">سعر التجديد (ج.م)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={renewPrice}
                    onChange={(e) => setRenewPrice(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">العمولة %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={renewCommission}
                    onChange={(e) => setRenewCommission(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1.5">تمديد سريع للمدة:</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    { label: '+30 يوم', days: 30 },
                    { label: '+90 يوم', days: 90 },
                    { label: '+180 يوم', days: 180 },
                    { label: '+365 يوم', days: 365 },
                  ].map((d) => (
                    <button
                      key={d.days}
                      type="button"
                      onClick={() => {
                        setRenewDurationDays(String(d.days));
                        setRenewExpiresAt(addDaysToIsoDate(d.days, renewModalBranch.subscriptionExpiresAt));
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-black cursor-pointer ${
                        renewDurationDays === String(d.days) && renewExpiresAt
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setRenewDurationDays('');
                      setRenewExpiresAt('');
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-black cursor-pointer ${
                      !renewExpiresAt
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    مفتوح بدون انتهاء
                  </button>
                </div>

                <label className="block text-[10px] font-bold text-slate-600 mb-1">أو حدد تاريخ الانتهاء يدوياً:</label>
                <input
                  type="date"
                  value={renewExpiresAt}
                  onChange={(e) => {
                    setRenewExpiresAt(e.target.value);
                    setRenewDurationDays('');
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900"
                />
              </div>

              <label className="flex items-center justify-between gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer font-bold text-emerald-900">
                <span>✅ إعادة تفعيل المتجر وفتحه تلقائياً بعد التجديد</span>
                <input
                  type="checkbox"
                  checked={renewReactivate}
                  onChange={(e) => setRenewReactivate(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </label>

              <input
                type="text"
                value={renewNotes}
                onChange={(e) => setRenewNotes(e.target.value)}
                placeholder="ملاحظات التجديد (اختياري)"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenewModalBranch(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={renewSubmitting}
                className="px-5 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{renewSubmitting ? 'جاري التجديد...' : 'تأكيد وحفظ الاشتراك'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
