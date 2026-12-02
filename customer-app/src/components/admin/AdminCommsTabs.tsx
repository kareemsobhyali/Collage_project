import React from 'react';
import {
  MessageSquare,
  RefreshCw,
  Plus,
  Store,
  Edit2,
  Trash2,
  AlertCircle,
  Truck,
  CreditCard,
  RotateCw,
  Send,
  CheckCircle,
  Save,
  Smartphone,
  ExternalLink,
  Megaphone,
  Battery,
  Clock,
  Key,
  ShieldCheck,
  CheckCircle2,
  X,
  Users,
  FileSpreadsheet,
  Copy,
  FileUp,
} from 'lucide-react';

export const AdminCommsTabs: React.FC<any> = ({
  activeTab,
  fetchWhatsAppAccounts,
  loadingWhatsApp,
  handleOpenAddWhatsAppAccount,
  whatsAppAccounts,
  setActiveQrAccount,
  handleOpenEditWhatsAppAccount,
  handleDisconnectWhatsAppAccount,
  handleDeleteWhatsAppAccount,
  handleSaveWhatsAppAlertSettings,
  whatsAppAlertSettings,
  setWhatsAppAlertSettings,
  handleTestSendShiftReport,
  testingShiftReport,
  shiftReportTestMsg,
  whatsAppAlertsSaveSuccess,
  savingWhatsAppAlerts,
  loadingWhatsAppAlerts,
  smsOverview,
  fetchSmsGatewayOverview,
  loadingSmsOverview,
  smsSubTab,
  setSmsSubTab,
  handleRegenerateDeviceKey,
  regeneratingKey,
  handleCopyDeviceKey,
  copiedKeyToast,
  handleSaveChannelMode,
  testSmsFeedback,
  handleSendAdminTestSms,
  testSmsPhone,
  setTestSmsPhone,
  testSmsMessage,
  setTestSmsMessage,
  sendingTestSms,
  campaignFeedback,
  setCampaignFeedback,
  campaignInputMode,
  setCampaignInputMode,
  registeredCustomersList,
  handleFetchRegisteredCustomers,
  handleExcelUpload,
  uploadedExcelName,
  excelNumbersList,
  setUploadedExcelName,
  setExcelNumbersList,
  pastedValidNumbers,
  rawPastedNumbers,
  setRawPastedNumbers,
  loadingRegisteredCustomers,
  activeTargetNumbers,
  campaignTitle,
  setCampaignTitle,
  smsCharCount,
  smsPartsPerMsg,
  campaignMessage,
  setCampaignMessage,
  totalSmsQuota,
  handleLaunchCampaign,
  sendingCampaign,
  handleCancelPendingMarketing,
  cancellingCampaign,
  verificationSettings,
  savingVerificationSettings,
  verificationSaveSuccess,
  handleToggleGlobalVerification,
}) => {
  return (
    <>
      {activeTab === 'WHATSAPP' && (
        <div className="space-y-6">
          {/* Quick Platform Signup Verification Policy Banner */}
          <div className="bg-white border-2 border-emerald-200/80 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <h4 className="text-xs sm:text-sm font-black text-slate-900">
                  تفعيل رسائل التحقق عند إنشاء حساب جديد على المنصة (بشكل عام)
                </h4>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  verificationSettings?.requireVerificationOnSignup
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {verificationSettings?.requireVerificationOnSignup ? 'مفعّل' : 'معطّل'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                يمكن تفعيل/تعطيل رسائل التفعيل للمنصة ككل من هنا، كما يمكن لكل مدير مطعم التحكم بها وربط واتساب مطعمه بشكل مستقل من لوحة <code>/manager</code>.
              </p>
              {verificationSaveSuccess && (
                <p className="text-[11px] font-bold text-emerald-700">{verificationSaveSuccess}</p>
              )}
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0 self-end sm:self-center">
              <input
                type="checkbox"
                disabled={savingVerificationSettings}
                checked={Boolean(verificationSettings?.requireVerificationOnSignup)}
                onChange={(e: any) => handleToggleGlobalVerification?.(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-12 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 peer-disabled:opacity-50"></div>
            </label>
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black mb-2">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>بوابة واتساب متعددة الحسابات (Multi-Account WhatsApp Gateway)</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900">إدارة وتخصيص أرقام الواتساب 📱</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl leading-relaxed">
                  يمكنك ربط أكثر من شريحة/رقم واتساب في نفس الوقت، وتخصيص كل رقم لمهمة معينة: إرسال أكواد تفعيل العملاء (OTP)، تنبيهات وتقارير الإدارة، أو تخصيص رقم واتساب مستقل لمطعم معين يرسل طلباته وتقاريره تلقائياً!
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={fetchWhatsAppAccounts}
                  disabled={loadingWhatsApp}
                  className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-2xl transition-all"
                  title="تحديث قائمة الحسابات"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingWhatsApp ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleOpenAddWhatsAppAccount}
                  className="px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>ربط رقم واتساب جديد</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
                <span className="text-[11px] text-slate-500 font-bold block">إجمالي الأرقام المسجلة</span>
                <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">{whatsAppAccounts.length}</span>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-3.5 border border-emerald-200/40">
                <span className="text-[11px] text-emerald-400 font-bold block">الأرقام المتصلة والجاهزة</span>
                <span className="text-xl font-black text-emerald-700 font-mono mt-0.5 block">
                  {whatsAppAccounts.filter((a: any) => a.isConnected).length}
                </span>
              </div>
              <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-200/40">
                <span className="text-[11px] text-amber-400 font-bold block">بانتظار مسح الـ QR</span>
                <span className="text-xl font-black text-amber-800 font-mono mt-0.5 block">
                  {whatsAppAccounts.filter((a: any) => !a.isConnected && a.qrCode).length}
                </span>
              </div>
              <div className="bg-purple-50 rounded-2xl p-3.5 border border-purple-200/40">
                <span className="text-[11px] text-purple-700 font-bold block">أرقام مخصصة لمطاعم</span>
                <span className="text-xl font-black text-purple-700 font-mono mt-0.5 block">
                  {whatsAppAccounts.filter((a: any) => Boolean(a.branchId)).length}
                </span>
              </div>
            </div>

            {whatsAppAccounts.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto text-2xl border border-emerald-500/20">
                  📱
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">لا توجد أرقام واتساب مضافة حالياً</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    ابدأ بربط أول شريحة واتساب لتفعيل إرسال أكواد الـ OTP للعملاء وتنبيهات المطاعم مجاناً!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddWhatsAppAccount}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-600/30 transition-all inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة أول رقم واتساب</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span className="font-bold flex items-center gap-1.5 text-slate-600">
                    <span>الأرقام المسجلة والمربوطة</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-emerald-400 font-mono text-[10px] font-black border border-slate-200">
                      {whatsAppAccounts.length}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500 hidden sm:inline-flex items-center gap-1">
                    <span>اسحب أفقياً للتنقل بين الأرقام ➔</span>
                  </span>
                </div>

                <div className="flex items-stretch gap-4 overflow-x-auto pb-4 pt-1 custom-scrollbar snap-x snap-mandatory scroll-smooth -mx-1 px-1 sm:mx-0 sm:px-0">
                  {whatsAppAccounts.map((acc: any) => (
                    <div
                      key={acc.id}
                      className={`w-[85vw] max-w-[340px] sm:w-[350px] shrink-0 snap-center bg-white border-2 rounded-3xl p-5 flex flex-col justify-between transition-all select-none shadow-sm hover:shadow-md ${
                        acc.isConnected
                          ? 'border-emerald-300 shadow-emerald-50 hover:border-emerald-400'
                          : acc.qrCode
                          ? 'border-amber-300 shadow-amber-50 hover:border-amber-400'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base font-black text-slate-900">{acc.name}</h4>
                              {acc.isDefault && (
                                <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                                  <span>⭐</span>
                                  <span>افتراضي عام</span>
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-mono text-slate-600 block mt-1">
                              {acc.phoneNumber ? `📱 ${acc.phoneNumber}` : '⏳ لم يتم ربط الرقم بعد'}
                            </span>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-black border flex items-center gap-1.5 shrink-0 ${
                              acc.isConnected
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : acc.qrCode
                                ? 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                acc.isConnected ? 'bg-emerald-500' : acc.qrCode ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                            />
                            <span>{acc.isConnected ? 'متصل وجاهز ✅' : acc.qrCode ? 'بانتظار مسح QR ⏳' : 'غير متصل ❌'}</span>
                          </span>
                        </div>

                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                          <span className="text-[11px] font-bold text-slate-600 block">الأدوار والتخصيصات المحددة لهذا الرقم:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {acc.sendOtp && (
                              <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                                <span>🔐</span>
                                <span>أكواد التحقق (OTP)</span>
                              </span>
                            )}
                            {acc.sendAdminAlerts && (
                              <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                                <span>🚨</span>
                                <span>تنبيهات الإدارة والشيفت</span>
                              </span>
                            )}
                            {acc.sendCustomerOrders && (
                              <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                                <span>🍔</span>
                                <span>مراحل وإشعارات الطلب</span>
                              </span>
                            )}
                            {acc.branch ? (
                              <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                                <Store className="w-3 h-3 text-amber-600" />
                                <span>مخصص لمطعم: {acc.branch.name}</span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
                                🌐 عام لكافة المطاعم
                              </span>
                            )}
                          </div>
                        </div>

                        {!acc.isConnected && (
                          <button
                            type="button"
                            onClick={() => setActiveQrAccount(acc)}
                            className="w-full py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
                          >
                            <span>📱</span>
                            <span>مسح رمز QR لربط هذا الرقم (10 ثوانٍ)</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => setActiveQrAccount(acc)}
                          className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                          <span>📷</span>
                          <span>{acc.isConnected ? 'معاينة حالة الربط' : 'عرض كود QR'}</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditWhatsAppAccount(acc)}
                            className="p-2 text-slate-500 hover:text-purple-700 hover:bg-purple-50 rounded-xl transition-colors border border-transparent hover:border-purple-200"
                            title="تعديل الأدوار والتخصيص"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisconnectWhatsAppAccount(acc)}
                            className="p-2 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-xl transition-colors border border-transparent hover:border-amber-200"
                            title="فصل الجلسة / تغيير الشريحة"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWhatsAppAccount(acc)}
                            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-transparent hover:border-rose-200"
                            title="حذف الحساب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-400" />
                  <span>تنبيهات وإشعارات الواتساب للمشرفين والإدارة</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  إرسال رسائل واتساب تلقائية لأرقام الهواتف المحددة عند كنسلة أي مطعم لطلب، أو عند تأخر قبول أي طلب عن 5 دقائق
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-700 border border-purple-500/30 shrink-0 self-start sm:self-auto">
                تنبيهات لحظية ⚡
              </span>
            </div>

            <form onSubmit={handleSaveWhatsAppAlertSettings} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">
                        🚨
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-800">إشعار عند كنسلة/إلغاء الطلب من المطعم</h4>
                        <span className="text-[10px] text-slate-500">تنبيه فوري عند رفض أي مطعم لطلب عميل</span>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={whatsAppAlertSettings.cancellationAlertEnabled}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, cancellationAlertEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-100 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-600"></div>
                    </label>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1.5">
                      أرقام هواتف المشرفين لاستقبال تنبيه الإلغاء
                    </label>
                    <input
                      type="text"
                      value={whatsAppAlertSettings.cancellationAlertPhones}
                      onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, cancellationAlertPhones: e.target.value })}
                      placeholder="مثال: 01012345678, 01123456789"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-600 focus:outline-none focus:border-rose-500 transition-colors font-mono"
                    />
                    <p className="text-[10px] text-slate-500 mt-1.5">
                      يمكنك كتابة رقم واحد أو عدة أرقام مفصولة بفاصلة (، أو ,). ستصلهم رسالة فورا تفيد بأن (المطعم كذا كنسل الطلب رقم كذا بقيمة كذا).
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">
                        ⏳
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-800">إنذار عند تأخر قبول الطلب عن 5 دقائق</h4>
                        <span className="text-[10px] text-slate-500">تنبيه المشرفين إذا تأخر المطعم في الرد</span>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={whatsAppAlertSettings.unacceptedAlertEnabled}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, unacceptedAlertEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-100 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-slate-600 block mb-1.5">
                        أرقام هواتف المشرفين لمتابعة التأخر
                      </label>
                      <input
                        type="text"
                        value={whatsAppAlertSettings.unacceptedAlertPhones}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, unacceptedAlertPhones: e.target.value })}
                        placeholder="مثال: 01012345678, 01123456789"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-600 block mb-1.5">
                        الحد الزمني (دقائق)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="60"
                        value={whatsAppAlertSettings.unacceptedDelayMinutes}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, unacceptedDelayMinutes: parseInt(e.target.value) || 5 })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors text-center font-mono"
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500">
                    يقوم السيرفر بفحص دوري تلقائي؛ في حال مرور المدة دون قبول الطلب من شاشة المطعم، يُرسل إنذار عاجل للأرقام أعلاه للتدخل السريع.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-800 block">
                          تنبيه كابتن التوصيل (الطيار) بالواتساب عند عدم قبول الأوردر
                        </span>
                        <span className="text-[10px] text-slate-500">
                          إرسال رسالة واتساب تلقائية للطيار بتفاصيل الأوردر والمطعم والعنوان في حال تأخر قبوله
                        </span>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={whatsAppAlertSettings.driverUnacceptedAlertEnabled}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, driverUnacceptedAlertEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-100 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-xs font-bold text-slate-600 block mb-1.5">
                        مهلة انتظار قبول الطيار قبل إرسال الواتساب (بالدقائق)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="60"
                        value={whatsAppAlertSettings.driverUnacceptedDelayMinutes}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, driverUnacceptedDelayMinutes: parseInt(e.target.value) || 3 })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors text-center font-mono"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        عند تعيين طيار للطلب، إذا لم يقم بالضغط على &quot;قبول الطلب&quot; في تطبيق الطيار خلال المهلة المحددة، يقوم السيرفر بإرسال رسالة واتساب إلى رقم هاتف الطيار تلقائياً مع تفاصيل الأوردر واسم المطعم وعنوان التوصيل.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-800 block">
                          إرسال التقرير المالي اليومي آلياً عند إغلاق الشيفت
                        </span>
                        <span className="text-[10px] text-slate-500">
                          يُرسل في موعد إغلاق كل مطعم المحدد في لوحة الفروع
                        </span>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={whatsAppAlertSettings.dailyReportEnabled}
                        onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, dailyReportEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-100 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1.5">
                      أرقام هواتف استقبال التقرير المالي اليومي عبر الواتساب
                    </label>
                    <input
                      type="text"
                      value={whatsAppAlertSettings.dailyReportPhones}
                      onChange={(e) => setWhatsAppAlertSettings({ ...whatsAppAlertSettings, dailyReportPhones: e.target.value })}
                      placeholder="أدخل الأرقام مفصولة بفواصل (مثال: 01012345678, 01123456789)"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors font-mono"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      يتضمن التقرير: إجمالي المبيعات، رسوم التوصيل، المبالغ المحصلة كاش والمحافظ، عدد الطلبات المكتملة والملغاة، وقائمة بأعلى الوجبات مبيعاً.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleTestSendShiftReport('ALL')}
                      disabled={testingShiftReport}
                      className="px-4 py-2 bg-indigo-50 hover:bg-indigo-900 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 active:scale-95 shadow-md"
                    >
                      {testingShiftReport ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          <span>جاري الإرسال...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>إرسال تقرير الشيفت الآن (تجربة)</span>
                        </>
                      )}
                    </button>
                  </div>

                  {shiftReportTestMsg && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
                      <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{shiftReportTestMsg}</span>
                    </div>
                  )}
                </div>
              </div>

              {whatsAppAlertsSaveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>تم حفظ وتحديث إعدادات تنبيهات وأرقام الواتساب بنجاح!</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingWhatsAppAlerts || loadingWhatsAppAlerts}
                  className="px-6 h-11 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                >
                  {savingWhatsAppAlerts ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>جاري الحفظ...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>حفظ إعدادات التنبيهات</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'SMS_GATEWAY' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-sky-50 via-indigo-50/50 to-white border border-sky-200/80 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-600 flex items-center justify-center shrink-0 shadow-2xs">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    بوابة رسائل الـ SMS المباشرة (Android SMS Gateway)
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                    smsOverview?.device?.isOnline
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {smsOverview?.device?.isOnline ? '● الهاتف متصل بالخادم' : '○ الهاتف غير متصل'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                  إرسال أكواد تفعيل الحسابات (OTP) واستعادة كلمات المرور لعملائك مباشرة كرسائل SMS عبر شريحة هاتفك بتكلفة الباقة العادية وبدون مصاريف إضافية.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchSmsGatewayOverview}
                disabled={loadingSmsOverview}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSmsOverview ? 'animate-spin' : ''}`} />
                <span>تحديث الحالة</span>
              </button>

              <a
                href="/sms-gateway-client"
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-black shadow-md shadow-sky-600/25 transition-all flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح واجهة الهاتف (/sms-gateway-client)</span>
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              type="button"
              onClick={() => setSmsSubTab('OVERVIEW')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                smsSubTab === 'OVERVIEW'
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>📊 حالة الهاتف والأجهزة والإعدادات</span>
            </button>

            <button
              type="button"
              onClick={() => setSmsSubTab('MARKETING')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                smsSubTab === 'MARKETING'
                  ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md shadow-sky-600/25 ring-2 ring-sky-400'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Megaphone className="w-4 h-4 text-amber-300" />
              <span>📢 حملات الرسائل التسويقية (Excel & أرقام)</span>
              <span className="bg-amber-400 text-amber-950 text-[10px] px-1.5 py-0.2 rounded-full font-black">جديد</span>
            </button>
          </div>

          {smsSubTab === 'OVERVIEW' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
                  <div className="flex items-center justify-between text-slate-500 text-xs">
                    <span>حالة هاتف البوابة</span>
                    <Smartphone className="w-4 h-4 text-sky-500" />
                  </div>
                  <div className="text-sm font-black text-slate-900 truncate">
                    {smsOverview?.device?.deviceName || 'هاتف الإدارة الأساسي'}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <span>آخر اتصال:</span>
                    <span className="font-mono text-slate-700 font-bold">
                      {smsOverview?.device?.lastSeenAt
                        ? new Date(smsOverview.device.lastSeenAt).toLocaleTimeString('ar-EG')
                        : 'لم يتصل بعد'}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
                  <div className="flex items-center justify-between text-slate-500 text-xs">
                    <span>بطارية الهاتف والشحن</span>
                    <Battery className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-sm font-black text-emerald-600 font-mono">
                    {smsOverview?.device?.batteryLevel !== null && smsOverview?.device?.batteryLevel !== undefined
                      ? `${smsOverview.device.batteryLevel}%`
                      : '100%'}
                    {smsOverview?.device?.isCharging && (
                      <span className="text-[11px] text-amber-500 font-sans mr-1">⚡ شاحن متصل</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {smsOverview?.device?.simOperator || 'شريحة SIM نشطة'}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
                  <div className="flex items-center justify-between text-slate-500 text-xs">
                    <span>رسائل اليوم الناجحة</span>
                    <Send className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="text-xl font-black text-indigo-600 font-mono">
                    {smsOverview?.stats?.todaySentCount || 0}
                  </div>
                  <div className="text-[11px] text-slate-500">رسالة SMS تم تسليمها اليوم</div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
                  <div className="flex items-center justify-between text-slate-500 text-xs">
                    <span>الرسائل في طابور الانتظار</span>
                    <Clock className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-xl font-black text-amber-600 font-mono">
                    {smsOverview?.stats?.pendingCount || 0}
                  </div>
                  <div className="text-[11px] text-slate-500">بانتظار التقاط الهاتف والإرسال</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-sky-500" />
                      <h4 className="text-sm font-black text-slate-900">مفتاح ربط الهاتف السري (Device Key)</h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleRegenerateDeviceKey}
                      disabled={regeneratingKey}
                      className="text-[11px] text-slate-500 hover:text-rose-600 font-bold transition-colors cursor-pointer"
                    >
                      تجديد المفتاح
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    يستخدم تطبيق الهاتف هذا المفتاح للتحقق من هويته واستقبال الرسائل المصرح بإرسالها من السيرفر.
                  </p>

                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
                    <code className="text-xs font-mono font-black text-sky-700 flex-1 truncate select-all px-2">
                      {smsOverview?.device?.deviceKey || 'UNIFOOD-SMS-GATEWAY-2026'}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyDeviceKey}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-all shadow-2xs shrink-0 cursor-pointer"
                    >
                      {copiedKeyToast ? 'تم النسخ! ✅' : 'نسخ المفتاح 📋'}
                    </button>
                  </div>

                  <div className="p-3 bg-sky-50/70 border border-sky-100 rounded-2xl text-[11px] text-sky-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <span>💡 كيفية الربط في دقيقة:</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-600 pr-1 leading-relaxed">
                      <li>ثبّت ملف الـ APK الخاص بالبوابة على هاتفك الأندرويد.</li>
                      <li>افتح التطبيق، واكتب رابط السيرفر ثم الصق مفتاح الربط بالأعلى.</li>
                      <li>امنح التطبيق صلاحية إرسال الرسائل واضغط &quot;تشغيل الخدمة&quot;.</li>
                    </ol>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <ShieldCheck className="w-4 h-4 text-purple-500" />
                    <h4 className="text-sm font-black text-slate-900">قنوات إرسال كود التفعيل للعملاء</h4>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    حدد كيف تفضل وصول أكواد التفعيل واستعادة الحساب إلى العملاء عند التسجيل:
                  </p>

                  <div className="space-y-2.5">
                    {[
                      {
                        id: 'USER_CHOICE',
                        title: 'إتاحة الخيار للعميل (مستحسن 🌟)',
                        desc: 'يختار العميل في واجهة التسجيل بين واتساب أو رسالة SMS عادية، مع إمكانية التبديل بنقرة واحدة.',
                      },
                      {
                        id: 'WHATSAPP_FALLBACK_SMS',
                        title: 'تحويل تلقائي ذكي (WhatsApp First + Fallback)',
                        desc: 'الإرسال أولاً عبر واتساب؛ وإذا تعذر الاتصال أو حدث خطأ، يتم الإرسال فوراً كرسالة SMS من هاتفك.',
                      },
                      {
                        id: 'SMS_ONLY',
                        title: 'رسائل SMS عبر هاتفك فقط (SMS Gateway Only)',
                        desc: 'إرسال كافة أكواد التفعيل حصرياً كرسائل SMS من شريحة هاتفك دون استخدام الواتساب.',
                      },
                      {
                        id: 'WHATSAPP_ONLY',
                        title: 'واتساب فقط (WhatsApp Only)',
                        desc: 'إرسال الرسائل عبر حسابات الواتساب المرتبطة فقط دون استخدام رسائل الـ SMS.',
                      },
                    ].map((opt) => (
                      <label
                        key={opt.id}
                        onClick={() => handleSaveChannelMode(opt.id)}
                        className={`p-3 rounded-2xl border flex items-start gap-3 cursor-pointer transition-all ${
                          smsOverview?.channelMode === opt.id
                            ? 'bg-sky-50/80 border-sky-400 ring-1 ring-sky-300'
                            : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="channelMode"
                          checked={smsOverview?.channelMode === opt.id}
                          onChange={() => handleSaveChannelMode(opt.id)}
                          className="mt-1 text-sky-600 focus:ring-sky-500"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-black text-slate-900 block">{opt.title}</span>
                          <span className="text-[11px] text-slate-500 leading-relaxed block mt-0.5">
                            {opt.desc}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Send className="w-4 h-4 text-emerald-500" />
                  <h4 className="text-sm font-black text-slate-900">إرسال رسالة SMS تجريبية إلى رقمك</h4>
                </div>

                {testSmsFeedback && (
                  <div className={`p-3 rounded-xl text-xs flex items-center gap-2 animate-fadeIn ${
                    testSmsFeedback.success
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-800'
                  }`}>
                    {testSmsFeedback.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span>{testSmsFeedback.text}</span>
                  </div>
                )}

                <form onSubmit={handleSendAdminTestSms} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف</label>
                    <input
                      type="tel"
                      placeholder="010XXXXXXXX"
                      value={testSmsPhone}
                      onChange={e => setTestSmsPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نص الرسالة</label>
                    <input
                      type="text"
                      placeholder="رسالة تجريبية من UniFood للتأكد من اتصال الهاتف"
                      value={testSmsMessage}
                      onChange={e => setTestSmsMessage(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={sendingTestSms}
                      className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{sendingTestSms ? 'جاري الإرسال...' : 'إرسال الرسالة التجريبية 📱'}</span>
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <h4 className="text-sm font-black text-slate-900">سجل الرسائل الأخيرة (SMS Logs)</h4>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">
                    {smsOverview?.recentLogs?.length || 0} رسالة مسجلة
                  </span>
                </div>

                {smsOverview?.recentLogs && smsOverview.recentLogs.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-bold bg-slate-50/70">
                          <th className="py-2.5 px-3">رقم الهاتف</th>
                          <th className="py-2.5 px-3">النوع</th>
                          <th className="py-2.5 px-3">نص الرسالة</th>
                          <th className="py-2.5 px-3">الحالة</th>
                          <th className="py-2.5 px-3">الوقت والتاريخ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {smsOverview.recentLogs.map((log: any) => (
                          <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                              {log.phone}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                {log.type === 'OTP' ? 'كود تفعيل' : log.type === 'ALERT' ? 'تنبيه' : 'مخصص'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 max-w-xs truncate text-slate-600" title={log.message}>
                              {log.message}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                                log.status === 'SENT'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : log.status === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {log.status === 'SENT' ? 'تم الإرسال ✅' : log.status === 'PENDING' ? 'قيد الإرسال ⏳' : 'فشل ❌'}
                              </span>
                              {log.errorReason && (
                                <span className="block text-[10px] text-rose-500 mt-0.5" title={log.errorReason}>
                                  {log.errorReason}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                              {new Date(log.createdAt).toLocaleString('ar-EG')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    لا توجد رسائل SMS مسجلة في السجل حتى الآن.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-6">
              {campaignFeedback && (
                <div className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between gap-3 animate-fadeIn ${
                  campaignFeedback.success
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}>
                  <div className="flex items-center gap-2">
                    {campaignFeedback.success ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <span>{campaignFeedback.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCampaignFeedback(null)}
                    className="text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-sky-600" />
                    <div>
                      <h4 className="text-sm font-black text-slate-900">1. تحديد أرقام الهواتف المستهدفة</h4>
                      <p className="text-[11px] text-slate-500">اختر طريقة تزويد الأرقام (ملف إكسل، لصق يدوي، أو عملاء يونيفود)</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCampaignInputMode('EXCEL')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                        campaignInputMode === 'EXCEL'
                          ? 'bg-white text-sky-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>ملف إكسل / CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCampaignInputMode('PASTE')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                        campaignInputMode === 'PASTE'
                          ? 'bg-white text-sky-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>لصق الأرقام</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCampaignInputMode('CUSTOMERS');
                        if (registeredCustomersList.length === 0) {
                          handleFetchRegisteredCustomers();
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                        campaignInputMode === 'CUSTOMERS'
                          ? 'bg-white text-sky-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>عملاء يونيفود</span>
                    </button>
                  </div>
                </div>

                {campaignInputMode === 'EXCEL' && (
                  <div className="space-y-3">
                    <label className="border-2 border-dashed border-sky-300 hover:border-sky-400 bg-sky-50/40 hover:bg-sky-50/70 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all group">
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleExcelUpload}
                        className="sr-only"
                      />
                      <div className="w-12 h-12 rounded-2xl bg-sky-100 group-hover:bg-sky-200 text-sky-600 flex items-center justify-center mb-2.5 transition-colors shadow-2xs">
                        <FileUp className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-black text-slate-800 block">
                        اضغط لاختيار ملف إكسل أو CSV من جهازك
                      </span>
                      <span className="text-[11px] text-slate-500 block mt-1">
                        يدعم صيغ .xlsx و .xls و .csv (يقوم النظام تلقائياً باكتشاف عمود الأرقام واستخراج كافة أرقام الموبايل المصرية)
                      </span>
                    </label>

                    {uploadedExcelName && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <span className="font-bold text-slate-800 block">{uploadedExcelName}</span>
                            <span className="text-[11px] text-emerald-700 font-bold block">
                              تم استخراج {excelNumbersList.length} رقماً مصرياً فريداً
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setUploadedExcelName(null);
                            setExcelNumbersList([]);
                          }}
                          className="text-rose-500 hover:text-rose-700 text-xs font-bold"
                        >
                          إلغاء الملف
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {campaignInputMode === 'PASTE' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>الصق أرقام الهواتف هنا (مفصولة بأسطر جديدة أو مسافات أو فواصل):</span>
                      <span className="text-sky-700 font-black">
                        {pastedValidNumbers.length} رقم صالح تم التعرف عليه
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={rawPastedNumbers}
                      onChange={e => setRawPastedNumbers(e.target.value)}
                      placeholder={`01012345678\n01123456789\n01234567890\n01512345678`}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>
                )}

                {campaignInputMode === 'CUSTOMERS' && (
                  <div className="p-4 bg-indigo-50/60 border border-indigo-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-black text-indigo-950 block">استيراد جميع عملاء يونيفود المسجلين</span>
                      <span className="text-[11px] text-indigo-700 block mt-0.5">
                        {registeredCustomersList.length > 0
                          ? `تم استيراد ${registeredCustomersList.length} عميلاً بأرقام هواتف صالحة ومؤكدة.`
                          : 'اضغط على الزر لجلب كافة أرقام العملاء المسجلين في المنظومة مباشرة.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleFetchRegisteredCustomers}
                      disabled={loadingRegisteredCustomers}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingRegisteredCustomers ? 'animate-spin' : ''}`} />
                      <span>{loadingRegisteredCustomers ? 'جاري الاستيراد...' : 'تحديث واستيراد العملاء'}</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <span className="font-bold text-slate-700">إجمالي الأرقام المستهدفة حالياً:</span>
                  <span className="text-sm font-black font-mono text-sky-700 bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-2xs">
                    {activeTargetNumbers.length} رقم هاتف
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Send className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h4 className="text-sm font-black text-slate-900">2. كتابة وتجهيز الرسالة التسويقية</h4>
                      <p className="text-[11px] text-slate-500">اكتب نص العرض الترويجي أو كود الخصم للعملاء</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">اسم الحملة (للأرشفة في لوحة التحكم):</label>
                    <input
                      type="text"
                      value={campaignTitle}
                      onChange={e => setCampaignTitle(e.target.value)}
                      placeholder="مثال: خصم 20% لكل طلبات عطلة نهاية الأسبوع"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">نص رسالة الـ SMS:</label>
                      <div className="text-[11px] font-mono font-bold text-slate-500">
                        {smsCharCount} حرف • {smsPartsPerMsg} SMS لكل عميل
                      </div>
                    </div>
                    <textarea
                      rows={5}
                      value={campaignMessage}
                      onChange={e => setCampaignMessage(e.target.value)}
                      placeholder="أهلاً بك! خصم خاص 20% اليوم على جميع وجباتك المفضلة من UniFood! استخدم كوبون UNIFREE واطلب الآن من الرابط: unifood.store 🍔🚀"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500 focus:bg-white transition-colors leading-relaxed"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="text-[11px] font-bold text-slate-500">قوالب سريعة:</span>
                    <button
                      type="button"
                      onClick={() => setCampaignMessage('خصم حصري 20% على طلبك القادم من UniFood! اطلب الآن ووفر كاش باك مع كل وجبة: https://unifood.store 🍔')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      خصم 20%
                    </button>
                    <button
                      type="button"
                      onClick={() => setCampaignMessage('توصيل مجاني اليوم على كافة المطاعم المفضلة لطلاب الحرم الجامعي! افتح يونيفود واطلب الآن: https://unifood.store 🛵')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      توصيل مجاني
                    </button>
                    <button
                      type="button"
                      onClick={() => setCampaignMessage('سلة الشلة متوفرة الآن! جمع أوردرك أنت وأصحابك في سلة واحدة بدون مصاريف توصيل مكررة: https://unifood.store 👥')}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      سلة الشلة
                    </button>
                  </div>

                  <div className="p-3.5 bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200 rounded-2xl flex items-center justify-between text-xs">
                    <div>
                      <span className="font-black text-slate-800 block">إجمالي رسائل الـ SMS التي سيتم إرسالها:</span>
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        {activeTargetNumbers.length} رقم × {smsPartsPerMsg} أجزاء رسالة
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-black font-mono text-indigo-700">
                        {totalSmsQuota} رسالة SMS
                      </span>
                      <span className="text-[10px] text-slate-500 block">من رصيد شريحتك</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleLaunchCampaign}
                      disabled={sendingCampaign || activeTargetNumbers.length === 0 || !campaignMessage.trim()}
                      className="w-full py-3.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 active:scale-95 text-white rounded-2xl text-xs sm:text-sm font-black shadow-lg shadow-sky-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sendingCampaign ? (
                        <>
                          <RotateCw className="w-4 h-4 animate-spin" />
                          <span>جاري إدراج الحملة في طابور الإرسال...</span>
                        </>
                      ) : (
                        <>
                          <Megaphone className="w-4 h-4 text-amber-300" />
                          <span>بدء إرسال الحملة التسويقية لـ {activeTargetNumbers.length} رقم الآن 🚀</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-sm text-white flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                      <Smartphone className="w-4 h-4 text-emerald-400" />
                      <h4 className="text-xs font-black text-white">معاينة مباشرة في شاشة العميل (SMS)</h4>
                    </div>

                    <div className="border border-slate-700 rounded-2xl p-3 bg-slate-950 shadow-inner space-y-3 font-sans">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pb-2 border-b border-slate-800">
                        <span className="font-bold text-slate-300">رسائل SMS القصيرة</span>
                        <span>الآن</span>
                      </div>

                      <div className="p-3 bg-indigo-600 text-white rounded-2xl rounded-tr-xs text-[11px] leading-relaxed shadow-md">
                        {campaignMessage.trim() || 'اكتب نص الرسالة لترى المعاينة الحية هنا...'}
                      </div>

                      <div className="text-[10px] text-slate-500 text-left font-mono">
                        {smsPartsPerMsg > 1 ? `1/${smsPartsPerMsg} SMS` : 'SMS'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 p-3 bg-slate-800/60 border border-slate-800 rounded-xl text-[11px] text-slate-400 leading-relaxed">
                    💡 <strong>ملاحظة أمان:</strong> يقوم هاتف البوابة بإرسال كل رسالة مع فاصل زمني آمن (حوالي ثانيتين بين الرسائل) لضمان عدم حظر الشريحة ووصول كافة الرسائل بنجاح.
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-slate-900">إدارة الطابور وإلغاء الحملات</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    يمكنك إلغاء الرسائل التسويقية المعلقة في الطابور التي لم تُرسل بعد في أي وقت بنقرة واحدة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCancelPendingMarketing}
                  disabled={cancellingCampaign}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{cancellingCampaign ? 'جاري الإلغاء...' : 'إلغاء الرسائل التسويقية المعلقة'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
