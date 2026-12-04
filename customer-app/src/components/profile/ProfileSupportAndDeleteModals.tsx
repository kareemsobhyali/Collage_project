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
  extractCoordinatesFromAddress
} from '../../services/campusLocations';

const SUPPORT_CATEGORIES = [
  { id: 'ORDER_ISSUE', label: 'مشكلة في طلب سابق', desc: 'تأخر في الاستلام، نقص في الوجبة، أو طلب غير صحيح', icon: '🛍️' },
  { id: 'PAYMENT_ISSUE', label: 'الدفع أو المحفظة', desc: 'خصم خاطئ، رصيد المحفظة، أو استرداد المبلغ', icon: '💳' },
  { id: 'TECH_ISSUE', label: 'عطل تقني في التطبيق', desc: 'مشكلة فنية، شاشة لا تستجيب، أو تعليق في النظام', icon: '⚙️' },
  { id: 'GENERAL', label: 'استفسار عام ومساعدة', desc: 'سؤال حول الخدمة، مواعيد العمل، أو شروط التوصيل', icon: '❓' },
  { id: 'SUGGESTION', label: 'اقتراح وتطوير', desc: 'فكرة أو ميزة ترغب في إضافتها لتطوير التطبيق', icon: '💡' },
] as const;


export const ProfileSupportAndDeleteModals: React.FC<any> = ({
  name,
  branch,
  showSupportModal,
  setShowSupportModal,
  supportModalTab,
  setSupportModalTab,
  supportCategory,
  setSupportCategory,
  supportSubject,
  setSupportSubject,
  supportMessage,
  setSupportMessage,
  supportOrderNumber,
  setSupportOrderNumber,
  sendingSupport,
  supportSuccessMsg,
  supportErrorMsg,
  supportWhatsappData,
  myTickets,
  loadingMyTickets,
  fetchMyTickets,
  isOrderRequired,
  customerOrders,
  loadingCustomerOrders,
  selectedOrder,
  setSelectedOrder,
  isOrderDropdownOpen,
  setIsOrderDropdownOpen,
  manualOrderInputMode,
  setManualOrderInputMode,
  handleSelectOrder,
  showDeleteConfirm,
  setShowDeleteConfirm,
  deletingAccount,
  deleteAccountError,
  handleSubmitSupport,
  handleConfirmDeleteAccount,
}) => {
  return (
    <>
        {/* Support Ticket Modal Dialog */}
        {showSupportModal && (
          <div 
            className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowSupportModal(false);
            }}
            onTouchMove={(e) => {
              if (e.target === e.currentTarget) e.preventDefault();
            }}
          >
            <div 
              className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[92dvh] sm:max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile drag handle */}
              <div className="w-12 h-1 bg-slate-300 rounded-full mx-auto my-2 sm:hidden shrink-0" />

              {/* Header */}
              <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <LifeBuoy className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">
                      {branch?.name ? `بلاغات وشكاوى ${branch.name}` : 'مركز البلاغات والدعم الفني'}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium">
                      {branch?.name
                        ? `يتم إرسال البلاغ مباشرة إلى إدارة ${branch.name}`
                        : 'متابعة فورية وحل سريع لجميع مشاكلك'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSupportModal(false)}
                  className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Top Navigation Tabs: New Ticket vs Tickets History */}
              <div className="flex border-b border-slate-200 bg-slate-100/70 p-1.5 gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSupportModalTab('NEW')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    supportModalTab === 'NEW'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>تقديم بلاغ جديد</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSupportModalTab('LIST')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    supportModalTab === 'LIST'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <Inbox className="w-4 h-4" />
                  <span>سجل شكاواي</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    supportModalTab === 'LIST'
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}>
                    {myTickets.length}
                  </span>
                  {myTickets.some((t: any) => t.status === 'OPEN' || t.status === 'IN_PROGRESS') && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  )}
                </button>
              </div>

              {supportModalTab === 'LIST' ? (
                /* Tickets List View */
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="p-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
                    <span className="text-[11px] font-bold text-slate-500">
                      يتم تحديث الشكاوى والردود لحظياً فور اعتمادها ⚡
                    </span>
                    <button
                      type="button"
                      onClick={fetchMyTickets}
                      disabled={loadingMyTickets}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                      title="تحديث القائمة"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${loadingMyTickets ? 'animate-spin text-indigo-600' : ''}`} />
                      <span>تحديث</span>
                    </button>
                  </div>

                  <div className="p-4 space-y-3 overflow-y-auto modal-scroll flex-1">
                    {loadingMyTickets ? (
                      <div className="text-center py-12 text-slate-400 space-y-2">
                        <RotateCw className="w-6 h-6 animate-spin mx-auto text-indigo-600" />
                        <p className="text-xs font-bold">جاري تحميل شكاواك...</p>
                      </div>
                    ) : myTickets.length === 0 ? (
                      <div className="p-8 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-3xl space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                          <Inbox className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-slate-800 font-black">لا توجد شكاوى مسجلة حتى الآن</p>
                          <p className="text-[11px] text-slate-500">
                            إذا واجهتك أي مشكلة في طلب أو في الدفع، يمكنك تقديم بلاغ جديد فوراً وسيقوم المشرف بمتابعتها.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSupportModalTab('NEW')}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-sm cursor-pointer"
                        >
                          تقديم بلاغ جديد الآن
                        </button>
                      </div>
                    ) : (
                      myTickets.map((ticket: any) => {
                        const statusConfig = 
                          ticket.status === 'RESOLVED' ? { text: 'تم الحل والمعالجة', bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' } :
                          ticket.status === 'IN_PROGRESS' ? { text: 'جاري المتابعة والحل', bg: 'bg-blue-50 text-blue-800 border-blue-200', dot: 'bg-blue-500' } :
                          ticket.status === 'REJECTED' ? { text: 'مرفوضة / مغلقة', bg: 'bg-rose-50 text-rose-800 border-rose-200', dot: 'bg-rose-500' } :
                          { text: 'قيد المراجعة والانتظار', bg: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500 animate-pulse' };

                        const formattedDate = new Date(ticket.createdAt).toLocaleString('ar-EG', {
                          month: 'numeric',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: 'numeric',
                        });

                        return (
                          <div
                            key={ticket.id}
                            className="p-3.5 bg-white border border-slate-200/90 rounded-2xl space-y-2.5 shadow-2xs hover:border-indigo-200 transition-all text-right"
                          >
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${statusConfig.bg}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                                  <span>{statusConfig.text}</span>
                                </span>
                                {ticket.categoryLabel && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                    {ticket.categoryLabel}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>{formattedDate}</span>
                              </span>
                            </div>

                            <div>
                              <h5 className="text-xs font-black text-slate-900 leading-snug">{ticket.subject}</h5>
                              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                {ticket.message}
                              </p>
                            </div>

                            {/* Order Details Pill if linked */}
                            {ticket.orderNumber && (
                              <div className="p-2 bg-indigo-50/60 border border-indigo-100 rounded-xl flex items-center justify-between gap-2 text-[11px]">
                                <div className="flex items-center gap-2 text-indigo-950 font-bold min-w-0 truncate">
                                  <Receipt className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  <span>طلب رقم: #{ticket.orderNumber}</span>
                                  {ticket.branchName && (
                                    <span className="text-slate-500 font-normal truncate">• {ticket.branchName}</span>
                                  )}
                                </div>
                                {ticket.orderTotal && (
                                  <span className="font-black text-indigo-700 font-mono shrink-0">
                                    {ticket.orderTotal} ج.م
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Admin Reply */}
                            {ticket.adminNotes && (
                              <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                                <div className="flex items-center gap-1.5 text-emerald-900 text-[10px] font-black">
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>رد إدارة التطبيق:</span>
                                </div>
                                <p className="text-[11px] text-emerald-950 font-medium leading-relaxed">
                                  {ticket.adminNotes}
                                </p>
                              </div>
                            )}

                            {/* Branch Reply */}
                            {ticket.branchNotes && (
                              <div className="p-2.5 bg-purple-50/70 border border-purple-200 rounded-xl space-y-1">
                                <div className="flex items-center gap-1.5 text-purple-900 text-[10px] font-black">
                                  <Store className="w-3.5 h-3.5 text-purple-600" />
                                  <span>رد المطعم:</span>
                                </div>
                                <p className="text-[11px] text-purple-950 font-medium leading-relaxed">
                                  {ticket.branchNotes}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Bottom Tab Switch Button */}
                  <div className="p-3.5 border-t border-slate-100 bg-slate-50 flex items-center gap-2.5 shrink-0 pb-safe">
                    <button
                      type="button"
                      onClick={() => setSupportModalTab('NEW')}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/25 active:scale-98 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                      <span>تقديم بلاغ جديد</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Form Content - Scrollable */
                <form onSubmit={handleSubmitSupport} className="flex-1 flex flex-col min-h-0 overflow-hidden">
                <div className="p-4 space-y-3.5 overflow-y-auto modal-scroll flex-1">
                  {/* WhatsApp Fast Track Banner */}
                  <a
                    href={supportWhatsappData.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <MessageCircle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 text-right">
                        <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                          <span>تحتاج رداً فورياً ومباشراً؟</span>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 bg-emerald-200 text-emerald-900 rounded-full">واتساب</span>
                        </div>
                        <p className="text-[11px] text-emerald-700 font-medium mt-0.5 leading-snug">
                          {branch?.name
                            ? `تحدث مباشرة مع خدمة عملاء ${branch.name} على ${supportWhatsappData.whatsappPhone}`
                            : `تحدث مع مشرف الدعم لحل المشكلة فوراً على ${supportWhatsappData.whatsappPhone}`}
                        </p>
                      </div>
                    </div>
                    <span className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-black rounded-xl shrink-0 shadow-xs active:scale-95">
                      محادثة
                    </span>
                  </a>

                  <div className="relative flex items-center justify-center my-0.5">
                    <div className="border-t border-slate-200 w-full" />
                    <span className="bg-white px-3 text-[10px] font-bold text-slate-400 shrink-0">
                      {branch?.name ? `أو سجّل بلاغاً لإدارة ${branch.name}` : 'أو سجّل تذكرة داخل المنظومة'}
                    </span>
                  </div>

                  {supportErrorMsg && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{supportErrorMsg}</span>
                    </div>
                  )}

                  {supportSuccessMsg && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
                      <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{supportSuccessMsg}</span>
                    </div>
                  )}

                  {/* Fully Visible Category Selection - No Truncation */}
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-2">
                      اختر نوع المشكلة / الموضوع:
                    </label>
                    <div className="space-y-2">
                      {SUPPORT_CATEGORIES.map((cat) => {
                        const isSelected = supportCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSupportCategory(cat.id as any)}
                            className={`w-full p-2.5 sm:p-3 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between gap-3 active:scale-98 ${
                              isSelected
                                ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-600/20 shadow-xs'
                                : 'bg-slate-50 border-slate-200/90 hover:bg-slate-100 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-xl shrink-0">{cat.icon}</span>
                              <div className="text-right">
                                <div className={`text-xs font-black ${isSelected ? 'text-indigo-950' : 'text-slate-900'}`}>
                                  {cat.label}
                                </div>
                                <div className={`text-[11px] leading-relaxed mt-0.5 ${isSelected ? 'text-indigo-700 font-bold' : 'text-slate-500'}`}>
                                  {cat.desc}
                                </div>
                              </div>
                            </div>

                            <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 transition-all ${
                              isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Subject input */}
                  <div>
                    <label className="block text-[11px] font-black text-slate-700 mb-1">
                      عنوان البلاغ أو المشكلة <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: خصم خاطئ من المحفظة، تأخر استلام طلب..."
                      value={supportSubject}
                      onChange={(e) => setSupportSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all placeholder:text-slate-400"
                      required
                    />
                  </div>

                  {/* Combobox for Order Selection - Mandatory for ORDER_ISSUE and PAYMENT_ISSUE */}
                  {isOrderRequired && (
                    <div className="space-y-1.5 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-black text-slate-800">
                          {supportCategory === 'PAYMENT_ISSUE' 
                            ? 'الطلب المتعلق بمشكلة الدفع أو الخصم' 
                            : 'الطلب المراد تقديم البلاغ عنه'}: <span className="text-rose-600 font-bold">* (إجباري)</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setManualOrderInputMode(!manualOrderInputMode);
                            setIsOrderDropdownOpen(false);
                          }}
                          className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                        >
                          {manualOrderInputMode ? '← اختيار من طلباتي السابقة' : 'كتابة رقم الطلب يدوياً؟'}
                        </button>
                      </div>

                      {manualOrderInputMode ? (
                        <div className="space-y-1">
                          <input
                            type="text"
                            placeholder="اكتب رقم الطلب هنا (مثال: 1042)..."
                            value={supportOrderNumber}
                            onChange={(e) => {
                              setSupportOrderNumber(e.target.value);
                              setSelectedOrder(null);
                            }}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all placeholder:font-sans placeholder:text-slate-400"
                            required={isOrderRequired}
                          />
                          <p className="text-[10px] text-slate-400">
                            يرجى كتابة رقم الطلب بدقة حتى يتمكن فريق الإدارة من مراجعة تفاصيله وحل المشكلة.
                          </p>
                        </div>
                      ) : loadingCustomerOrders ? (
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 flex items-center justify-center gap-2 animate-pulse">
                          <Receipt className="w-4 h-4 animate-spin text-indigo-600" />
                          <span>جاري تحميل قائمة طلباتك السابقة...</span>
                        </div>
                      ) : customerOrders.length === 0 ? (
                        <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-2">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <p className="font-bold text-[11px]">لم يتم العثور على طلبات سابقة مسجلة بحسابك، يرجى كتابة رقم الطلب يدوياً:</p>
                          </div>
                          <input
                            type="text"
                            placeholder="اكتب رقم الطلب يدوياً (مثال: 1042)..."
                            value={supportOrderNumber}
                            onChange={(e) => setSupportOrderNumber(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                            required={isOrderRequired}
                          />
                        </div>
                      ) : (
                        <div className="relative">
                          {/* Combobox Trigger Button */}
                          <button
                            type="button"
                            onClick={() => setIsOrderDropdownOpen(!isOrderDropdownOpen)}
                            className={`w-full p-2.5 sm:p-3 rounded-2xl border text-right transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                              selectedOrder
                                ? 'bg-indigo-50/80 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs'
                                : isOrderDropdownOpen
                                ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                selectedOrder ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-200 text-slate-600'
                              }`}>
                                <Receipt className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1 text-right">
                                {selectedOrder ? (
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-black text-indigo-950 font-mono">
                                        طلب #{selectedOrder.orderNumber}
                                      </span>
                                      <span className="text-[10px] font-bold text-slate-500 truncate">
                                        • {selectedOrder.branch?.name || 'المطعم'}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-indigo-700 font-bold truncate mt-0.5">
                                      {selectedOrder.total} ج.م • {new Date(selectedOrder.createdAt).toLocaleDateString('ar-EG')}
                                      {selectedOrder.items && selectedOrder.items.length > 0 && (
                                        <span className="text-slate-500 font-normal mr-1">
                                          ({selectedOrder.items.map((it: any) => it.itemName).slice(0, 2).join('، ')}
                                          {selectedOrder.items.length > 2 ? '...' : ''})
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <div className="text-xs font-bold text-slate-700">
                                      اضغط لاختيار الطلب من قائمتك...
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                      لديك {customerOrders.length} طلب سابق متاح للاختيار
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {selectedOrder && (
                                <span 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedOrder(null);
                                    setSupportOrderNumber('');
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                                  title="إلغاء التحديد"
                                >
                                  <X className="w-4 h-4" />
                                </span>
                              )}
                              <div className="p-1 text-slate-400">
                                {isOrderDropdownOpen ? (
                                  <ChevronUp className="w-4 h-4 text-indigo-600" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </div>
                            </div>
                          </button>

                          {/* Dropdown Menu */}
                          {isOrderDropdownOpen && (
                            <div className="absolute top-full right-0 left-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 overflow-hidden animate-fadeIn max-h-56 overflow-y-auto modal-scroll p-1.5 space-y-1">
                              <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-100 flex items-center justify-between">
                                <span>اختر الطلب الذي واجهتك مشكلة به ({customerOrders.length} طلب):</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsOrderDropdownOpen(false);
                                    setManualOrderInputMode(true);
                                  }}
                                  className="text-indigo-600 hover:underline font-bold cursor-pointer"
                                >
                                  كتابة يدوي
                                </button>
                              </div>

                              {customerOrders.map((order: any) => {
                                const isCurrent = selectedOrder?.id === order.id || supportOrderNumber === String(order.orderNumber);
                                const orderDate = new Date(order.createdAt).toLocaleDateString('ar-EG', {
                                  month: 'numeric',
                                  day: 'numeric',
                                  hour: 'numeric',
                                  minute: 'numeric',
                                });
                                const statusText = 
                                  order.status === 'COMPLETED' ? 'مكتمل' :
                                  order.status === 'REJECTED' ? 'ملغي' :
                                  order.status === 'READY' ? 'جاهز' :
                                  order.status === 'PREPARING' ? 'قيد التحضير' : 'قيد المعالجة';
                                const statusClass =
                                  order.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                  order.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                  'bg-amber-50 text-amber-700 border-amber-200';

                                return (
                                  <button
                                    key={order.id}
                                    type="button"
                                    onClick={() => handleSelectOrder(order)}
                                    className={`w-full p-2 rounded-xl text-right transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                                      isCurrent
                                        ? 'bg-indigo-50/90 border border-indigo-400 font-bold'
                                        : 'hover:bg-slate-50 border border-transparent'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-mono font-black ${
                                        isCurrent ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                                      }`}>
                                        #{order.orderNumber}
                                      </div>
                                      <div className="min-w-0 text-right">
                                        <div className="text-xs font-black text-slate-900 truncate">
                                          {order.branch?.name || 'المطعم'}
                                          <span className="text-[10px] font-normal text-slate-400 mr-2">
                                            {orderDate}
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-slate-500 truncate">
                                          {order.items?.map((it: any) => `${it.quantity}x ${it.itemName}`).join('، ') || `${order.total} ج.م`}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-xs font-black text-slate-900 font-mono">
                                        {order.total} ج.م
                                      </span>
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${statusClass}`}>
                                        {statusText}
                                      </span>
                                      {isCurrent && (
                                        <Check className="w-3.5 h-3.5 text-indigo-600 stroke-[3]" />
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message textarea */}
                  <div>
                    <label className="block text-[11px] font-black text-slate-700 mb-1">
                      تفاصيل المشكلة <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="اشرح المشكلة بالتفصيل حتى يتمكن المشرف من حلها سريعاً..."
                      value={supportMessage}
                      onChange={(e) => setSupportMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all placeholder:text-slate-400 resize-none"
                      required
                    />
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-3.5 border-t border-slate-100 bg-slate-50 flex items-center gap-2.5 shrink-0 pb-safe">
                  <button
                    type="button"
                    onClick={() => setShowSupportModal(false)}
                    className="flex-1 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={sendingSupport}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/25 active:scale-98 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {sendingSupport
                        ? 'جاري الإرسال...'
                        : branch?.name
                        ? `إرسال إلى ${branch.name}`
                        : 'إرسال للإدارة'}
                    </span>
                  </button>
                </div>
              </form>
              )}
            </div>
          </div>
        )}

        {/* Delete Account Confirmation Dialog */}
        {showDeleteConfirm && (
          <div 
            className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
            onClick={(e) => {
              if (e.target === e.currentTarget && !deletingAccount) setShowDeleteConfirm(false);
            }}
            onTouchMove={(e) => {
              if (e.target === e.currentTarget) e.preventDefault();
            }}
          >
            <div 
              className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-4 border border-rose-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
                <ShieldAlert className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h4 className="text-sm font-black text-slate-900">هل أنت متأكد من حذف حسابك؟</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  سيؤدي هذا الإجراء إلى حذف جميع عناوينك المسجلة، نقاط الولاء، ورصيدك في المحفظة نهائياً. لا يمكن التراجع عن هذا الإجراء بعد تنفيذه.
                </p>
              </div>

              {deleteAccountError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteAccountError}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  إلغاء وتراجع
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={handleConfirmDeleteAccount}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-600/25 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deletingAccount ? 'جاري الحذف...' : 'نعم، حذف الحساب'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
    </>
  );
};
