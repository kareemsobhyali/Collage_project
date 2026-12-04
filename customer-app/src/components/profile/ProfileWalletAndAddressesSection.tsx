import React, { useState, useEffect } from 'react';
import { 
  User, 
  ArrowRight,
  MapPin, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  Phone, 
  CheckCircle2, 
  AlertCircle,
  Edit2,
  Wallet,
  Sparkles,
  ArrowLeftRight,
  Bell,
  BellRing,
  Gift,
  Navigation,
  Headphones,
  LifeBuoy,
  ShieldAlert,
  MessageCircle,
  MessageSquarePlus,
  Send,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Receipt,
  Clock,
  RotateCw,
  ShieldCheck,
  Store,
  Inbox
} from 'lucide-react';
import { api, updateCustomerUserForScope, clearCustomerSessionForScope } from '../../services/api';
import { 
  getNotificationPermissionState, 
  requestPushPermission, 
  sendWebNotification 
} from '../../services/notifications';
import { 
  getNearestLocationName, 
  formatAddressWithCoordinates, 
  cleanAddressText,
  getDisplayAddress,
  extractCoordinatesFromAddress,
  extractZoneFromAddress
} from '../../services/campusLocations';

const SUPPORT_CATEGORIES = [
  { id: 'ORDER_ISSUE', label: 'مشكلة في طلب سابق', desc: 'تأخر في الاستلام، نقص في الوجبة، أو طلب غير صحيح', icon: '🛍️' },
  { id: 'PAYMENT_ISSUE', label: 'الدفع أو المحفظة', desc: 'خصم خاطئ، رصيد المحفظة، أو استرداد المبلغ', icon: '💳' },
  { id: 'TECH_ISSUE', label: 'عطل تقني في التطبيق', desc: 'مشكلة فنية، شاشة لا تستجيب، أو تعليق في النظام', icon: '⚙️' },
  { id: 'GENERAL', label: 'استفسار عام ومساعدة', desc: 'سؤال حول الخدمة، مواعيد العمل، أو شروط التوصيل', icon: '❓' },
  { id: 'SUGGESTION', label: 'اقتراح وتطوير', desc: 'فكرة أو ميزة ترغب في إضافتها لتطوير التطبيق', icon: '💡' },
] as const;


export const ProfileWalletAndAddressesSection: React.FC<any> = ({
  user,
  branch,
  onClose,
  isPointsActive = false,
  name,
  setName,
  isEditingName,
  setIsEditingName,
  savingName,
  loyaltyPoints,
  walletBalance,
  rewardHistory,
  convertingPoints,
  loyaltySettings,
  notifPermission,
  addresses,
  loadingAddresses,
  showAddAddress,
  setShowAddAddress,
  editingAddressId,
  handleStartEditAddress,
  handleCancelEditAddress,
  newTitle,
  setNewTitle,
  newDetails,
  setNewDetails,
  isDefault,
  setIsDefault,
  savingAddress,
  detectingGps,
  capturedGps,
  gpsSuccessMsg,
  setGpsSuccessMsg,
  setShowSupportModal,
  setSupportModalTab,
  setSupportSuccessMsg,
  setSupportErrorMsg,
  supportWhatsappData,
  myTickets,
  setShowDeleteConfirm,
  handleConvertPoints,
  handleEnableNotifications,
  handleSaveName,
  handleDetectGpsLocation,
  handleAddAddress,
  handleDeleteAddress,
}) => {
  return (
    <>
          {/* Student Wallet & Loyalty Points Card */}
          {(() => {
            const walletOnlyHistory = (rewardHistory || []).filter((item: any) => Number(item.walletDiscount) > 0);
            if (!isPointsActive) {
              if (walletBalance <= 0 && walletOnlyHistory.length === 0) {
                return null;
              }
              return (
                <div className="rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-purple-950 text-white p-4 sm:p-5 shadow-xl space-y-3 relative overflow-hidden border border-indigo-500/30">
                  <div className="flex items-center justify-between gap-2 relative z-10">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md border border-white/15">
                        <Wallet className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-white">محفظتي النقدية</h4>
                        <p className="text-[10px] text-indigo-200 font-medium">الرصيد المتاح للخصم الفوري عند الطلب</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 flex items-center justify-between relative z-10">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-200 block">رصيد المحفظة النقدي</span>
                      <div className="text-xl sm:text-2xl font-black text-white mt-0.5 font-mono">
                        {walletBalance.toFixed(0)} <span className="text-xs font-normal text-indigo-200">ج.م</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-emerald-300 font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>متاح للخصم الفوري</span>
                    </div>
                  </div>
                  {walletOnlyHistory.length > 0 && (
                    <div className="pt-2 border-t border-white/15 space-y-1.5 relative z-10">
                      <div className="text-[11px] font-bold text-indigo-200">آخر استخدامات المحفظة:</div>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto overscroll-contain pr-0.5">
                        {walletOnlyHistory.slice(0, 4).map((item: any) => (
                          <div key={item.id} className="flex items-center justify-between text-xs bg-white/10 px-3 py-2 rounded-xl border border-white/10">
                            <span className="text-white font-medium truncate max-w-[180px] sm:max-w-xs">
                              طلب #{item.orderNumber} ({item.branch?.name || 'مطعم'})
                            </span>
                            <span className="text-[10px] bg-rose-400/20 text-rose-300 font-black px-1.5 py-0.5 rounded-md border border-rose-400/30">
                              -{item.walletDiscount} ج.م
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            const ppp = Number(loyaltySettings?.pointsPerPound) > 0
              ? Number(loyaltySettings.pointsPerPound)
              : 0.1;
            const redemptionRate = Number(loyaltySettings?.pointsRedemptionRate) > 0
              ? Number(loyaltySettings.pointsRedemptionRate)
              : 1;
            const minPoints = Number(loyaltySettings?.minPointsToRedeem) >= 0
              ? Number(loyaltySettings.minPointsToRedeem)
              : 0;

            const rawCashback = ppp * redemptionRate * 100;
            const formattedCashback = Number.isInteger(rawCashback)
              ? rawCashback.toString()
              : rawCashback.toFixed(1).replace(/\.0$/, '');

            let pointsEarnDesc = '1 نقطة ولاء لكل 10 ج.م';
            if (ppp < 1 && ppp > 0) {
              const poundsPerPt = Math.round((1 / ppp) * 10) / 10;
              pointsEarnDesc = `1 نقطة ولاء لكل ${poundsPerPt} ج.م`;
            } else if (ppp >= 1) {
              pointsEarnDesc = `${ppp} نقطة ولاء لكل 1 ج.م`;
            }

            let pointsRedeemDesc = `كل نقطة = ${redemptionRate} ج.م رصيد`;
            if (redemptionRate < 0.1 && redemptionRate > 0) {
              pointsRedeemDesc = `كل 100 نقطة = ${(redemptionRate * 100).toFixed(0)} ج.م رصيد`;
            } else if (redemptionRate > 0) {
              const formattedRate = Number.isInteger(redemptionRate)
                ? redemptionRate.toString()
                : redemptionRate.toFixed(2).replace(/\.00$/, '');
              pointsRedeemDesc = `كل نقطة = ${formattedRate} ج.م رصيد`;
            }

            const equivalentVal = Math.round(loyaltyPoints * redemptionRate * 100) / 100;
            const formattedEquivalent = Number.isInteger(equivalentVal)
              ? equivalentVal.toString()
              : equivalentVal.toFixed(1);

            const isEligibleToRedeem = loyaltyPoints > 0 && loyaltyPoints >= minPoints;

            return (
              <div className="rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-purple-950 text-white p-4 sm:p-5 shadow-xl space-y-4 relative overflow-hidden border border-indigo-500/30">
                {/* Ambient Glow */}
                <div className="absolute top-0 right-1/4 w-32 h-20 bg-indigo-500/20 blur-2xl pointer-events-none rounded-full" />
                
                <div className="flex items-center justify-between gap-2 relative z-10">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md border border-white/15">
                      <Wallet className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-white">محفظة ومكافآت UniFood</h4>
                      <p className="text-[10px] text-indigo-200 font-medium">
                        {pointsEarnDesc} • {pointsRedeemDesc}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-300/40 px-2.5 py-1 rounded-full font-black flex items-center gap-1 shrink-0 shadow-2xs">
                    <Gift className="w-3 h-3 text-amber-300" />
                    <span>كاش باك {formattedCashback}%</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 relative z-10">
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 sm:p-3.5 border border-white/15 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-200 block">رصيد المحفظة النقدي</span>
                      <div className="text-xl sm:text-2xl font-black text-white mt-0.5 font-mono">
                        {walletBalance.toFixed(0)} <span className="text-xs font-normal text-indigo-200">ج.م</span>
                      </div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-300 font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>متاح للخصم الفوري</span>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 sm:p-3.5 border border-white/15 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-200 block">نقاط الولاء الحالية</span>
                      <div className="text-xl sm:text-2xl font-black text-amber-300 mt-0.5 flex items-center gap-1 font-mono">
                        <span>{loyaltyPoints}</span>
                        <span className="text-xs font-normal text-white">نقطة</span>
                      </div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-200 font-bold">
                      <span>⭐ تساوي {formattedEquivalent} ج.م رصيد</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleConvertPoints}
                  disabled={convertingPoints || !isEligibleToRedeem}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all relative z-10 ${
                    isEligibleToRedeem
                      ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-md shadow-amber-500/20 active:scale-98 cursor-pointer'
                      : 'bg-white/10 text-indigo-200 cursor-not-allowed opacity-80'
                  }`}
                >
                  <ArrowLeftRight className={`w-4 h-4 ${convertingPoints ? 'animate-spin' : ''}`} />
                  <span>
                    {convertingPoints
                      ? 'جاري التحويل...'
                      : loyaltyPoints <= 0
                      ? 'اطلب الآن لاكتساب نقاط ولاء جديدة'
                      : loyaltyPoints < minPoints
                      ? `الحد الأدنى للاستبدال ${minPoints} نقطة (لديك ${loyaltyPoints})`
                      : `تحويل ${loyaltyPoints} نقطة إلى ${formattedEquivalent} ج.م في المحفظة`}
                  </span>
                </button>

                {rewardHistory.length > 0 && (
                  <div className="pt-2.5 border-t border-white/15 space-y-2 relative z-10">
                    <div className="flex items-center justify-between text-[11px] font-bold text-indigo-200">
                      <span>آخر حركات المكافآت:</span>
                      <span className="text-[10px] text-indigo-300 font-mono">({rewardHistory.length})</span>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto overscroll-contain pr-0.5">
                      {rewardHistory.slice(0, 4).map((item: any) => (
                        <div key={item.id} className="flex items-center justify-between text-xs bg-white/10 hover:bg-white/15 transition-colors px-3 py-2 rounded-xl border border-white/10">
                          <span className="text-white font-medium truncate max-w-[180px] sm:max-w-xs">
                            طلب #{item.orderNumber} ({item.branch?.name || 'مطعم'})
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.pointsEarned > 0 && (
                              <span className="text-[10px] bg-amber-400/20 text-amber-300 font-black px-1.5 py-0.5 rounded-md border border-amber-400/30">
                                +{item.pointsEarned} نقطة
                              </span>
                            )}
                            {item.walletDiscount > 0 && (
                              <span className="text-[10px] bg-rose-400/20 text-rose-300 font-black px-1.5 py-0.5 rounded-md border border-rose-400/30">
                                -{item.walletDiscount} ج.م
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* User Info & Web Push Notification Card */}
          <div className="p-3.5 sm:p-4 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold text-slate-400 shrink-0">الاسم:</span>
                {isEditingName ? (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="px-2.5 py-1 bg-slate-50 border border-indigo-300 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 w-32 sm:w-44"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleSaveName}
                      disabled={savingName}
                      className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                      title="حفظ الاسم"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setName(user.name);
                        setIsEditingName(false);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-black text-slate-900 text-sm truncate">{user.name}</span>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(true)}
                      className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      title="تعديل الاسم"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-bold border border-indigo-100/80 flex items-center gap-1 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>عميل موثق</span>
              </span>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-slate-700 font-mono font-bold bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200/60">
                <Phone className="w-3.5 h-3.5 text-indigo-600" />
                <span>{user.phone}</span>
              </div>

              {notifPermission === 'granted' ? (
                <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 shadow-2xs">
                  <BellRing className="w-3 h-3 text-emerald-600" />
                  <span>إشعارات الهاتف مفعلة</span>
                </span>
              ) : notifPermission !== 'unsupported' ? (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 shadow-sm shadow-indigo-600/20 transition-all active:scale-95 cursor-pointer"
                >
                  <Bell className="w-3 h-3" />
                  <span>تفعيل إشعارات الهاتف</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Saved Addresses Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold shadow-2xs border border-indigo-100/70">
                  <MapPin className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-slate-900">
                    عناويني المحفوظة ({addresses.length})
                  </h4>
                  <p className="text-[10px] text-slate-400">حدد أماكن تواجدك المتكررة للطلب السريع</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (showAddAddress) {
                    handleCancelEditAddress?.();
                  } else {
                    setShowAddAddress(true);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-black transition-all active:scale-95 border border-indigo-200/60 shadow-2xs cursor-pointer"
              >
                <Plus className={`w-3.5 h-3.5 transition-transform ${showAddAddress ? 'rotate-45' : ''}`} />
                <span>{showAddAddress ? 'إلغاء' : 'إضافة عنوان'}</span>
              </button>
            </div>

            {/* Add / Edit Address Form */}
            {showAddAddress && (
              <form onSubmit={handleAddAddress} className="p-4 rounded-3xl bg-indigo-50/50 border border-indigo-200/80 space-y-3 animate-fadeIn shadow-2xs">
                <div className="text-xs font-bold text-indigo-950 flex items-center gap-1">
                  <span>{editingAddressId ? 'تعديل العنوان المحفوظ:' : 'إضافة عنوان استلام جديد:'}</span>
                </div>

                {/* زر سحب الموقع المباشر وتسميته تلقائياً */}
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => handleDetectGpsLocation({ silent: false })}
                    disabled={detectingGps}
                    className="w-full py-2.5 px-3 rounded-2xl text-xs font-black border transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-[0.99] disabled:opacity-50 bg-gradient-to-r from-emerald-500/10 via-teal-500/15 to-emerald-500/10 border-emerald-500/40 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Navigation className={`w-3.5 h-3.5 text-emerald-600 shrink-0 ${detectingGps ? 'animate-spin' : 'animate-pulse'}`} />
                    <span>{detectingGps ? 'جاري سحب موقعك وتحديد أقرب مكان...' : '📍 سحب موقعي الحالي بدقة (GPS)'}</span>
                  </button>

                  {gpsSuccessMsg && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-800 font-bold flex items-center gap-1.5 animate-fadeIn">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
                      <span className="truncate">{gpsSuccessMsg}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    تسمية العنوان (اسم المكان أو المنطقة)
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: المنزل، مقر العمل، الشيخ زايد، عمارة 4..."
                    value={newTitle}
                    onChange={e => {
                      setNewTitle(e.target.value);
                      if (!capturedGps && !detectingGps) {
                        handleDetectGpsLocation({ silent: true });
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      تفاصيل وموقع المكان بالتحديد
                    </label>
                    <span className="text-[10px] text-emerald-700 font-bold">
                      {capturedGps || newDetails.includes('[GPS:') ? '✓ مرتبط بالـ GPS' : 'يرتبط بالـ GPS تلقائياً'}
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="الشارع، رقم العمارة، الدور، رقم الشقة أو تفاصيل إضافية (مثال: عمارة 12 - الدور الثالث - شقة 5)"
                    value={cleanAddressText(newDetails) || newDetails}
                    onFocus={() => {
                      if (!capturedGps && !detectingGps) {
                        handleDetectGpsLocation({ silent: true });
                      }
                    }}
                    onChange={e => {
                      const text = e.target.value;
                      const existingGps = newDetails.match(/\[GPS:[0-9.-]+,[0-9.-]+\]/);
                      if (existingGps) {
                        setNewDetails(`${existingGps[0]} ${text}`);
                      } else if (capturedGps) {
                        setNewDetails(formatAddressWithCoordinates(text, capturedGps.lat, capturedGps.lng));
                      } else {
                        setNewDetails(text);
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                    required
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={e => setIsDefault(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                  <span>تعيين كعنوان رئيسي مفضل</span>
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleCancelEditAddress?.();
                    }}
                    className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {savingAddress ? 'جاري الحفظ...' : editingAddressId ? 'حفظ التعديلات' : 'حفظ العنوان'}
                  </button>
                </div>
              </form>
            )}

            {/* Address List */}
            {loadingAddresses ? (
              <div className="text-center py-6 text-xs text-slate-400">جاري تحميل العناوين...</div>
            ) : addresses.length === 0 ? (
              <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-3xl space-y-2">
                <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-600 font-bold">لا توجد عناوين محفوظة حتى الآن</p>
                <p className="text-[11px] text-slate-400">أضف عنوان منزلك أو عملك لتحديده بنقرة واحدة عند الطلب</p>
              </div>
            ) : (
              <div className="space-y-2">
                {addresses.map((addr: any) => {
                  const savedZone = extractZoneFromAddress(addr.details);
                  return (
                  <div
                    key={addr.id}
                    className="p-3.5 bg-white hover:bg-indigo-50/20 rounded-2xl border border-slate-200/90 hover:border-indigo-200 transition-all flex items-start justify-between gap-3 text-xs shadow-2xs group"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-slate-900 text-xs sm:text-sm">{addr.title}</span>
                        {savedZone && (
                          <span className="text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded-md font-bold">
                            منطقة: {savedZone.zoneName}
                          </span>
                        )}
                        {addr.details?.includes('[GPS:') && (
                          <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-md font-black flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-emerald-600" />
                            <span>GPS</span>
                          </span>
                        )}
                        {addr.isDefault && (
                          <span className="text-[9px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                            افتراضي ★
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500 text-[11px] leading-relaxed">
                        {getDisplayAddress(addr.details, addr.title || 'العنوان المسجل')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditAddress?.(addr)}
                        className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-xl transition-all cursor-pointer active:scale-95"
                        title="تعديل العنوان"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-xl transition-all cursor-pointer active:scale-95"
                        title="حذف العنوان"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Help & Support Center Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 via-purple-50 to-slate-50 border border-indigo-100/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-sm">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-800">
                    {branch?.name ? `مركز البلاغات والشكاوى — ${branch.name}` : 'مركز المساعدة والدعم الفني'}
                  </h4>
                  <p className="text-[10px] text-slate-500">
                    {branch?.name
                      ? `تواصل مباشرة مع إدارة ${branch.name} لحل أي مشكلة أو متابعة طلبك`
                      : 'واجهتك مشكلة أو لديك استفسار؟ فريق الإدارة في خدمتك'}
                  </p>
                </div>
              </div>

              {myTickets.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSupportModalTab('LIST');
                    setShowSupportModal(true);
                  }}
                  className="px-2 py-1 bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-xl text-[10px] font-black flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer active:scale-95"
                >
                  <Inbox className="w-3.5 h-3.5 text-indigo-600" />
                  <span>شكاواي ({myTickets.length})</span>
                  {myTickets.some((t: any) => t.status === 'OPEN' || t.status === 'IN_PROGRESS') && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSupportModalTab('NEW');
                  setSupportErrorMsg(null);
                  setSupportSuccessMsg(null);
                  setShowSupportModal(true);
                }}
                className="w-full py-2.5 px-3 bg-white hover:bg-indigo-50/60 border border-indigo-200 text-indigo-700 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4 text-indigo-600" />
                <span>إرسال بلاغ أو شكوى جديدة</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSupportModalTab('LIST');
                  setSupportErrorMsg(null);
                  setSupportSuccessMsg(null);
                  setShowSupportModal(true);
                }}
                className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
              >
                <Inbox className="w-4 h-4" />
                <span>سجل شكاواي ومتابعة حالتها ({myTickets.length})</span>
              </button>
            </div>

            <a
              href={supportWhatsappData.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 block text-center cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 inline-block ml-1" />
              <span>
                {branch?.name
                  ? `واتساب ${branch.name} المباشر (${supportWhatsappData.whatsappPhone})`
                  : `محادثة واتساب مباشرة للدعم السريع (${supportWhatsappData.whatsappPhone})`}
              </span>
            </a>
          </div>

          {/* Account Security & Deletion Section */}
          <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-rose-950">الأمان وإدارة الحساب</h4>
                  <p className="text-[10px] text-rose-700">حذف الحساب نهائياً وإلغاء تفعيل البيانات</p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              إذا كنت ترغب في حذف حسابك نهائياً من المنظومة، سيتم تفريغ عناوينك المحفوظة ورصيدك فوراً وإلغاء تسجيل الدخول.
            </p>

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full py-2.5 px-3 border border-rose-300 hover:bg-rose-600 hover:text-white text-rose-700 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف حسابي نهائياً</span>
            </button>
          </div>

          {/* Bottom Close Button inside scroll container (No sticky overlap!) */}
          <div className="pt-2 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 active:scale-98 text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-md shadow-slate-900/10 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>إغلاق النافذة</span>
            </button>
          </div>
    </>
  );
};
