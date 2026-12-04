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
import * as XLSX from 'xlsx';
import { api, getFullImageUrl, getPublicWebUrl } from '../../services/api';
import { toast } from '../../utils/toast';
import { cleanAddressText, getDisplayAddress, cleanZoneName } from '../../utils/address';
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


export const BranchDetailsAndPaymentTabs: React.FC<any> = ({
  name,
  setName,
  phone,
  setPhone,
  address,
  setAddress,
  supportPhone,
  setSupportPhone,
  recommenderEnabled,
  setRecommenderEnabled,
  googleMapsUrl,
  setGoogleMapsUrl,
  deliveryZoneMode,
  setDeliveryZoneMode,
  logoUrl,
  logoError,
  setLogoError,
  uploadingLogo,
  deliveryType,
  setDeliveryType,
  deliveryFee,
  setDeliveryFee,
  allowDelivery,
  setAllowDelivery,
  allowPickup,
  setAllowPickup,
  detailsLoading,
  detailsSuccess,
  detailsError,
  deliveryZones,
  newZoneName,
  setNewZoneName,
  newZoneFee,
  setNewZoneFee,
  addingZone,
  p,
  vodafoneCashEnabled,
  setVodafoneCashEnabled,
  vodafoneCashNumber,
  instapayEnabled,
  setInstapayEnabled,
  instapayHandle,
  cardEnabled,
  setCardEnabled,
  requirePaymentProof,
  setRequirePaymentProof,
  paymentProofMode,
  setPaymentProofMode,
  paymentLoading,
  paymentSuccess,
  paymentError,
  activeSettingsTab,
  handleLogoUpload,
  handleAddZone,
  handleDownloadZoneTemplate,
  handleImportZonesExcel,
  handleDeleteZone,
  handleSaveDetails,
  handleSavePaymentMethods,
}) => {
  return (
    <>
      {/* 1. Restaurant Operational Details Form */}
      {activeSettingsTab === 'PROFILE' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm flex flex-col">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">بيانات المطعم والتشغيل</h3>
                  <p className="text-[11px] text-slate-400">تعديل اسم الفرع والموقع ورسوم التوصيل</p>
                </div>
              </div>
            </div>

            {detailsError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{detailsError}</span>
              </div>
            )}

            {detailsSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>تم حفظ وتحديث بيانات المطعم بنجاح!</span>
              </div>
            )}

            <form onSubmit={handleSaveDetails} id="details-form" className="space-y-4">
              {/* شعار المطعم / اللوجو */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {logoUrl && !logoError ? (
                    <img 
                      src={getFullImageUrl(logoUrl)} 
                      alt="لوجو المطعم" 
                      onError={() => setLogoError(true)}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shadow-sm shrink-0 bg-white" 
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <span className="block text-xs font-black text-slate-900">لوجو المطعم</span>
                    <span className="text-[11px] text-slate-500">يظهر للعملاء كشعار رسمي لفرعك</span>
                  </div>
                </div>

                <div>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all border border-indigo-200">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'جاري الرفع...' : (logoUrl ? 'تغيير الشعار' : 'رفع لوجو')}</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      disabled={uploadingLogo} 
                      onChange={handleLogoUpload} 
                      className="hidden" 
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم المطعم / الفرع *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="مثال: كابتن برجر"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم واتساب الشكاوى والبلاغات الخاص بالفرع</label>
                <input
                  type="text"
                  value={supportPhone || ''}
                  onChange={e => setSupportPhone?.(e.target.value)}
                  placeholder="مثال: 01012345678 (اختياري)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                />
              </div>

              <label className="flex items-center justify-between p-3 bg-amber-50/70 rounded-xl border border-amber-200 cursor-pointer">
                <div>
                  <span className="font-bold text-xs text-amber-950 block">🎲 تفعيل ميزة &quot;مش عارف تختار؟&quot; للعملاء</span>
                  <span className="text-[11px] text-amber-800 block mt-0.5">إظهار أو إخفاء زر الترشيح العشوائي في المنيو</span>
                </div>
                <input
                  type="checkbox"
                  checked={recommenderEnabled !== false}
                  onChange={e => setRecommenderEnabled?.(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 cursor-pointer"
                />
              </label>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">موقع الفرع بالتحديد (نص العنوان)</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="text"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="مثال: مجمع الكليات الطبية - بجوار مبنى ج"
                    className="w-full pr-10 pl-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رابط لوكيشن الفرع على خرائط جوجل (Google Maps Link)</label>
                <div className="relative">
                  <ExternalLink className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={e => setGoogleMapsUrl(e.target.value)}
                    placeholder="مثال: https://maps.app.goo.gl/... أو https://goo.gl/maps/..."
                    className="w-full pr-10 pl-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">عند نقر العميل على عنوان الفرع في تطبيق العميل سيفتح هذا اللوكيشن على الخريطة مباشرة</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">أرقام هواتف الفرع (دعم أكثر من رقم)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="مثال: 01023231926 ، 01155554433"
                    className="w-full pr-10 pl-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">يمكنك إدخال أكثر من رقم مفصولاً بفاصلة (،) أو شرطة (/) لتظهر كأرقام متعددة للعميل</span>
              </div>

              {/* Delivery Zone Mode Choice */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-700">نظام فحص نطاق التوصيل للفرع</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryZoneMode('GPS_RADIUS')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      deliveryZoneMode === 'GPS_RADIUS'
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm ring-2 ring-indigo-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    <span>نطاق جغرافي (GPS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZoneMode('MANUAL_ZONES')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      deliveryZoneMode === 'MANUAL_ZONES'
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm ring-2 ring-indigo-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    <span>مناطق بالاسم فقط (يدوي)</span>
                  </button>
                </div>
                <span className="text-[10px] text-slate-500 block">
                  {deliveryZoneMode === 'MANUAL_ZONES'
                    ? 'العميل يختار منطقته يدوياً من القائمة المحددة دون التقيد بإحداثيات GPS.'
                    : 'يتم احتساب المسافة الجغرافية بالكيلومترات ورفض أي طلب خارج نطاق التوصيل.'}
                </span>
              </div>

                {/* Delivery Mode Choice */}
                <div className="space-y-3 pt-1">
                  <label className="block text-xs font-bold text-slate-700">نظام تسعير التوصيل للعملاء</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryType('FIXED')}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        deliveryType === 'FIXED'
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm ring-2 ring-indigo-200'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <DollarSign className="w-3.5 h-3.5 text-indigo-600" />
                      <span>سعر موحد ثابت</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryType('ZONES')}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        deliveryType === 'ZONES'
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm ring-2 ring-indigo-200'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                      <span>مناطق توصيل مخصصة</span>
                    </button>
                  </div>

                  {deliveryType === 'FIXED' ? (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">قيمة رسوم التوصيل الثابتة (ج.م)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={deliveryFee}
                        onChange={e => setDeliveryFee(e.target.value)}
                        className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                      />
                    </div>
                  ) : (
                    <div className="space-y-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-black text-slate-800">مناطق وأحياء التوصيل وأسعارها ({deliveryZones.length})</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleDownloadZoneTemplate}
                            className="px-2.5 py-1 text-[11px] bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="تحميل نموذج ملف إكسيل جاهز للملء"
                          >
                            <Download className="w-3 h-3 text-slate-500" />
                            <span>نموذج Excel</span>
                          </button>
                          <label className="px-2.5 py-1 text-[11px] bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-colors">
                            <FileSpreadsheet className="w-3 h-3 text-indigo-600" />
                            <span>{addingZone ? 'جاري الاستيراد...' : 'رفع إكسيل'}</span>
                            <input
                              type="file"
                              accept=".xlsx,.xls,.csv"
                              disabled={addingZone}
                              onChange={handleImportZonesExcel}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      {/* Existing Zones List */}
                      <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                        {deliveryZones.length === 0 ? (
                          <p className="text-[11px] text-slate-400 text-center py-2.5">لا توجد مناطق مضافة بعد. أضف المناطق أدناه.</p>
                        ) : (
                          deliveryZones.map((zone: any) => (
                            <div key={zone.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 text-xs gap-3 shadow-2xs hover:border-slate-300 transition-all">
                              <span className="font-bold text-slate-800 truncate min-w-0 flex-1" title={cleanZoneName(zone.name)}>
                                {cleanZoneName(zone.name)}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-black text-indigo-600 font-mono px-2 py-0.5 bg-indigo-50 border border-indigo-100 rounded-lg text-xs whitespace-nowrap">
                                  {zone.fee} ج.م
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteZone(zone.id, cleanZoneName(zone.name))}
                                  className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                                  title="حذف المنطقة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Add Zone mini-form */}
                      <div className="flex items-center gap-2 pt-2.5 border-t border-slate-200">
                        <input
                          type="text"
                          placeholder="اسم المنطقة (مثال: مبنى طب أسنان)"
                          value={newZoneName}
                          onChange={e => setNewZoneName(e.target.value)}
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                        />
                        <div className="relative w-20 shrink-0">
                          <input
                            type="number"
                            placeholder="السعر"
                            min="0"
                            value={newZoneFee}
                            onChange={e => setNewZoneFee(e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={addingZone || !newZoneName.trim()}
                          onClick={handleAddZone}
                          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-1 shadow-sm active:scale-95 cursor-pointer"
                          title="إضافة منطقة جديدة"
                        >
                          <Plus className="w-4 h-4" />
                          <span className="hidden sm:inline">إضافة</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Delivery and Pickup toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <label className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                    allowDelivery ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200 bg-slate-50'
                  }`}>
                    <div className="flex items-center gap-2">
                      <Truck className={`w-4 h-4 ${allowDelivery ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <span className="text-xs font-bold text-slate-800">التوصيل للمباني</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowDelivery}
                      onChange={e => setAllowDelivery(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                  </label>

                  <label className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                    allowPickup ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200 bg-slate-50'
                  }`}>
                    <div className="flex items-center gap-2">
                      <ShoppingBag className={`w-4 h-4 ${allowPickup ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <span className="text-xs font-bold text-slate-800">الاستلام من الفرع</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowPickup}
                      onChange={e => setAllowPickup(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                  </label>
                </div>
              </form>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                form="details-form"
                disabled={detailsLoading}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/20 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                {detailsLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>حفظ بيانات الفرع والتوصيل</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. Payment Methods Management Form */}
        {activeSettingsTab === 'PAYMENT' && (
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm flex flex-col">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">طرق الدفع المفعلة للفرع</h3>
                  <p className="text-[11px] text-slate-400">تفعيل أو إيقاف طرق الدفع وكتابة أرقام المحافظ</p>
                </div>
              </div>
            </div>

            {paymentError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{paymentError}</span>
              </div>
            )}

            {paymentSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>تم تحديث طرق الدفع الخاصة بالفرع بنجاح!</span>
              </div>
            )}

            <form onSubmit={handleSavePaymentMethods} id="payment-form" className="space-y-3.5">
              {/* Cash - إجباري دائم */}
              <div className="p-4 rounded-2xl border border-emerald-200/90 bg-emerald-50/25 transition-all shadow-2xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="text-xl shrink-0">💵</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900">الدفع نقداً (كاش عند الاستلام)</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200/70 inline-flex items-center gap-1 shadow-2xs">
                          <Lock className="w-2.5 h-2.5" />
                          <span>إجباري دائم</span>
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                        الدفع كاش متاح دائماً وإجباري لجميع المطاعم ولا يمكن إيقافه
                      </span>
                    </div>
                  </div>
                  <div
                    className="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed opacity-85 rounded-full border-2 border-transparent bg-emerald-600 transition-colors"
                    dir="ltr"
                    title="الدفع كاش إجباري دائم في النظام"
                  >
                    <span className="inline-block h-5 w-5 transform translate-x-5 rounded-full bg-white shadow-sm" />
                  </div>
                </div>
              </div>

              {/* Vodafone Cash */}
              {(() => {
                const isVodafoneLocked = p?.adminVodafoneAllowed === false || !vodafoneCashNumber || !vodafoneCashNumber.trim();
                return (
                  <div className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    vodafoneCashEnabled ? 'border-rose-200 bg-rose-50/20 shadow-2xs' : 'border-slate-200 bg-white'
                  }`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 block truncate">فودافون كاش ومحافظ الهاتف</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isVodafoneLocked
                                ? 'bg-slate-100 text-slate-500 border border-slate-200'
                                : (vodafoneCashEnabled ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-slate-100 text-slate-500')
                            }`}>
                              {isVodafoneLocked ? 'مغلق بالإدارة' : (vodafoneCashEnabled ? 'مفعّل' : 'معطّل')}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">تحويل المبلغ لمحفظة كاش المحددة</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={vodafoneCashEnabled}
                        disabled={isVodafoneLocked}
                        onClick={() => {
                          if (isVodafoneLocked) {
                            toast.error('تم إيقاف الخدمة من لوحة التحكم أو لم يتم اعتماد رقم المحفظة بعد');
                            return;
                          }
                          setVodafoneCashEnabled(!vodafoneCashEnabled);
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                          isVodafoneLocked
                            ? 'opacity-40 cursor-not-allowed bg-slate-300'
                            : (vodafoneCashEnabled ? 'bg-rose-600 cursor-pointer' : 'bg-slate-200 cursor-pointer')
                        }`}
                        dir="ltr"
                        title={isVodafoneLocked ? 'تم إيقاف فودافون كاش من لوحة التحكم' : (vodafoneCashEnabled ? 'إيقاف استقبال فودافون كاش' : 'تفعيل استقبال فودافون كاش')}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                            vodafoneCashEnabled && !isVodafoneLocked ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {isVodafoneLocked && (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>مغلق من لوحة التحكم الرئيسية (لا يمكن التفعيل حتى تعتمدها الإدارة)</span>
                      </div>
                    )}

                    {/* رقم المحفظة للقراءة فقط */}
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                          <Lock className="w-3 h-3 text-slate-400" />
                          <span>رقم محفظة كاش الخاصة بالمطعم:</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-medium">يتم ضبطه وتعديله من الإدارة</span>
                      </div>
                      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                        <span className="text-xs font-mono font-black text-slate-900 tracking-wider">
                          {vodafoneCashNumber || 'لم يُحدد رقم محفظة من الإدارة بعد'}
                        </span>
                        {vodafoneCashNumber && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(vodafoneCashNumber);
                              toast.success('تم نسخ رقم المحفظة');
                            }}
                            className="text-[11px] text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-rose-50 transition-colors"
                            title="نسخ الرقم"
                          >
                            <Copy className="w-3 h-3" />
                            <span>نسخ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* InstaPay */}
              {(() => {
                const isInstapayLocked = p?.adminInstapayAllowed === false || !instapayHandle || !instapayHandle.trim();
                return (
                  <div className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    instapayEnabled ? 'border-indigo-200 bg-indigo-50/20 shadow-2xs' : 'border-slate-200 bg-white'
                  }`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                          <Zap className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 block truncate">إنستاباي (InstaPay)</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isInstapayLocked
                                ? 'bg-slate-100 text-slate-500 border border-slate-200'
                                : (instapayEnabled ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' : 'bg-slate-100 text-slate-500')
                            }`}>
                              {isInstapayLocked ? 'مغلق بالإدارة' : (instapayEnabled ? 'مفعّل' : 'معطّل')}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">تحويل فوري عبر عنوان IPA أو الحساب البنكي</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={instapayEnabled}
                        disabled={isInstapayLocked}
                        onClick={() => {
                          if (isInstapayLocked) {
                            toast.error('تم إيقاف الخدمة من لوحة التحكم أو لم يتم اعتماد معرف إنستاباي بعد');
                            return;
                          }
                          setInstapayEnabled(!instapayEnabled);
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                          isInstapayLocked
                            ? 'opacity-40 cursor-not-allowed bg-slate-300'
                            : (instapayEnabled ? 'bg-indigo-600 cursor-pointer' : 'bg-slate-200 cursor-pointer')
                        }`}
                        dir="ltr"
                        title={isInstapayLocked ? 'تم إيقاف إنستاباي من لوحة التحكم' : (instapayEnabled ? 'إيقاف استقبال إنستاباي' : 'تفعيل استقبال إنستاباي')}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                            instapayEnabled && !isInstapayLocked ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {isInstapayLocked && (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>مغلق من لوحة التحكم الرئيسية (لا يمكن التفعيل حتى تعتمدها الإدارة)</span>
                      </div>
                    )}

                    {/* معرف إنستاباي للقراءة فقط */}
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                          <Lock className="w-3 h-3 text-slate-400" />
                          <span>معرف إنستاباي IPA الخاص بالمطعم:</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-medium">يتم ضبطه وتعديله من الإدارة</span>
                      </div>
                      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                        <span className="text-xs font-mono font-black text-slate-900 tracking-wider">
                          {instapayHandle || 'لم يُحدد عنوان إنستاباي من الإدارة بعد'}
                        </span>
                        {instapayHandle && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(instapayHandle);
                              toast.success('تم نسخ معرف إنستاباي');
                            }}
                            className="text-[11px] text-indigo-600 hover:text-indigo-700 font-bold flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-indigo-50 transition-colors"
                            title="نسخ المعرف"
                          >
                            <Copy className="w-3 h-3" />
                            <span>نسخ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Card */}
              <div className={`p-4 rounded-2xl border transition-all ${
                cardEnabled ? 'border-sky-200 bg-sky-50/20 shadow-2xs' : 'border-slate-200 bg-white'
              }`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 block truncate">الدفع ببطاقات فيزا / ماستركارد</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          cardEnabled ? 'bg-sky-100 text-sky-800 border border-sky-200' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {cardEnabled ? 'مفعّل' : 'معطّل'}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">بوابة الدفع الإلكتروني المباشر</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={cardEnabled}
                    onClick={() => setCardEnabled(!cardEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      cardEnabled ? 'bg-sky-600' : 'bg-slate-200'
                    }`}
                    dir="ltr"
                    title={cardEnabled ? 'إيقاف الدفع بالبطاقات' : 'تفعيل الدفع بالبطاقات'}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                        cardEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* تحصيل المحافظ الإلكترونية وإنستاباي (3 أوضاع متكاملة) */}
              {(vodafoneCashEnabled || instapayEnabled) && (
                <div className="p-4 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/50 to-amber-50/30 space-y-3 shadow-2xs transition-all">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      سياسة تحصيل المحافظ الإلكترونية وإنستاباي
                    </span>
                    <span className="text-[11px] text-slate-600 block leading-tight mt-0.5">
                      اختر متى يرفع العميل صورة إيصال التحويل عند اختيار فودافون كاش أو إنستاباي:
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {[
                      {
                        key: 'BEFORE_ORDER' as const,
                        title: '🔒 إلزام الدفع ورفع الإيصال قبل إتمام الطلب',
                        desc: 'يُطلب رقم المحفظة/الحساب وصورة الإيصال قبل إرسال الطلب',
                      },
                      {
                        key: 'AFTER_ORDER' as const,
                        title: '🧾 الطلب أولاً ثم رفع الإيصال بعد الطلب',
                        desc: 'يتم تأكيد الطلب أولاً ويرفع العميل صورة الإيصال من شاشة متابعة الطلب',
                      },
                      {
                        key: 'WITH_DRIVER' as const,
                        title: '🛵 الدفع والتحويل عند الاستلام مع الطيار',
                        desc: 'يُعرض الرقم للعميل للتحويل المباشر عند وصول الطيار بدون رفع إيصال',
                      },
                    ].map((opt) => {
                      const currentMode =
                        paymentProofMode || (requirePaymentProof ? 'BEFORE_ORDER' : 'WITH_DRIVER');
                      const active = currentMode === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setPaymentProofMode?.(opt.key);
                            setRequirePaymentProof(opt.key === 'BEFORE_ORDER');
                          }}
                          className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                          }`}
                        >
                          <div className="font-black text-xs">{opt.title}</div>
                          <div className={`text-[10px] mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </form>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              form="payment-form"
              disabled={paymentLoading}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-md shadow-amber-600/20 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              {paymentLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>حفظ طرق الدفع</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
