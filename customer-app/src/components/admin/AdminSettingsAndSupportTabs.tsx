import React from 'react';
import {
  Settings,
  Gift,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  RotateCw,
  Save,
  Lock,
  Key,
  EyeOff,
  Eye,
   Check,
  AlertCircle,
  Volume2,
  Music,
  Upload,
  MessageCircle,
  Phone,
  Trash2,
  Headphones,
  RefreshCw,
  MessageSquare,
  Share2,
  LifeBuoy,
} from 'lucide-react';

export const AdminSettingsAndSupportTabs: React.FC<any> = ({
  activeTab,
  verificationSettings,
  loadingVerificationSettings,
  savingVerificationSettings,
  verificationSaveSuccess,
  handleToggleGlobalVerification,
  loyaltySettings,
  setLoyaltySettings,
  handleSaveLoyaltySettings,
  loyaltySaveSuccess,
  savingLoyaltySettings,
  loadingLoyaltySettings,
  handleChangeAdminPassword,
  showCurrentPassword,
  setShowCurrentPassword,
  currentAdminPassword,
  setCurrentAdminPassword,
  showNewPassword,
  setShowNewPassword,
  newAdminPassword,
  setNewAdminPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  confirmAdminPassword,
  setConfirmAdminPassword,
  passwordChangeError,
  passwordChangeSuccess,
  passwordChangeLoading,
  soundSettings,
  setSoundSettings,
  handleSaveSoundSettings,
  handlePlaySoundPreview,
  isPlayingPreview,
  handleResetSoundSettings,
  handleAudioFileUpload,
  uploadingAudio,
  audioUploadError,
  soundSaveSuccess,
  savingSoundSettings,
  loadingSoundSettings,
  contactSettings,
  setContactSettings,
  handleSaveContactChannels,
  contactSaveSuccess,
  savingContactSettings,
  loadingContactSettings,
  setFactoryResetPassword,
  setFactoryResetError,
  setFactoryResetSuccess,
  setShowFactoryResetModal,
  supportTickets,
  supportFilter,
  setSupportFilter,
  fetchSupportTickets,
  loadingSupportTickets,
  supportWhatsappInput,
  setSupportWhatsappInput,
  handleSaveSupportWhatsapp,
  savingSupportWhatsapp,
  supportWhatsappSaveSuccess,
  updatingTicketId,
  handleUpdateTicketStatus,
  handleDeleteTicket,
}) => {
  return (
    <>
      {activeTab === 'SETTINGS' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-purple-50 via-indigo-50/60 to-white border border-purple-200/70 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25 flex items-center justify-center shrink-0">
                <Settings className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  إعدادات النظام وأمان المنظومة
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  التحكم في التحقق بالواتساب للعملاء الجدد، نظام نقاط الولاء، قنوات التواصل، وتأمين حساب الإدارة الرئيسية
                </p>
              </div>
            </div>
          </div>

          {/* Customer First-Time Signup Verification Card (Platform-wide) */}
          <div className="bg-white border-2 border-emerald-200/80 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-700 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    تفعيل التحقق بالواتساب عند إنشاء حساب عميل لأول مرة (المنصة بشكل عام)
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    يتحكم في طلب كود/رابط التفعيل عند التسجيل لأول مرة للمنصة العامة ولكافة المتاجر التي تتبع إعداد المنصة
                  </p>
                </div>
              </div>

              <span className={`px-3 py-1 rounded-full text-[11px] font-black border shrink-0 self-start sm:self-auto ${
                verificationSettings?.requireVerificationOnSignup
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {verificationSettings?.requireVerificationOnSignup
                  ? '🔐 مفعّل على المنصة'
                  : '⚡ معطّل على المنصة'}
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-black text-slate-900 block">
                  إلزام العميل الجديد بتأكيد رقم الهاتف عبر الواتساب عند التسجيل لأول مرة
                </span>
                <span className="text-[11px] text-slate-600 block mt-1 leading-relaxed">
                  {verificationSettings?.requireVerificationOnSignup
                    ? 'يُطلب من العميل الجديد إدخال كود الواتساب (أو الضغط على رابط التفعيل) قبل تسجيل الدخول، ويمكن لكل متجر تفعيله أو تعطيله بشكل منفصل من إعداداته أو من لوحة مدير المطعم.'
                    : 'يتم تفعيل حساب العميل الجديد وتسجيل دخوله فوراً بدون كود واتساب (ما لم يُفعّل المتجر التحقق بشكل مستقل من إعداداته).'}
                </span>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  disabled={savingVerificationSettings || loadingVerificationSettings}
                  checked={Boolean(verificationSettings?.requireVerificationOnSignup)}
                  onChange={(e: any) => handleToggleGlobalVerification(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-12 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 peer-disabled:opacity-50"></div>
              </label>
            </div>

            {verificationSaveSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{verificationSaveSuccess}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">نظام نقاط الولاء والمكافآت</h4>
                    <p className="text-[11px] text-slate-500">إدارة تفعيل النقاط ونسب التحويل والاستبدال</p>
                  </div>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border shrink-0 ${
                  loyaltySettings.enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}>
                  {loyaltySettings.enabled ? '● النظام مفعّل' : '○ النظام معطّل'}
                </span>
              </div>

              <form onSubmit={handleSaveLoyaltySettings} noValidate className="space-y-5">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-slate-800 block">تشغيل نظام النقاط والمكافآت</span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      عند الإلغاء، لن يتمكن العملاء من جمع أو استبدال أي نقاط في التطبيق
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={loyaltySettings.enabled}
                      onChange={(e) => setLoyaltySettings({ ...loyaltySettings, enabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-br from-purple-50 via-indigo-50 to-purple-50 border border-purple-200/90 rounded-2xl space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                          <Gift className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-black text-purple-950 block">نسبة الكاش باك الممنوحة للعميل</span>
                          <span className="text-[10px] text-purple-700">تحدد نسبة الخصم المسترجع للعميل كرصيد محفظة عند الطلب</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs sm:text-sm font-black font-mono text-purple-800 bg-white px-3 py-1.5 rounded-xl shadow-2xs border border-purple-200 inline-block">
                          كاش باك {((loyaltySettings.pointsPerPound || 0) * (loyaltySettings.pointsRedemptionRate || 0) * 100).toFixed(2).replace(/\.00$/, '')}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-bold text-purple-900 block">اختر نسبة جاهزة بنقرة واحدة:</span>
                      <div className="grid grid-cols-4 gap-2">
                        {[5, 10, 15, 20].map((pct) => {
                          const currentPct = Math.round((loyaltySettings.pointsPerPound || 0) * (loyaltySettings.pointsRedemptionRate || 0) * 100);
                          const isActive = currentPct === pct;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => {
                                const ppp = 0.1;
                                const newRate = Math.round((pct / (ppp * 100)) * 100) / 100;
                                setLoyaltySettings({
                                  ...loyaltySettings,
                                  pointsPerPound: ppp,
                                  pointsRedemptionRate: newRate,
                                });
                              }}
                              className={`py-2 px-1 rounded-xl text-xs font-black transition-all cursor-pointer text-center ${
                                isActive
                                  ? 'bg-purple-600 text-white shadow-sm ring-2 ring-purple-400'
                                  : 'bg-white text-purple-800 border border-purple-200 hover:bg-purple-100/70'
                              }`}
                            >
                              {pct}%
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-purple-200/60">
                      <span className="text-[11px] font-bold text-purple-900">أو اكتب نسبة كاش باك مخصصة:</span>
                      <div className="relative w-28">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          max="100"
                          value={(() => {
                            const val = (loyaltySettings.pointsPerPound || 0) * (loyaltySettings.pointsRedemptionRate || 0) * 100;
                            return Math.round(val * 100) / 100;
                          })()}
                          onChange={(e) => {
                            const customPct = Math.max(0, parseFloat(e.target.value) || 0);
                            const ppp = loyaltySettings.pointsPerPound > 0 ? loyaltySettings.pointsPerPound : 0.1;
                            const newRate = Math.round((customPct / (ppp * 100)) * 100) / 100;
                            setLoyaltySettings({
                              ...loyaltySettings,
                              pointsPerPound: ppp,
                              pointsRedemptionRate: newRate,
                            });
                          }}
                          className="w-full bg-white border border-purple-300 rounded-xl pr-3 pl-7 py-1.5 text-xs font-mono font-black text-purple-900 focus:outline-none focus:ring-2 focus:ring-purple-400 text-center"
                        />
                        <span className="absolute left-2.5 top-1.5 text-xs text-purple-600 font-black">%</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-purple-800 font-medium bg-white/80 p-2.5 rounded-xl border border-purple-100 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
                      <span>
                        {loyaltySettings.pointsPerPound < 1 && loyaltySettings.pointsPerPound > 0
                          ? `يكتسب العميل 1 نقطة لكل ${Math.round((1 / loyaltySettings.pointsPerPound) * 10) / 10} ج.م • كل 1 نقطة = ${loyaltySettings.pointsRedemptionRate} ج.م رصيد بالمحفظة`
                          : `يكتسب العميل ${loyaltySettings.pointsPerPound} نقطة لكل 1 ج.م • كل 1 نقطة = ${loyaltySettings.pointsRedemptionRate} ج.م رصيد بالمحفظة`}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">
                      سعر استبدال النقطة بالجنيه (EGP لكل نقطة)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={loyaltySettings.pointsRedemptionRate}
                        onChange={(e) => setLoyaltySettings({ ...loyaltySettings, pointsRedemptionRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-3.5 pl-24 py-2.5 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                        required
                      />
                      <span className="absolute left-3 top-2.5 text-[11px] text-slate-500 font-bold bg-slate-200/60 px-2 py-0.5 rounded-md">
                        ج.م / نقطة
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-1">
                      كم جنيه يحصل عليه العميل في محفظته مقابل كل 1 نقطة يستبدلها (مثال: 1.0 تعني كل نقطة = 1 جنيه).
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">
                      الحد الأدنى للنقاط المطلوب للاستبدال
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={loyaltySettings.minPointsToRedeem}
                      onChange={(e) => setLoyaltySettings({ ...loyaltySettings, minPointsToRedeem: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                      required
                    />
                    <span className="text-[10px] text-slate-500 block mt-1">
                      أقل رصيد نقاط يجب أن يمتلكه العميل حتى يتاح له زر تحويل النقاط لرصيد بالمحفظة (مثلاً 50 أو 100).
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        النقاط المكتسبة لكل جنيه مصروف
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={loyaltySettings.pointsPerPound}
                        onChange={(e) => setLoyaltySettings({ ...loyaltySettings, pointsPerPound: Math.max(0, parseFloat(e.target.value) || 0) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                        required
                      />
                      <span className="text-[10px] text-slate-500 block mt-1">
                        كم نقطة يكسب العميل عن كل 1 جنيه يدفعه بالطلب (مثال: 0.1 تعني نقطة لكل 10 جنيه، أو 1 تعني نقطة لكل جنيه).
                      </span>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        نقاط ترحيبية عند التسجيل
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={loyaltySettings.welcomePoints}
                        onChange={(e) => setLoyaltySettings({ ...loyaltySettings, welcomePoints: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                        required
                      />
                      <span className="text-[10px] text-slate-500 block mt-1">
                        هدية ترحيبية فورية في حساب العميل الجديد (0 لإلغائها).
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    <strong>أمان النقاط مفعل برمجياً:</strong> يتم احتساب وإضافة النقاط إلى حساب العميل فقط وفور تحويل حالة الطلب إلى <strong>(تم التسليم بنجاح / COMPLETED)</strong>، مما يمنع نهائياً أي تحايل عبر إنشاء طلبات وهمية أو ملغاة.
                  </p>
                </div>

                {loyaltySaveSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>تم حفظ إعدادات نظام النقاط بنجاح ويسري مفعولها الآن!</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingLoyaltySettings || loadingLoyaltySettings}
                  className="w-full h-11 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md shadow-purple-600/25 disabled:opacity-50"
                >
                  {savingLoyaltySettings ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>جاري الحفظ...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>حفظ إعدادات النقاط</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 border border-purple-500/20 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">تغيير كلمة مرور الإدارة (SuperAdmin)</h4>
                  <p className="text-[11px] text-slate-500">تحديث كلمة السر للدخول إلى لوحة التحكم الرئيسية</p>
                </div>
              </div>

              <form onSubmit={handleChangeAdminPassword} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    كلمة المرور الحالية
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentAdminPassword}
                      onChange={(e) => setCurrentAdminPassword(e.target.value)}
                      placeholder="أدخل كلمة المرور الحالية للتحقق"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-10 pl-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                      required
                    />
                    <Key className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
                      title={showCurrentPassword ? 'إخفاء' : 'إظهار'}
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    كلمة المرور الجديدة
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      placeholder="كلمة مرور جديدة (6 خانات على الأقل)"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-10 pl-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                      required
                      minLength={6}
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
                      title={showNewPassword ? 'إخفاء' : 'إظهار'}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    تأكيد كلمة المرور الجديدة
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmAdminPassword}
                      onChange={(e) => setConfirmAdminPassword(e.target.value)}
                      placeholder="أعد إدخال كلمة المرور الجديدة"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-10 pl-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                      required
                      minLength={6}
                    />
                    <Check className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
                      title={showConfirmPassword ? 'إخفاء' : 'إظهار'}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {passwordChangeError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{passwordChangeError}</span>
                  </div>
                )}

                {passwordChangeSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{passwordChangeSuccess}</span>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={passwordChangeLoading}
                    className="w-full h-11 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 disabled:opacity-50"
                  >
                    {passwordChangeLoading ? (
                      <>
                        <RotateCw className="w-4 h-4 animate-spin" />
                        <span>جاري التحديث...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>تحديث كلمة مرور الإدارة</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <span className="text-xs font-black text-slate-700 block">💡 نصائح أمنية</span>
                <ul className="text-[11px] text-slate-600 space-y-1 list-disc list-inside">
                  <li>استخدم مزيجاً من الحروف والأرقام لزيادة قوة كلمة المرور.</li>
                  <li>لا تشارك كلمة المرور مع مدراء الفروع؛ لكل فرع حسابه المستقل.</li>
                  <li>يتم تشفير كلمة المرور فوراً باستخدام تقنية Bcrypt مع Salt عالي الأمان.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>التحكم في صوت نغمة الإشعارات والتنبيهات</span>
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-black rounded-md border border-indigo-200">
                      بث لحظي للـ POS 🔔
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    رفع نغمة تنبيه مخصصة (MP3, WAV, OGG) تُعزف فورياً عند وصول أي أوردر جديد لكابتن التوصيل أو مطبخ الفرع
                  </p>
                </div>
              </div>

              <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border shrink-0 whitespace-nowrap self-start sm:self-auto ${
                soundSettings.enabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>
                {soundSettings.enabled ? '● صوت الإشعارات مفعّل' : '○ صوت الإشعارات مكتوم'}
              </span>
            </div>

            <form onSubmit={handleSaveSoundSettings} className="space-y-5">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-black text-slate-800 block">تشغيل نغمة الإشعارات الصوتية</span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    عند الإلغاء، ستصل الأوردرات بصمت دون تشغيل أي تنبيه صوتي في المنظومة
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={soundSettings.enabled}
                    onChange={(e) => setSoundSettings({ ...soundSettings, enabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 block mb-1">النغمة المعتمدة حالياً:</span>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-600 flex items-center justify-center shrink-0">
                        <Music className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">
                          {soundSettings.soundName || 'النغمة الافتراضية للنظام'}
                        </p>
                        <span className="text-[10px] text-slate-500 block truncate">
                          {soundSettings.soundUrl ? '🎵 ملف صوتي مخصص مرفوع' : '🔔 نغمة رنين إلكترونية افتراضية'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={handlePlaySoundPreview}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isPlayingPreview ? 'إيقاف الاستماع' : 'استماع وتجربة النغمة'}</span>
                    </button>

                    {soundSettings.soundUrl && (
                      <button
                        type="button"
                        onClick={handleResetSoundSettings}
                        className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-all"
                      >
                        استعادة النغمة الافتراضية
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 block mb-1">رفع نغمة صوت جديدة من اختيارك:</span>
                    <label className="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-white group">
                      <input
                        type="file"
                        accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
                        onChange={handleAudioFileUpload}
                        className="hidden"
                        disabled={uploadingAudio}
                      />
                      {uploadingAudio ? (
                        <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold py-2">
                          <RotateCw className="w-5 h-5 animate-spin" />
                          <span>جاري رفع وتأمين الملف الصوتي في السيرفر...</span>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-6 h-6 text-slate-400 group-hover:text-indigo-600 transition-colors mb-1.5" />
                          <span className="text-xs font-black text-slate-800 group-hover:text-indigo-600">
                            اضغط هنا لاختيار ملف صوتي
                          </span>
                          <span className="text-[10px] text-slate-500 mt-1">
                            يدعم جميع الصيغ (MP3, WAV, OGG, M4A) بحد أقصى 10 ميجابايت
                          </span>
                        </>
                      )}
                    </label>
                  </div>

                  {audioUploadError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>{audioUploadError}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-indigo-600" />
                    <span>مستوى شدة صوت الرنين والتنبيه:</span>
                  </label>
                  <span className="font-mono font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                    {Math.round(soundSettings.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={soundSettings.volume}
                  onChange={(e) => setSoundSettings({ ...soundSettings, volume: parseFloat(e.target.value) || 1.0 })}
                  className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
              </div>

              {soundSaveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>تم حفظ صوت التنبيه بنجاح وبثه لجميع الشاشات ونقاط البيع وبوابات الطيارين! ✅</span>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingSoundSettings || loadingSoundSettings}
                  className="h-11 px-6 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {savingSoundSettings ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>جاري الحفظ والبث...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>حفظ وتطبيق نغمة الإشعارات فوراً</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>إعدادات قنوات التواصل (قسم انضم كشريك بالصفحة الرئيسية)</span>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-black rounded-md border border-emerald-200">
                      مزامنة فورية 🚀
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    تحكم بالكامل في قنوات التواصل المعروضة للعملاء وأصحاب المطاعم الراغبين في الانضمام (إظهار/إخفاء وتعديل البيانات)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  contactSettings.whatsappEnabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}>
                  واتساب: {contactSettings.whatsappEnabled ? 'مفعّل' : 'معطّل'}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  contactSettings.facebookEnabled ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}>
                  فيسبوك: {contactSettings.facebookEnabled ? 'مفعّل' : 'معطّل'}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  contactSettings.phoneEnabled ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}>
                  الهاتف: {contactSettings.phoneEnabled ? 'مفعّل' : 'معطّل'}
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveContactChannels} className="space-y-6">
              <div className={`p-4 rounded-2xl border transition-all ${
                contactSettings.whatsappEnabled ? 'bg-emerald-50/40 border-emerald-200' : 'bg-slate-50 border-slate-200 opacity-75'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-emerald-100/60 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-black text-xs shadow-sm">
                      WA
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block">قناة محادثة واتساب (WhatsApp)</span>
                      <span className="text-[11px] text-slate-500 block">تفتح محادثة مباشرة مع المطعم المتقدم للشراكة</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactSettings.whatsappEnabled}
                      onChange={(e) => setContactSettings({ ...contactSettings, whatsappEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      رقم الهاتف / الواتساب (بالصيغة الدولية أو المحلية بدون مسافات):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={contactSettings.whatsappPhone}
                      onChange={(e) => setContactSettings({ ...contactSettings, whatsappPhone: e.target.value })}
                      placeholder="201000000000"
                      className="w-full h-10 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      الرسالة التلقائية المسبقة عند بدء المحادثة:
                    </label>
                    <input
                      type="text"
                      value={contactSettings.whatsappMessage}
                      onChange={(e) => setContactSettings({ ...contactSettings, whatsappMessage: e.target.value })}
                      placeholder="مرحباً، أود تسجيل مطعمي والانضمام كشريك..."
                      className="w-full h-10 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              </div>

              <div className={`p-4 rounded-2xl border transition-all ${
                contactSettings.facebookEnabled ? 'bg-blue-50/40 border-blue-200' : 'bg-slate-50 border-slate-200 opacity-75'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-blue-100/60 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                      FB
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block">صفحة فيسبوك الرسمية (Facebook)</span>
                      <span className="text-[11px] text-slate-500 block">رابط الصفحة أو المجتمع على شبكة فيسبوك</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactSettings.facebookEnabled}
                      onChange={(e) => setContactSettings({ ...contactSettings, facebookEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    رابط الصفحة أو البروفايل (URL):
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={contactSettings.facebookUrl}
                    onChange={(e) => setContactSettings({ ...contactSettings, facebookUrl: e.target.value })}
                    placeholder="https://facebook.com/unifood"
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className={`p-4 rounded-2xl border transition-all ${
                contactSettings.phoneEnabled ? 'bg-amber-50/40 border-amber-200' : 'bg-slate-50 border-slate-200 opacity-75'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-amber-100/60 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-black text-xs shadow-sm">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block">الاتصال الهاتفي المباشر (Phone Call)</span>
                      <span className="text-[11px] text-slate-500 block">يفتح لوحة الاتصال مباشرة على هاتف العميل</span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactSettings.phoneEnabled}
                      onChange={(e) => setContactSettings({ ...contactSettings, phoneEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    رقم الهاتف المباشر:
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={contactSettings.phoneNumber}
                    onChange={(e) => setContactSettings({ ...contactSettings, phoneNumber: e.target.value })}
                    placeholder="+201000000000"
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>

              {contactSaveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>تم حفظ إعدادات قنوات التواصل بنجاح وتحديثها فورياً بالصفحة الرئيسية! ✅</span>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingContactSettings || loadingContactSettings}
                  className="h-11 px-6 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-50"
                >
                  {savingContactSettings ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      <span>جاري الحفظ...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>حفظ إعدادات قنوات التواصل</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-rose-50/20 border border-rose-200 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-rose-200/40 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>إعادة ضبط المصنع وتصفير بيانات التشغيل (حالة الصفر)</span>
                    <span className="px-2 py-0.5 bg-rose-500/20 text-rose-400 text-[10px] font-black rounded-md border border-rose-500/30">
                      إجراء حساس ومحمي 🔒
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    حذف كافة الطلبات التجريبية وحسابات وسلات العملاء لبدء التشغيل الفعلي من نقطة الصفر
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFactoryResetPassword('');
                  setFactoryResetError(null);
                  setFactoryResetSuccess(null);
                  setShowFactoryResetModal(true);
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>تصفير المشروع بحالة الصفر</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <span className="font-bold text-rose-700 block">🗑️ البيانات التي سيتم حذفها وتصفيرها:</span>
                <ul className="text-[11px] text-slate-500 space-y-1 list-disc list-inside">
                  <li>كافة الطلبات المسجلة بجميع حالاتها وعناصرها وسجلاتها.</li>
                  <li>كافة السلات الجماعية المشتركة.</li>
                  <li>حسابات العملاء التجريبية مع أرصدة المحافظ ونقاط الولاء والعناوين.</li>
                  <li>تصفير عداد استخدام كوبونات الخصم لتبدأ من 0.</li>
                </ul>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <span className="font-bold text-emerald-700 block">🛡️ البيانات المحفوظة والآمنة التي لن تتأثر:</span>
                <ul className="text-[11px] text-slate-500 space-y-1 list-disc list-inside">
                  <li>حساب الإدارة الرئيسية (SuperAdmin) وكلمة المرور.</li>
                  <li>فروع المطاعم وبيانات الدخول الخاصة بها وإعدادات الدفع والتوصيل.</li>
                  <li>قوائم الطعام (المنيو) والأصناف والأسعار والإضافات والصور الثابتة.</li>
                  <li>البانرات الإعلانية وكوبونات الخصم وإعدادات المنظومة والواتساب.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'SUPPORT' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-gradient-to-r from-rose-50 via-white to-purple-50 border border-rose-500/30 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                <Headphones className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>مركز الدعم الفني وبلاغات العملاء</span>
                  {supportTickets.filter((t: any) => t.status === 'OPEN').length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-rose-500 text-white font-black animate-pulse">
                      {supportTickets.filter((t: any) => t.status === 'OPEN').length} جديد
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  متابعة بلاغات وشكاوى واقتراحات العملاء والتواصل الفوري معهم عبر الواتساب أو الهاتف
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="bg-slate-50 p-1 rounded-xl border border-slate-200 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSupportFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    supportFilter === 'ALL'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  الكل ({supportTickets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSupportFilter('OPEN')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    supportFilter === 'OPEN'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  المفتوحة ({supportTickets.filter((t: any) => t.status === 'OPEN').length})
                </button>
                <button
                  type="button"
                  onClick={() => setSupportFilter('RESOLVED')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    supportFilter === 'RESOLVED'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  تم الحل ({supportTickets.filter((t: any) => t.status === 'RESOLVED').length})
                </button>
              </div>

              <button
                type="button"
                onClick={fetchSupportTickets}
                disabled={loadingSupportTickets}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-all active:scale-95"
                title="تحديث البلاغات"
              >
                <RefreshCw className={`w-4 h-4 ${loadingSupportTickets ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="bg-white border border-emerald-500/30 rounded-3xl p-5 sm:p-6 shadow-xl space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>رقم واتساب استقبال بلاغات ودعم العملاء</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-700 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold">
                      تحديث فوري للتطبيق ⚡
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    الرقم الذي يتم توجيه العملاء إليه عند النقر على (محادثة واتساب مباشرة للدعم) في صفحة حسابي بالتطبيق
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/20${supportWhatsappInput.replace(/\D/g, '').replace(/^0/, '')}?text=${encodeURIComponent('تجربة اتصال دعم فني من لوحة إدارة UniFood')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-emerald-400 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
                  title="تجربة فتح المحادثة في الواتساب"
                >
                  <span>تجربة فتح الرابط</span>
                  <Share2 className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-500">
                  <Phone className="w-4 h-4 text-emerald-500/70" />
                </div>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="مثال: 01016629986"
                  value={supportWhatsappInput}
                  onChange={(e) => setSupportWhatsappInput(e.target.value)}
                  className="w-full pr-10 pl-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveSupportWhatsapp}
                disabled={savingSupportWhatsapp}
                className="py-2.5 px-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-600/25 active:scale-95 disabled:opacity-50 shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>{savingSupportWhatsapp ? 'جاري الحفظ...' : 'حفظ رقم الواتساب'}</span>
              </button>
            </div>

            {supportWhatsappSaveSuccess && (
              <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>✓ تم تحديث رقم واتساب الدعم بنجاح وتفعيله لجميع العملاء بالتطبيق فوراً.</span>
              </div>
            )}
          </div>

          {loadingSupportTickets ? (
            <div className="text-center py-12 text-slate-500 text-xs font-bold">
              جاري تحميل بلاغات الدعم الفني...
            </div>
          ) : supportTickets.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3">
              <LifeBuoy className="w-12 h-12 text-slate-600 mx-auto" />
              <h4 className="text-slate-900 font-black text-sm">لا توجد أي بلاغات دعم فني مسجلة حتى الآن</h4>
              <p className="text-xs text-slate-500">
                عندما يرسل أي عميل بلاغاً أو مشكلة من صفحة حسابي بالتطبيق ستظهر هنا فوراً.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {supportTickets
                .filter((ticket: any) => {
                  if (supportFilter === 'OPEN') return ticket.status === 'OPEN';
                  if (supportFilter === 'RESOLVED') return ticket.status === 'RESOLVED';
                  return true;
                })
                .map((ticket: any) => {
                  const cleanPhone = String(ticket.userPhone || '').replace(/\D/g, '');
                  const isResolved = ticket.status === 'RESOLVED';

                  return (
                    <div
                      key={ticket.id}
                      className={`bg-white border rounded-3xl p-5 shadow-sm hover:shadow-md flex flex-col justify-between gap-4 transition-all ${
                        isResolved
                          ? 'border-slate-200 bg-slate-50/40'
                          : 'border-rose-300 ring-1 ring-rose-400/20'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-black px-2.5 py-1 rounded-xl bg-purple-50 border border-purple-200 text-purple-700">
                            {ticket.categoryLabel || ticket.category || 'استفسار عام'}
                          </span>

                          <div className="flex items-center gap-2">
                            {ticket.orderNumber && (
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                                طلب #{ticket.orderNumber}
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                                isResolved
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                              }`}
                            >
                              {isResolved ? '✓ تم الحل' : '⚠️ مفتوح للمراجعة'}
                            </span>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-black text-sm text-slate-900 mb-1">
                            {ticket.subject}
                          </h4>
                          <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-200 leading-relaxed whitespace-pre-wrap">
                            {ticket.message}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-200">
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 block text-xs">
                              👤 {ticket.userName || 'عميل'}
                            </span>
                            <span className="text-[11px] font-mono text-slate-600 block" dir="ltr">
                              📞 {ticket.userPhone}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200 flex-wrap">
                        <a
                          href={`https://wa.me/20${cleanPhone.startsWith('0') ? cleanPhone.substring(1) : cleanPhone}?text=${encodeURIComponent(`مرحباً يا ${ticket.userName || 'بطل'}، بخصوص بلاغك في تطبيق UniFood [${ticket.subject}]...`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>محادثة واتساب</span>
                        </a>

                        <a
                          href={`tel:${ticket.userPhone}`}
                          className="py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all"
                          title="اتصال هاتفي"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>

                        {isResolved ? (
                          <button
                            type="button"
                            disabled={updatingTicketId === ticket.id}
                            onClick={() => handleUpdateTicketStatus(ticket.id, 'OPEN')}
                            className="py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition-all"
                            title="إعادة فتح البلاغ"
                          >
                            إعادة فتح
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingTicketId === ticket.id}
                            onClick={() => handleUpdateTicketStatus(ticket.id, 'RESOLVED')}
                            className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-all"
                            title="تعليم كتم الحل"
                          >
                            {updatingTicketId === ticket.id ? '...' : '✓ تم الحل'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteTicket(ticket.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-all"
                          title="حذف البلاغ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </>
  );
};
