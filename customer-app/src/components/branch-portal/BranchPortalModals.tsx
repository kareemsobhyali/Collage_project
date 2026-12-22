import React from 'react';
import {
  Sparkles,
  X,
  Phone,
  MapPin,
  Printer,
  Flame,
  Check,
  Users,
  ShieldCheck,
  FolderTree,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { api, getFullImageUrl } from '../../services/api';

interface BranchPortalModalsProps {
  // 0. Custom Addon Proposal Modal
  proposingAddonOrder: any;
  setProposingAddonOrder: (order: any) => void;
  addonName: string;
  setAddonName: (val: string) => void;
  addonPrice: string;
  setAddonPrice: (val: string) => void;
  addonNote: string;
  setAddonNote: (val: string) => void;
  submittingAddon: boolean;
  onSendAddonProposal: (e: React.FormEvent) => void;
  // 1. Cancellation with Compensation Modal
  cancellingOrder: any;
  setCancellingOrder: (order: any) => void;
  cancelReason: string;
  setCancelReason: (val: string) => void;
  sendCompensation: boolean;
  setSendCompensation: (val: boolean) => void;
  compensationPercent: string;
  setCompensationPercent: (val: string) => void;
  orderActionLoading: boolean;
  onConfirmCancelOrder: () => void;
  // 2. Assign Driver Modal
  assigningOrder: any;
  setAssigningOrder: (order: any) => void;
  drivers: any[];
  selectedDriverId: string;
  setSelectedDriverId: (val: string) => void;
  onConfirmAssignDriver: () => void;
  // 3. Add / Edit Item Modal
  showItemModal: boolean;
  setShowItemModal: (val: boolean) => void;
  editingItem: any;
  itemName: string;
  setItemName: (val: string) => void;
  itemCategoryId: string;
  setItemCategoryId: (val: string) => void;
  categories: any[];
  itemPrice: string;
  setItemPrice: (val: string) => void;
  itemDesc: string;
  setItemDesc: (val: string) => void;
  itemImageUrl: string;
  setItemImageUrl: (val: string) => void;
  itemIsDeal: boolean;
  setItemIsDeal: (val: boolean) => void;
  itemOriginalPrice: string;
  setItemOriginalPrice: (val: string) => void;
  itemStockQuantity?: string;
  setItemStockQuantity?: (val: string) => void;
  savingItem: boolean;
  onSaveItemSubmit: (e: React.FormEvent) => void;
  // 3.5 Add / Edit Category Modal
  storeDisplayMode?: string;
  showAddCategoryModal: boolean;
  setShowAddCategoryModal: (val: boolean) => void;
  editingCategory: any;
  newCategoryName: string;
  setNewCategoryName: (val: string) => void;
  newCategoryParentId: string;
  setNewCategoryParentId: (val: string) => void;
  newCategoryImageUrl: string;
  setNewCategoryImageUrl: (val: string) => void;
  uploadingCategoryImage: boolean;
  onUploadCategoryImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  newCategoryIsDeals: boolean;
  setNewCategoryIsDeals: (val: boolean) => void;
  savingCategory: boolean;
  onSaveCategorySubmit: (e: React.FormEvent) => void;
  // 4. Order Details Modal
  selectedOrderDetails: any;
  setSelectedOrderDetails: (order: any) => void;
  // 5. Flash Deal Modal
  showDealModal: boolean;
  setShowDealModal: (val: boolean) => void;
  editingDeal: any;
  dealTitle: string;
  setDealTitle: (val: string) => void;
  dealSubtitle: string;
  setDealSubtitle: (val: string) => void;
  dealOriginalPrice: string;
  setDealOriginalPrice: (val: string) => void;
  dealDiscountPrice: string;
  setDealDiscountPrice: (val: string) => void;
  dealBadgeText: string;
  setDealBadgeText: (val: string) => void;
  dealExpiresAt: string;
  setDealExpiresAt: (val: string) => void;
  dealIsUnlimited: boolean;
  setDealIsUnlimited: (val: boolean) => void;
  dealMaxQuantity: string;
  setDealMaxQuantity: (val: string) => void;
  dealImageUrl?: string;
  setDealImageUrl?: (val: string) => void;
  savingDeal: boolean;
  onSaveDeal: () => void;
  // 6. Customer CRM & Block Modal
  selectedCustomerForCrm: any;
  setSelectedCustomerForCrm: (customer: any) => void;
  crmIsBlocked: boolean;
  setCrmIsBlocked: (val: boolean) => void;
  crmNotes: string;
  setCrmNotes: (val: string) => void;
  savingCrm: boolean;
  onSaveCustomerCrm: () => void;
  // 7. Manager Password Change Modal
  showChangePasswordModal: boolean;
  setShowChangePasswordModal: (val: boolean) => void;
  currentPass: string;
  setCurrentPass: (val: string) => void;
  newPass: string;
  setNewPass: (val: string) => void;
  confirmPass: string;
  setConfirmPass: (val: string) => void;
  changingPass: boolean;
  onChangePassword: (e: React.FormEvent) => void;
  // 8. Delivery Zone & Fee Assignment Modal
  deliveryZones?: any[];
  editingZoneOrder?: any;
  setEditingZoneOrder?: (order: any) => void;
  zoneAssignMode?: 'EXISTING' | 'MANUAL';
  setZoneAssignMode?: (mode: 'EXISTING' | 'MANUAL') => void;
  selectedExistingZoneId?: string;
  setSelectedExistingZoneId?: (val: string) => void;
  manualZoneName?: string;
  setManualZoneName?: (val: string) => void;
  manualDeliveryFee?: string;
  setManualDeliveryFee?: (val: string) => void;
  saveManualZoneToBranch?: boolean;
  setSaveManualZoneToBranch?: (val: boolean) => void;
  savingOrderZone?: boolean;
  onSaveOrderDeliveryZone?: (e: React.FormEvent) => void;
}

export const BranchPortalModals: React.FC<BranchPortalModalsProps> = ({
  proposingAddonOrder,
  setProposingAddonOrder,
  addonName,
  setAddonName,
  addonPrice,
  setAddonPrice,
  addonNote,
  setAddonNote,
  submittingAddon,
  onSendAddonProposal,
  cancellingOrder,
  setCancellingOrder,
  cancelReason,
  setCancelReason,
  sendCompensation,
  setSendCompensation,
  compensationPercent,
  setCompensationPercent,
  orderActionLoading,
  onConfirmCancelOrder,
  assigningOrder,
  setAssigningOrder,
  drivers,
  selectedDriverId,
  setSelectedDriverId,
  onConfirmAssignDriver,
  showItemModal,
  setShowItemModal,
  editingItem,
  itemName,
  setItemName,
  itemCategoryId,
  setItemCategoryId,
  categories,
  itemPrice,
  setItemPrice,
  itemDesc,
  setItemDesc,
  itemImageUrl,
  setItemImageUrl,
  itemIsDeal,
  setItemIsDeal,
  itemOriginalPrice,
  setItemOriginalPrice,
  itemStockQuantity = '',
  setItemStockQuantity,
  savingItem,
  onSaveItemSubmit,
  storeDisplayMode,
  showAddCategoryModal,
  setShowAddCategoryModal,
  editingCategory,
  newCategoryName,
  setNewCategoryName,
  newCategoryParentId,
  setNewCategoryParentId,
  newCategoryImageUrl,
  setNewCategoryImageUrl,
  uploadingCategoryImage,
  onUploadCategoryImage,
  newCategoryIsDeals,
  setNewCategoryIsDeals,
  savingCategory,
  onSaveCategorySubmit,
  selectedOrderDetails,
  setSelectedOrderDetails,
  showDealModal,
  setShowDealModal,
  editingDeal,
  dealTitle,
  setDealTitle,
  dealSubtitle,
  setDealSubtitle,
  dealOriginalPrice,
  setDealOriginalPrice,
  dealDiscountPrice,
  setDealDiscountPrice,
  dealBadgeText,
  setDealBadgeText,
  dealExpiresAt,
  setDealExpiresAt,
  dealIsUnlimited,
  setDealIsUnlimited,
  dealMaxQuantity,
  setDealMaxQuantity,
  dealImageUrl,
  setDealImageUrl,
  savingDeal,
  onSaveDeal,
  selectedCustomerForCrm,
  setSelectedCustomerForCrm,
  crmIsBlocked,
  setCrmIsBlocked,
  crmNotes,
  setCrmNotes,
  savingCrm,
  onSaveCustomerCrm,
  showChangePasswordModal,
  setShowChangePasswordModal,
  currentPass,
  setCurrentPass,
  newPass,
  setNewPass,
  confirmPass,
  setConfirmPass,
  changingPass,
  onChangePassword,
  deliveryZones = [],
  editingZoneOrder,
  setEditingZoneOrder,
  zoneAssignMode = 'EXISTING',
  setZoneAssignMode,
  selectedExistingZoneId = '',
  setSelectedExistingZoneId,
  manualZoneName = '',
  setManualZoneName,
  manualDeliveryFee = '0',
  setManualDeliveryFee,
  saveManualZoneToBranch = false,
  setSaveManualZoneToBranch,
  savingOrderZone = false,
  onSaveOrderDeliveryZone,
}) => {
  return (
    <>
      {/* 0. Custom Add-on Proposal Modal */}
      {proposingAddonOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          dir="rtl"
        >
          <div className="bg-white w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    اقتراح إضافة خاصة للطلب #{proposingAddonOrder.orderNumber}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    إرسال عرض إضافة صنف أو تعديل الحساب للعميل
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProposingAddonOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {proposingAddonOrder.notes && (
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1">
                <span className="font-black text-[11px] text-amber-800">
                  ملاحظة العميل على الطلب:
                </span>
                <p className="text-[11px] font-bold">&quot;{proposingAddonOrder.notes}&quot;</p>
              </div>
            )}

            <form onSubmit={onSendAddonProposal} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  اسم الإضافة / الصنف المطلوب *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثلاً: صوص شيدر إضافي أو كانز بيبسي مثلج"
                  value={addonName}
                  onChange={(e) => setAddonName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  السعر الإضافي بالجنيه (ج.م) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    placeholder="مثلاً: 20"
                    value={addonPrice}
                    onChange={(e) => setAddonPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 pl-12 text-slate-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                  />
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">
                    ج.م
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  ملاحظة توضيحية للعميل (اختياري)
                </label>
                <input
                  type="text"
                  placeholder="مثلاً: بناءً على طلبكم في الملاحظات، وفرنا الإضافة المطلوبة"
                  value={addonNote}
                  onChange={(e) => setAddonNote(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
                />
              </div>

              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200/80 text-[11px] text-purple-900 space-y-1">
                <div className="flex items-center justify-between">
                  <span>إجمالي الطلب الحالي:</span>
                  <span className="font-mono font-bold">{proposingAddonOrder.total} ج.م</span>
                </div>
                <div className="flex items-center justify-between font-black text-purple-700">
                  <span>الإجمالي الجديد في حال موافقة العميل:</span>
                  <span className="font-mono">
                    {((proposingAddonOrder.total || 0) + (Number(addonPrice) || 0)).toFixed(0)}{' '}
                    ج.م
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setProposingAddonOrder(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submittingAddon || !addonName.trim() || !addonPrice}
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl font-black transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/20 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{submittingAddon ? 'جاري الإرسال...' : 'إرسال الاقتراح للعميل'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. Cancellation with Compensation Modal */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                إلغاء الطلب #{cancellingOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  سبب الإلغاء (يصل للعميل في الإشعار) *
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                >
                  <option value="المطعم مغلق حالياً">المطعم مغلق حالياً</option>
                  <option value="نفاد الكمية المطلوبة">نفاد الكمية المطلوبة</option>
                  <option value="العميل طلب إلغاء الطلب">العميل طلب إلغاء الطلب</option>
                  <option value="عدم توفر كابتن توصيل">عدم توفر كابتن توصيل</option>
                  <option value="العنوان خارج نطاق التوصيل">العنوان خارج نطاق التوصيل</option>
                </select>
              </div>

              {/* Compensation Promo Option */}
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-purple-900">
                  <input
                    type="checkbox"
                    checked={sendCompensation}
                    onChange={(e) => setSendCompensation(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded"
                  />
                  <span>إرسال كود خصم تعويضي للعميل لإرضائه 🎁</span>
                </label>
                {sendCompensation && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-purple-700">نسبة الخصم:</span>
                    <select
                      value={compensationPercent}
                      onChange={(e) => setCompensationPercent(e.target.value)}
                      className="bg-white border border-purple-300 rounded-xl px-2.5 py-1 text-purple-900 font-bold"
                    >
                      <option value="10">خصم 10%</option>
                      <option value="15">خصم 15%</option>
                      <option value="20">خصم 20%</option>
                      <option value="25">خصم 25%</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={orderActionLoading}
                onClick={onConfirmCancelOrder}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
              >
                {orderActionLoading ? 'جاري الإلغاء...' : 'تأكيد إلغاء الطلب'}
              </button>
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition-colors cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Assign Driver Modal */}
      {assigningOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                تعيين كابتن للطلب #{assigningOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setAssigningOrder(null)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {drivers.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-4">
                  لا يوجد طيارين مضافين لهذا الفرع. يمكنك إضافة كباتن من تبويب «التوصيل والكباتن».
                </div>
              ) : (
                drivers.map((d) => (
                  <label
                    key={d.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                      selectedDriverId === d.id
                        ? 'bg-purple-50 border-purple-500'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="driver"
                        checked={selectedDriverId === d.id}
                        onChange={() => setSelectedDriverId(d.id)}
                        className="w-4 h-4 text-purple-600"
                      />
                      <div>
                        <div className="text-xs font-black text-slate-900">{d.name}</div>
                        <div className="text-[11px] font-mono text-slate-500">{d.phone}</div>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={orderActionLoading || !selectedDriverId}
                onClick={onConfirmAssignDriver}
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
              >
                تأكيد تعيين الكابتن
              </button>
              <button
                type="button"
                onClick={() => setAssigningOrder(null)}
                className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Add / Edit Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={onSaveItemSubmit}
            className="bg-white w-full max-w-lg rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                {editingItem ? `تعديل وجبة "${editingItem.name}"` : 'إضافة صنف / وجبة جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  اسم الوجبة / الصنف *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثلاً: كريب شاورما دجاج سوبر"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    القسم التابع له *
                  </label>
                  <select
                    required
                    value={itemCategoryId}
                    onChange={(e) => setItemCategoryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  >
                    <option value="">اختر القسم...</option>
                    {categories.map((cat) => {
                      const parentCat = cat.parentId
                        ? categories.find((c) => c.id === cat.parentId)
                        : null;
                      return (
                        <option key={cat.id} value={cat.id}>
                          {parentCat ? `${parentCat.name} ← ${cat.name}` : cat.name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    السعر الأساسي (ج.م) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  وصف الوجبة والمكونات
                </label>
                <textarea
                  rows={2}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="قطع الدجاج المتبلة مع الجبن والموتزاريلا والصوص الخاص..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  رابط صورة الوجبة (Image URL)
                </label>
                <input
                  type="text"
                  placeholder="https://... أو /uploads/..."
                  value={itemImageUrl}
                  onChange={(e) => setItemImageUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono"
                />
              </div>

              {storeDisplayMode === 'MARKET' && setItemStockQuantity && (
                <div className="p-3 bg-cyan-50/70 border border-cyan-200 rounded-2xl space-y-1.5">
                  <label className="block text-cyan-900 font-black text-xs">
                    الكمية المتاحة في المخزون (وضع السوبر ماركت)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="اتركه فارغاً لمخزون غير محدود"
                    value={itemStockQuantity}
                    onChange={(e) => setItemStockQuantity(e.target.value)}
                    className="w-full bg-white border border-cyan-300 rounded-xl px-3 py-2 text-slate-900 font-mono font-bold"
                  />
                  <p className="text-[10px] text-cyan-700 font-bold">
                    يتم الخصم تلقائياً مع كل طلب، وعند الوصول إلى 0 يُغلق الصنف تلقائياً ويُستعاد عند الإلغاء.
                  </p>
                </div>
              )}

              {/* Deal Tag */}
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-purple-900">
                  <input
                    type="checkbox"
                    checked={itemIsDeal}
                    onChange={(e) => setItemIsDeal(e.target.checked)}
                    className="w-4 h-4 text-purple-600 rounded"
                  />
                  <span>تمييز كعرض ترويجي / تخفيض (Deal)</span>
                </label>
                {itemIsDeal && (
                  <div>
                    <label className="block text-[11px] text-purple-700 font-bold mb-1">
                      السعر قبل الخصم (لإظهاره مشطوباً)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={itemOriginalPrice}
                      onChange={(e) => setItemOriginalPrice(e.target.value)}
                      placeholder="مثلاً: 120"
                      className="w-full bg-white border border-purple-300 rounded-xl px-3 py-1.5 font-mono"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={savingItem}
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingItem ? 'جاري الحفظ...' : 'حفظ الوجبة'}
              </button>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3.5 Add / Edit Category Modal (Main & Subcategories) */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={onSaveCategorySubmit}
            className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            dir="rtl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-indigo-600" />
                <span>{editingCategory ? `تعديل قسم "${editingCategory.name}"` : 'إضافة قسم جديد'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCategoryModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">اسم القسم *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: ألبان وأجبان، مشروبات باردة، مجمدات..."
                  value={newCategoryName}
                  onChange={(e: any) => setNewCategoryName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 font-bold"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  تصنيف القسم (رئيسي أم فرعي)
                </label>
                {(() => {
                  const hasChildren = Boolean(
                    editingCategory && categories.some((c) => c.parentId === editingCategory.id)
                  );
                  const eligibleParents = categories.filter(
                    (c) => !c.parentId && c.id !== editingCategory?.id
                  );
                  return (
                    <>
                      <select
                        value={newCategoryParentId}
                        disabled={hasChildren}
                        onChange={(e: any) => setNewCategoryParentId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 font-bold disabled:opacity-60"
                      >
                        <option value="">قسم رئيسي (يظهر ككارت في الصفحة الرئيسية للمتجر)</option>
                        {eligibleParents.map((pCat) => (
                          <option key={pCat.id} value={pCat.id}>
                            قسم فرعي داخل: {pCat.name}
                          </option>
                        ))}
                      </select>
                      {hasChildren && (
                        <p className="text-[10px] text-amber-700 font-bold mt-1">
                          هذا القسم يحتوي بالفعل على أقسام فرعية، لذلك لا يمكن تحويله لقسم فرعي.
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Category Card Image - shown when SuperMarket display mode is selected */}
              {storeDisplayMode === 'MARKET' && (
                <div className="p-3 bg-cyan-50/60 rounded-2xl border border-cyan-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {newCategoryImageUrl ? (
                        <img
                          src={getFullImageUrl(newCategoryImageUrl)}
                          alt="صورة القسم"
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="font-black text-slate-800 block">صورة كارت القسم (سوبر ماركت)</span>
                        <span className="text-[10px] text-slate-500 block">
                          تظهر على الكارت في واجهة السوبر ماركت (اختياري)
                        </span>
                      </div>
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-black shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingCategoryImage ? 'جاري الرفع...' : 'رفع صورة'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingCategoryImage}
                        onChange={onUploadCategoryImage}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="أو ضع رابط الصورة مباشرة https://..."
                      value={newCategoryImageUrl}
                      onChange={(e: any) => setNewCategoryImageUrl(e.target.value)}
                      className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-[11px] font-mono text-slate-800"
                      dir="ltr"
                    />
                    {newCategoryImageUrl && (
                      <button
                        type="button"
                        onClick={() => setNewCategoryImageUrl('')}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold cursor-pointer"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between p-3 bg-amber-50/70 rounded-2xl border border-amber-200 cursor-pointer">
                <div>
                  <span className="font-black text-slate-900 block">🏷️ تصنيف كقسم عروض وتخفيضات</span>
                  <span className="text-[10px] text-slate-500 block">
                    تمييز أصناف هذا القسم ضمن العروض والتخفيضات
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={newCategoryIsDeals}
                  onChange={(e: any) => setNewCategoryIsDeals(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded"
                />
              </label>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={savingCategory || uploadingCategoryImage}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingCategory ? 'جاري الحفظ...' : editingCategory ? 'حفظ تعديلات القسم' : 'إضافة القسم'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddCategoryModal(false)}
                className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Order Details Modal */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  تفاصيل الطلب #{selectedOrderDetails.orderNumber}
                </h3>
                <span className="text-[11px] text-slate-500">
                  {new Date(selectedOrderDetails.createdAt).toLocaleString('ar-EG')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Details */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <span>اسم العميل: {selectedOrderDetails.customerName}</span>
                <a
                  href={`tel:${selectedOrderDetails.customerPhone}`}
                  className="text-purple-700 font-mono flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" />
                  <span>{selectedOrderDetails.customerPhone}</span>
                </a>
              </div>
              <div className="text-slate-600 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>العنوان: {selectedOrderDetails.deliveryAddress}</span>
              </div>
              {selectedOrderDetails.notes && (
                <div className="p-2 bg-amber-50 text-amber-900 rounded-xl text-[11px] border border-amber-200">
                  ملاحظات العميل: {selectedOrderDetails.notes}
                </div>
              )}
            </div>

            {/* Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-slate-800">الوجبات المطلوبة:</h4>
              <div className="space-y-1.5">
                {selectedOrderDetails.items?.map((it: any, i: number) => (
                  <div
                    key={i}
                    className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-black text-slate-900">
                        {it.quantity}× {it.menuItem?.name || it.name}
                        {it.sizeName && (
                          <span className="text-slate-500 font-normal"> ({it.sizeName})</span>
                        )}
                      </div>
                      {it.selectedModifiers && it.selectedModifiers.length > 0 && (
                        <div className="text-[11px] text-purple-700 mt-0.5">
                          إضافات:{' '}
                          {it.selectedModifiers
                            .map((m: any) => `${m.optionName || m.name} (+${m.price} ج.م)`)
                            .join('، ')}
                        </div>
                      )}
                    </div>
                    <div className="font-mono font-black text-slate-900">
                      {(it.unitPrice * it.quantity).toFixed(0)} ج.م
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bill Summary */}
            <div className="p-3 bg-slate-100 rounded-2xl space-y-1 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>سعر الوجبات:</span>
                <span className="font-mono">{selectedOrderDetails.subtotal} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>رسوم التوصيل:</span>
                <span className="font-mono">{selectedOrderDetails.deliveryFee} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-slate-900 font-black text-sm pt-1 border-t border-slate-200">
                <span>الإجمالي:</span>
                <span className="font-mono text-purple-700">
                  {selectedOrderDetails.total} ج.م
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة البون والفاتورة</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Flash Deal Modal (Add / Edit Deal) */}
      {showDealModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-purple-600" />
                <span>
                  {editingDeal ? 'تعديل عرض ترويجي' : 'إضافة عرض فلاش ترويجي جديد'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDealModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveDeal();
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-bold mb-1">عنوان العرض *</label>
                <input
                  type="text"
                  required
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                  placeholder="مثال: كومبو وجبة البريك السوبر 🔥"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  وصف العرض / تفاصيل الوجبة
                </label>
                <input
                  type="text"
                  value={dealSubtitle}
                  onChange={(e) => setDealSubtitle(e.target.value)}
                  placeholder="ساندوتش + بطاطس + كانز بيبسي هدية"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              {setDealImageUrl && (
                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-bold">
                    صورة العرض (اختياري)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={dealImageUrl || ''}
                      onChange={(e) => setDealImageUrl(e.target.value)}
                      placeholder="https://... أو ارفع صورة من جهازك"
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                      dir="ltr"
                    />
                    <label className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-black cursor-pointer shrink-0 transition-colors">
                      <span>رفع صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const uploaded = await api.uploadImage(file);
                            if (uploaded?.url) {
                              setDealImageUrl(uploaded.url);
                            } else if (typeof uploaded === 'string') {
                              setDealImageUrl(uploaded);
                            }
                          } catch (err: any) {
                            alert(err?.message || 'فشل رفع صورة العرض');
                          } finally {
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  </div>
                  {dealImageUrl && (
                    <div className="relative inline-block mt-1">
                      <img
                        src={getFullImageUrl(dealImageUrl)}
                        alt="معاينة صورة العرض"
                        className="w-24 h-16 object-cover rounded-xl border border-slate-200 shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => setDealImageUrl('')}
                        className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px] font-black cursor-pointer shadow"
                        title="إزالة الصورة"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    السعر الأصلي (قبل الخصم)
                  </label>
                  <input
                    type="number"
                    value={dealOriginalPrice}
                    onChange={(e) => setDealOriginalPrice(e.target.value)}
                    placeholder="120"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    السعر المخفض (بعد الخصم) *
                  </label>
                  <input
                    type="number"
                    required
                    value={dealDiscountPrice}
                    onChange={(e) => setDealDiscountPrice(e.target.value)}
                    placeholder="85"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-purple-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    شارة العرض (Badge Text)
                  </label>
                  <input
                    type="text"
                    value={dealBadgeText}
                    onChange={(e) => setDealBadgeText(e.target.value)}
                    placeholder="عرض خاص 🔥"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    تاريخ انتهاء العرض
                  </label>
                  <input
                    type="date"
                    value={dealExpiresAt}
                    onChange={(e) => setDealExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    كمية غير محدودة
                  </span>
                  <span className="text-[10px] text-slate-400">
                    العرض متاح طوال فترة الصلاحية بدون حد أقصى للكميات
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={dealIsUnlimited}
                  onChange={(e) => setDealIsUnlimited(e.target.checked)}
                  className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                />
              </div>

              {!dealIsUnlimited && (
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    الكمية المتاحة للعرض
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={dealMaxQuantity}
                    onChange={(e) => setDealMaxQuantity(e.target.value)}
                    placeholder="50"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={savingDeal}
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {savingDeal
                      ? 'جاري الحفظ...'
                      : editingDeal
                        ? 'تحديث العرض'
                        : 'نشر العرض الآن 🔥'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDealModal(false)}
                  className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Customer CRM & Block Modal */}
      {selectedCustomerForCrm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-rose-600" />
                <span>
                  إدارة وملاحظات العميل:{' '}
                  {selectedCustomerForCrm.name || selectedCustomerForCrm.phone}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedCustomerForCrm(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>الاسم: {selectedCustomerForCrm.name || 'عميل بدون اسم'}</span>
                  <span className="font-mono text-purple-700">
                    {selectedCustomerForCrm.phone}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  إجمالي الطلبات: {selectedCustomerForCrm.totalOrders} • إجمالي الإنفاق:{' '}
                  {selectedCustomerForCrm.totalSpent} ج.م
                </div>
              </div>

              {/* Block Toggle */}
              <div
                className={`p-3 rounded-2xl border transition-colors flex items-center justify-between ${
                  crmIsBlocked
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-slate-50 border-slate-100 text-slate-800'
                }`}
              >
                <div>
                  <span className="font-black block text-xs">
                    حظر هذا العميل من الطلب من مطعمك
                  </span>
                  <span className="text-[10px] text-slate-500">
                    لن يتمكن من تقديم طلبات جديدة لدى هذا الفرع تحديداً
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={crmIsBlocked}
                  onChange={(e) => setCrmIsBlocked(e.target.checked)}
                  className="w-5 h-5 accent-rose-600 rounded cursor-pointer"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  ملاحظات المطعم حول هذا العميل (CRM Notes)
                </label>
                <textarea
                  rows={3}
                  value={crmNotes}
                  onChange={(e) => setCrmNotes(e.target.value)}
                  placeholder="مثال: العميل يرفض الاستلام بشكل متكرر، أو عميل مميز يفضل البطاطس مقرمشة..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">
                  هذه الملاحظات خاصة بإدارة مطعمك ولا يراها العميل
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onSaveCustomerCrm}
                  disabled={savingCrm}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer text-white ${
                    crmIsBlocked
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-purple-600 hover:bg-purple-700'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {savingCrm
                      ? 'جاري الحفظ...'
                      : crmIsBlocked
                        ? 'حفظ وحظر العميل 🚫'
                        : 'حفظ التعديلات'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForCrm(null)}
                  className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Manager Password Change Modal */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>تغيير كلمة مرور مدير المطعم</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowChangePasswordModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={onChangePassword} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  كلمة المرور الحالية *
                </label>
                <input
                  type="password"
                  required
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="أدخل كلمة المرور الحالية"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  كلمة المرور الجديدة *
                </label>
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="كلمة مرور جديدة (4 خانات فأكثر)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  تأكيد كلمة المرور الجديدة *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="أعد إدخال كلمة المرور الجديدة"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono"
                />
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={changingPass}
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-xl text-xs font-black shadow-md shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{changingPass ? 'جاري الحفظ...' : 'تأكيد تغيير كلمة المرور'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowChangePasswordModal(false)}
                  className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* 8. Delivery Zone & Fee Assignment Modal */}
      {editingZoneOrder && setEditingZoneOrder && onSaveOrderDeliveryZone && (() => {
        const cleanZoneLabel = (raw?: string | null) =>
          String(raw || '').replace(/^\s*\[منطقة مخصصة\]\s*/g, '').replace(/\s*\[GEO:[^\]]*\]/gi, '').trim();
        const selectedZoneObj = (deliveryZones || []).find((z: any) => z.id === selectedExistingZoneId);
        const previewFee =
          zoneAssignMode === 'EXISTING'
            ? Number(selectedZoneObj?.fee) || 0
            : Math.max(0, Number(manualDeliveryFee) || 0);
        const previewTotal = Math.max(
          0,
          (Number(editingZoneOrder.subtotal) || 0) +
            previewFee -
            (Number(editingZoneOrder.discount) || 0) -
            (Number(editingZoneOrder.walletDiscount) || 0)
        );

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn" dir="rtl">
            <div className="bg-white w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  <span>تحديد منطقة ورسوم التوصيل (#{editingZoneOrder.orderNumber})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingZoneOrder(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={onSaveOrderDeliveryZone} className="space-y-3 text-xs">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="text-[11px] font-bold text-amber-800">المنطقة والعنوان من العميل:</div>
                  <div className="font-black text-slate-900 text-sm">
                    {cleanZoneLabel(editingZoneOrder.deliveryZoneName) || 'غير محددة'}
                  </div>
                  {(editingZoneOrder.addressText || editingZoneOrder.deliveryAddress) && (
                    <div className="text-[11px] text-slate-600 font-bold">
                      {editingZoneOrder.addressText || editingZoneOrder.deliveryAddress}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!deliveryZones || deliveryZones.length === 0}
                    onClick={() => setZoneAssignMode?.('EXISTING')}
                    className={`py-2 px-3 rounded-xl font-black border transition-all cursor-pointer disabled:opacity-40 ${
                      zoneAssignMode === 'EXISTING'
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    اختيار من مناطق الفرع
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoneAssignMode?.('MANUAL')}
                    className={`py-2 px-3 rounded-xl font-black border transition-all cursor-pointer ${
                      zoneAssignMode === 'MANUAL'
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    كتابة منطقة ورسوم يدوياً
                  </button>
                </div>

                {zoneAssignMode === 'EXISTING' ? (
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {(deliveryZones || []).map((z: any) => {
                      const active = selectedExistingZoneId === z.id;
                      return (
                        <label
                          key={z.id}
                          onClick={() => setSelectedExistingZoneId?.(z.id)}
                          className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                            active
                              ? 'border-purple-600 bg-purple-50 font-black text-purple-950'
                              : 'border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              checked={active}
                              onChange={() => setSelectedExistingZoneId?.(z.id)}
                              className="text-purple-600"
                            />
                            <span>{cleanZoneLabel(z.name)}</span>
                          </div>
                          <span className="font-mono font-black text-purple-700">
                            {Number(z.fee) || 0} ج.م
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-black text-slate-800 mb-1">اسم المنطقة *</label>
                      <input
                        type="text"
                        required
                        value={manualZoneName}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setManualZoneName?.(e.target.value)}
                        placeholder="اكتب اسم المنطقة المعتمدة"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-black text-slate-800 mb-1">رسوم خدمة التوصيل (ج.م) *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        required
                        value={manualDeliveryFee}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setManualDeliveryFee?.(e.target.value)}
                        placeholder="مثال: 20"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                      />
                    </div>
                    <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(saveManualZoneToBranch)}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSaveManualZoneToBranch?.(e.target.checked)}
                        className="rounded text-purple-600 w-4 h-4"
                      />
                      <span>حفظ هذه المنطقة ضمن مناطق الفرع للمستقبل</span>
                    </label>
                  </div>
                )}

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-600">الإجمالي الجديد بعد التحديث:</span>
                  <span className="font-mono font-black text-base text-purple-700">{previewTotal} ج.م</span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={savingOrderZone}
                    className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black transition-all cursor-pointer disabled:opacity-50"
                  >
                    {savingOrderZone ? 'جاري الحفظ...' : 'حفظ وتحديث الفاتورة ✅'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingZoneOrder(null)}
                    className="py-2.5 px-4 bg-slate-100 text-slate-700 rounded-xl font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </>
  );
};
