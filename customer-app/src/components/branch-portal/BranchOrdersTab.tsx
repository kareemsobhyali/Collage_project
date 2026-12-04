import React from 'react';
import {
  RotateCw,
  ShoppingBag,
  Phone,
  MapPin,
  MessageSquare,
  Sparkles,
  AlertCircle,
  Check,
  Truck,
  CheckCircle2,
  Share2,
} from 'lucide-react';

interface BranchOrdersTabProps {
  orders: any[];
  filteredOrders: any[];
  ordersFilter: 'ALL' | 'PENDING' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'COMPLETED' | 'CANCELLED';
  setOrdersFilter: (filter: any) => void;
  pendingOrdersCount: number;
  loading: boolean;
  onRefresh: () => void;
  onOpenProposeAddon: (order: any) => void;
  onUpdateOrderStatus: (orderId: string, newStatus: string, extraData?: any) => void;
  onOpenCancelOrder: (order: any) => void;
  onOpenAssignDriver: (order: any) => void;
  onSelectOrderDetails: (order: any) => void;
  onOpenEditDeliveryZone: (order: any) => void;
  onOpenModifyItems?: (order: any) => void;
}

export const BranchOrdersTab: React.FC<BranchOrdersTabProps> = ({
  orders,
  filteredOrders,
  ordersFilter,
  setOrdersFilter,
  pendingOrdersCount,
  loading,
  onRefresh,
  onOpenProposeAddon,
  onUpdateOrderStatus,
  onOpenCancelOrder,
  onOpenAssignDriver,
  onSelectOrderDetails,
  onOpenEditDeliveryZone,
  onOpenModifyItems,
}) => {
  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
        <div className="flex items-center gap-1.5">
          {[
            {
              id: 'PENDING',
              label: 'طلبات جديدة',
              count: pendingOrdersCount,
              alert: pendingOrdersCount > 0,
            },
            {
              id: 'PREPARING',
              label: 'قيد التجهيز والتسليم',
              count: orders.filter((o) =>
                ['ACCEPTED', 'PREPARING', 'READY'].includes(o.status)
              ).length,
            },
            {
              id: 'OUT_FOR_DELIVERY',
              label: 'مع الطيار',
              count: orders.filter((o) => o.status === 'OUT_FOR_DELIVERY').length,
            },
            {
              id: 'COMPLETED',
              label: 'مكتملة',
              count: orders.filter((o) => o.status === 'COMPLETED').length,
            },
            {
              id: 'CANCELLED',
              label: 'ملغاة',
              count: orders.filter((o) =>
                ['CANCELLED', 'REJECTED'].includes(o.status)
              ).length,
            },
            { id: 'ALL', label: 'الكل', count: orders.length },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setOrdersFilter(f.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                ordersFilter === f.id
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                  ordersFilter === f.id
                    ? 'bg-purple-700 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {f.count}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="p-1.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-slate-900 transition-colors shrink-0"
          title="تحديث الطلبات"
        >
          <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h3 className="text-sm sm:text-base font-black text-slate-800">
            لا توجد طلبات في هذا القسم حالياً
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            عند قيام أي عميل بطلب وجبات من مطعمك، ستظهر هنا فوراً مع تنبيه صوتي مباشر.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredOrders.map((order) => {
            const isPending = order.status === 'PENDING';
            const isAccepted = order.status === 'ACCEPTED' || order.status === 'PREPARING';
            const isReady = order.status === 'READY';
            const isOut = order.status === 'OUT_FOR_DELIVERY';
            const isCompleted = order.status === 'COMPLETED';

            return (
              <div
                key={order.id}
                className={`bg-white rounded-3xl border transition-all p-4 space-y-3 shadow-2xs relative overflow-hidden ${
                  isPending
                    ? 'border-amber-300 ring-2 ring-amber-400/30 bg-amber-50/20'
                    : 'border-slate-200'
                }`}
              >
                {/* Order Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-200">
                      #{order.orderNumber}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {new Date(order.createdAt).toLocaleTimeString('ar-EG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                      isPending
                        ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                        : isAccepted
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : isReady
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : isOut
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : isCompleted
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {isPending
                      ? '⏳ طلب جديد'
                      : isAccepted
                        ? '🍳 قيد التجهيز'
                        : isReady
                          ? '📦 جاهز للتسليم'
                          : isOut
                            ? '🛵 مع الطيار'
                            : isCompleted
                              ? '✅ مكتمل ومسلّم'
                              : '❌ ملغي'}
                  </span>
                </div>

                {/* Customer & Address Details */}
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-900 font-black">
                    <span>{order.customerName || 'عميل'}</span>
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded-md font-mono flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3" />
                      <span>{order.customerPhone}</span>
                    </a>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>
                      {order.orderType === 'PICKUP'
                        ? 'استلام من المطعم'
                        : `${order.deliveryZoneName ? `${String(order.deliveryZoneName).replace(/^\s*\[منطقة مخصصة\]\s*/, '')} • ` : ''}${order.addressText || order.deliveryAddress || 'عنوان التوصيل'}`}
                    </span>
                  </div>
                </div>

                {order.orderType === 'DELIVERY' &&
                  String(order.deliveryZoneName || '').startsWith('[منطقة مخصصة]') &&
                  !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(order.status) && (
                    <div className="p-2.5 bg-amber-50 border-2 border-amber-300 rounded-2xl text-xs space-y-2">
                      <div className="text-[11px] font-black text-amber-900">
                        ⚠️ منطقة مخصصة من العميل: {String(order.deliveryZoneName).replace(/^\s*\[منطقة مخصصة\]\s*/, '')}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenEditDeliveryZone(order)}
                        className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-[11px] font-black transition-colors cursor-pointer"
                      >
                        تحديد المنطقة / رسوم التوصيل 📍
                      </button>
                    </div>
                  )}

                {/* Items Summary */}
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1 text-xs">
                  {order.items?.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-slate-800">
                      <span className="font-bold">
                        {item.quantity}× {item.menuItem?.name || item.name}
                        {item.sizeName && (
                          <span className="text-[10px] text-slate-500 font-normal">
                            {' '}
                            ({item.sizeName})
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-slate-600">
                        {(item.unitPrice * item.quantity).toFixed(0)} ج.م
                      </span>
                    </div>
                  ))}
                </div>

                {/* Customer Notes */}
                {order.notes && (
                  <div className="p-2.5 bg-amber-50/90 text-amber-900 rounded-2xl text-xs border border-amber-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 font-black text-amber-800 text-[11px]">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>ملاحظات العميل على الطلب:</span>
                    </div>
                    <p className="text-[11px] leading-relaxed font-bold pr-4 bg-white/70 p-1.5 rounded-xl border border-amber-200/50">
                      &quot;{order.notes}&quot;
                    </p>
                  </div>
                )}

                {/* Custom Add-on Proposal Status */}
                {(() => {
                  let proposal: any = null;
                  if (order.customAddonProposal) {
                    try {
                      proposal = JSON.parse(order.customAddonProposal);
                    } catch {}
                  }
                  if (!proposal) return null;
                  const isPropPending = proposal.status === 'PENDING';
                  const isPropAccepted = proposal.status === 'ACCEPTED';
                  const isPropRejected = proposal.status === 'REJECTED';

                  return (
                    <div
                      className={`p-2.5 rounded-2xl text-xs border space-y-1.5 ${
                        isPropPending
                          ? 'bg-indigo-50/90 border-indigo-200 text-indigo-950 animate-pulse'
                          : isPropAccepted
                            ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between font-black text-[11px]">
                        <span className="flex items-center gap-1">
                          {isPropPending && '⏳ اقتراح إضافة معلق:'}
                          {isPropAccepted && '✅ وافق العميل وتمت الإضافة للفاتورة:'}
                          {isPropRejected && '❌ رفض العميل اقتراح الإضافة:'}
                        </span>
                        <span className="font-mono font-black text-purple-700 bg-white px-2 py-0.5 rounded-lg border border-purple-200">
                          +{proposal.price} ج.م
                        </span>
                      </div>
                      <div className="font-black text-xs text-slate-900 pr-1">{proposal.name}</div>
                      {proposal.note && (
                        <div className="text-[10px] text-slate-600 pr-1">
                          ملاحظة للعميل: &quot;{proposal.note}&quot;
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500 font-medium">
                        {isPropPending && 'في انتظار رد العميل (قبول / رفض) من شاشة التتبع...'}
                        {isPropAccepted && 'تم تحديث الإجمالي وإدراج الصنف في الفاتورة بنجاح'}
                        {isPropRejected &&
                          'تم الرفض، ويتم تحضير الطلب الأصلي كما هو دون زيادة'}
                      </div>
                    </div>
                  );
                })()}

                {/* Button to propose custom add-on / adjust bill & adjust delivery zone */}
                {(isPending || isAccepted || isReady) && (
                  <div className="space-y-1.5">
                    {onOpenModifyItems && ['PENDING', 'ACCEPTED', 'PREPARING'].includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => onOpenModifyItems(order)}
                        className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                        title="حذف صنف نفد أو استبداله بصنف آخر أو تعديل الكميات"
                      >
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        <span>تعديل الأصناف / صنف نفد ✏️</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenProposeAddon(order)}
                      className="w-full py-2 px-3 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs active:scale-98"
                      title="اقتراح إضافة صنف خاص أو تعديل الحساب بناءً على طلب العميل"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      <span>اقتراح إضافة خاصة / تعديل الفاتورة ➕</span>
                    </button>

                    {order.orderType === 'DELIVERY' && !String(order.deliveryZoneName || '').startsWith('[منطقة مخصصة]') && (
                      <button
                        type="button"
                        onClick={() => onOpenEditDeliveryZone(order)}
                        className="w-full py-1.5 px-3 bg-slate-50 hover:bg-indigo-50 text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                        <span>تعديل المنطقة / رسوم التوصيل ({Number(order.deliveryFee) || 0} ج.م)</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Total & Payment Method */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">
                    {order.paymentMethod === 'VODAFONE_CASH'
                      ? 'فودافون كاش 📱'
                      : order.paymentMethod === 'INSTAPAY'
                        ? 'انستاباي 💳'
                        : 'كاش عند الاستلام 💵'}
                  </span>
                  <div className="text-sm font-black font-mono text-slate-900">
                    {order.total} <span className="text-xs font-normal">ج.م</span>
                  </div>
                </div>

                {/* Cancellation Reason if Cancelled */}
                {(order.status === 'CANCELLED' || order.status === 'REJECTED') &&
                  order.cancelReason && (
                    <div className="p-2 bg-rose-50 text-rose-800 rounded-xl text-[11px] font-bold border border-rose-200 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      <span>سبب الإلغاء: {order.cancelReason}</span>
                    </div>
                  )}

                {/* Action Buttons */}
                <div className="flex items-center gap-1.5 pt-1">
                  {isPending && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'ACCEPTED')}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>قبول وتجهيز</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCancelOrder(order)}
                        className="py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-black transition-colors cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </>
                  )}

                  {isAccepted && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'READY')}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <span>تم التجهيز (جاهز للتسليم) 🍳</span>
                    </button>
                  )}

                  {isReady && (
                    <button
                      type="button"
                      onClick={() => onOpenAssignDriver(order)}
                      className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>
                        {order.driver
                          ? `تغيير الطيار (${order.driver.name})`
                          : 'تعيين طيار 🛵'}
                      </span>
                    </button>
                  )}

                  {isOut && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'COMPLETED')}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تأكيد التسليم بنجاح</span>
                    </button>
                  )}

                  {/* View Details Modal Button */}
                  <button
                    type="button"
                    onClick={() => onSelectOrderDetails(order)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                    title="تفاصيل الطلب الكاملة"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
