import React from 'react';
import {
  MapPin,
  Plus,
  Trash2,
  Truck,
  Flame,
  RotateCw,
  Edit2,
  Award,
  Check,
  Users,
  Search,
  Star,
  LifeBuoy,
  CheckCircle2,
} from 'lucide-react';

interface BranchMarketingAndCrmTabsProps {
  activeTab: string;
  // Delivery & Drivers
  deliveryZones: any[];
  drivers: any[];
  onOpenAddZone: () => void;
  onDeleteZone: (id: string) => void;
  onOpenAddDriver: () => void;
  // Flash Deals
  flashDeals: any[];
  loadingDeals: boolean;
  onRefreshDeals: () => void;
  onOpenAddDeal: () => void;
  onToggleDeal: (id: string) => void;
  onOpenEditDeal: (deal: any) => void;
  onDeleteDeal: (id: string) => void;
  // Spin Wheel
  spinWheelEnabled: boolean;
  setSpinWheelEnabled: (val: boolean) => void;
  spinWheelCouponDays: number;
  setSpinWheelCouponDays: (val: number) => void;
  spinWheelPrizes: any[];
  setSpinWheelPrizes: React.Dispatch<React.SetStateAction<any[]>>;
  savingWheel: boolean;
  onSaveSpinWheel: () => void;
  // Customers & Blacklist
  customers: any[];
  loadingCustomers: boolean;
  customerSearch: string;
  setCustomerSearch: (val: string) => void;
  customerFilter: 'ALL' | 'BLOCKED' | 'VIP';
  setCustomerFilter: (val: 'ALL' | 'BLOCKED' | 'VIP') => void;
  onRefreshCustomers: () => void;
  onOpenCustomerCrm: (customer: any) => void;
  onUnblockCustomer: (userId: string) => void;
  // Reviews & Support
  reviews: any[];
  loadingReviews: boolean;
  reviewsSummary: any;
  supportTickets: any[];
  onRefreshReviewsAndTickets: () => void;
  onSelectSupportTicket: (ticket: any) => void;
}

export const BranchMarketingAndCrmTabs: React.FC<BranchMarketingAndCrmTabsProps> = ({
  activeTab,
  deliveryZones,
  drivers,
  onOpenAddZone,
  onDeleteZone,
  onOpenAddDriver,
  flashDeals,
  loadingDeals,
  onRefreshDeals,
  onOpenAddDeal,
  onToggleDeal,
  onOpenEditDeal,
  onDeleteDeal,
  spinWheelEnabled,
  setSpinWheelEnabled,
  spinWheelCouponDays,
  setSpinWheelCouponDays,
  spinWheelPrizes,
  setSpinWheelPrizes,
  savingWheel,
  onSaveSpinWheel,
  customers,
  loadingCustomers,
  customerSearch,
  setCustomerSearch,
  customerFilter,
  setCustomerFilter,
  onRefreshCustomers,
  onOpenCustomerCrm,
  onUnblockCustomer,
  reviews,
  loadingReviews,
  reviewsSummary,
  supportTickets,
  onRefreshReviewsAndTickets,
  onSelectSupportTicket,
}) => {
  if (activeTab === 'DELIVERY') {
    return (
      <div className="space-y-6">
        {/* Delivery Zones */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-purple-100 text-purple-700 rounded-2xl">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">مناطق ورسوم التوصيل للفرع</h3>
                <p className="text-[11px] text-slate-500">
                  حدد أسعار ورسوم التوصيل لمختلف المناطق والأحياء
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAddZone}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة منطقة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {deliveryZones.map((zone) => (
              <div
                key={zone.id}
                className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-black text-slate-900">{zone.name}</div>
                  <div className="text-xs font-mono text-purple-700 font-bold">
                    {zone.fee} ج.م رسوم
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteZone(zone.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Captains / Drivers */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-100 text-indigo-700 rounded-2xl">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  كباتن التوصيل (الطيارين) التابعين للمطعم
                </h3>
                <p className="text-[11px] text-slate-500">حسابات الطيارين لتسليم وتتبع الطلبات</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAddDriver}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة كابتن توصيل</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {drivers.map((driver) => (
              <div
                key={driver.id}
                className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                      {driver.name?.charAt(0) || 'ط'}
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">{driver.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">{driver.phone}</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      driver.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {driver.isActive ? 'نشط' : 'معطل'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'DEALS') {
    return (
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-2xl">
              <Flame className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                إدارة العروض والتخفيضات (Flash Deals)
              </h3>
              <p className="text-[11px] text-slate-500">
                العروض الترويجية والخصومات المخصصة لمطعمك فقط
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshDeals}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
              title="تحديث"
            >
              <RotateCw className={`w-4 h-4 ${loadingDeals ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onOpenAddDeal}
              className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة عرض جديد</span>
            </button>
          </div>
        </div>

        {flashDeals.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
            <Flame className="w-10 h-10 text-purple-300 mx-auto" />
            <h4 className="text-sm font-black text-slate-800">لا توجد عروض حالياً</h4>
            <p className="text-xs text-slate-500">
              قم بإنشاء أول عرض ترويجي لجذب مزيد من الطلبات لمطعمك!
            </p>
            <button
              type="button"
              onClick={onOpenAddDeal}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إنشاء عرض الآن</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {flashDeals.map((deal) => (
              <div
                key={deal.id}
                className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 shadow-2xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800">
                      {deal.badgeText || 'عرض خاص 🔥'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleDeal(deal.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        deal.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {deal.isActive ? '● نشط' : '○ متوقف'}
                    </button>
                  </div>
                  <h4 className="text-sm font-black text-slate-900">{deal.title}</h4>
                  {deal.subtitle && <p className="text-xs text-slate-500">{deal.subtitle}</p>}
                  <div className="flex items-baseline gap-2">
                    {deal.discountPrice !== null && deal.discountPrice !== undefined ? (
                      <>
                        <span className="text-base font-black font-mono text-purple-700">
                          {deal.discountPrice} ج.م
                        </span>
                        {deal.originalPrice && (
                          <span className="text-xs font-mono text-slate-400 line-through">
                            {deal.originalPrice} ج.م
                          </span>
                        )}
                        {deal.discountPercent && (
                          <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            وفر {deal.discountPercent}%
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-sm font-black font-mono text-slate-700">
                        {deal.originalPrice} ج.م
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                    <span>
                      الكمية: {deal.isUnlimited ? 'غير محدودة' : `${deal.maxQuantity || 0} وجبة`}
                    </span>
                    <span>مباع: {deal.soldQuantity || 0}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onOpenEditDeal(deal)}
                    className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDeal(deal.id)}
                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'WHEEL') {
    return (
      <div className="space-y-5">
        <div className="bg-white p-4 rounded-3xl border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-700 rounded-2xl">
              <Award className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                عجلة الحظ ومكافآت المتجر (Gamification)
              </h3>
              <p className="text-[11px] text-slate-500">
                تحفيز عملاء مطعمك بالهدايا والخصومات بعد إتمام كل طلب
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSaveSpinWheel}
            disabled={savingWheel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{savingWheel ? 'جاري الحفظ...' : 'حفظ الإعدادات والجوائز'}</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <h4 className="text-xs font-black text-slate-900">تفعيل عجلة الحظ لهذا المطعم</h4>
              <p className="text-[11px] text-slate-500">
                تظهر للعميل فور اكتمال طلبه لربح جائزة تشجيعية
              </p>
            </div>
            <input
              type="checkbox"
              checked={spinWheelEnabled}
              onChange={(e) => setSpinWheelEnabled(e.target.checked)}
              className="w-5 h-5 accent-purple-600 rounded cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              مدة صلاحية كوبون الجائزة (بالأيام)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={spinWheelCouponDays}
              onChange={(e) => setSpinWheelCouponDays(parseInt(e.target.value) || 7)}
              className="w-full sm:w-60 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-slate-900"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              مثال: 7 أيام لاستخدام الكوبون قبل انتهاء صلاحيته
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-black text-slate-800">
                قائمة جوائز وقطاعات العجلة ({spinWheelPrizes.length} جوائز)
              </label>
              <button
                type="button"
                onClick={() => {
                  const newId = String(Date.now());
                  setSpinWheelPrizes((prev) => [
                    ...prev,
                    {
                      id: newId,
                      label: 'خصم جديد',
                      type: 'COUPON',
                      value: 10,
                      discountType: 'PERCENT',
                      icon: '🎁',
                      color: '#6366f1',
                    },
                  ]);
                }}
                className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة جائزة</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {spinWheelPrizes.map((prize, idx) => (
                <div
                  key={prize.id || idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 relative"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <input
                      type="text"
                      value={prize.icon || '🎁'}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpinWheelPrizes((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, icon: val } : p))
                        );
                      }}
                      className="w-9 h-8 text-center text-lg bg-white border border-slate-200 rounded-lg shrink-0"
                      title="رمز الجائزة (إيموجي)"
                    />
                    <input
                      type="text"
                      value={prize.label || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpinWheelPrizes((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, label: val } : p))
                        );
                      }}
                      placeholder="اسم الجائزة"
                      className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSpinWheelPrizes((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      title="حذف الجائزة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">النوع</label>
                      <select
                        value={prize.type || 'COUPON'}
                        onChange={(e) => {
                          const val = e.target.value;
                          const defaultIcons: Record<string, string> = {
                            COUPON: '🏷️',
                            POINTS: '🌟',
                            FREE_DELIVERY: '🚚',
                            FREE_ITEM: '🍔',
                            BETTER_LUCK: '🍀',
                          };
                          const defaultLabels: Record<string, string> = {
                            COUPON: 'خصم 10%',
                            POINTS: '10 نقاط',
                            FREE_DELIVERY: 'توصيل مجاني',
                            FREE_ITEM: 'وجبة هدية',
                            BETTER_LUCK: 'حظ أوفر',
                          };
                          setSpinWheelPrizes((prev) =>
                            prev.map((p, i) =>
                              i === idx
                                ? {
                                    ...p,
                                    type: val,
                                    icon: defaultIcons[val] || p.icon || '🎁',
                                    label:
                                      !p.label || Object.values(defaultLabels).includes(p.label)
                                        ? defaultLabels[val]
                                        : p.label,
                                  }
                                : p
                            )
                          );
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-bold"
                      >
                        <option value="COUPON">كوبون خصم</option>
                        <option value="POINTS">نقاط محفظة</option>
                        <option value="FREE_DELIVERY">توصيل مجاني</option>
                        <option value="FREE_ITEM">وجبة هدية</option>
                        <option value="BETTER_LUCK">حظ أوفر</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">
                        القيمة / النسبة
                      </label>
                      <input
                        type="number"
                        value={prize.value ?? 10}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setSpinWheelPrizes((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, value: val } : p))
                          );
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold font-mono"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'CUSTOMERS') {
    return (
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-100 text-rose-700 rounded-2xl">
              <Users className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                عملاء المطعم والعملاء المحظورون
              </h3>
              <p className="text-[11px] text-slate-500">
                متابعة سجل مشتريات كل عميل، حظر المسيئين، وتدوين ملاحظات CRM
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="بحث باسم أو هاتف العميل..."
                className="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={onRefreshCustomers}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer shrink-0"
              title="تحديث"
            >
              <RotateCw className={`w-4 h-4 ${loadingCustomers ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomerFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              customerFilter === 'ALL'
                ? 'bg-purple-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            جميع العملاء ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setCustomerFilter('BLOCKED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              customerFilter === 'BLOCKED'
                ? 'bg-rose-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            المحظورون فقط ({customers.filter((c) => c.isBlocked).length})
          </button>
        </div>

        {/* Customers List */}
        {customers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="text-sm font-black text-slate-800">لا يوجد عملاء مسجلون حالياً</h4>
            <p className="text-xs text-slate-500">
              سيظهر هنا جميع العملاء الذين يطلبون من مطعمك مع سجل طلباتهم.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {customers
              .filter((c) => {
                if (customerFilter === 'BLOCKED') return c.isBlocked;
                if (!customerSearch.trim()) return true;
                const q = customerSearch.toLowerCase();
                return (
                  (c.name && c.name.toLowerCase().includes(q)) ||
                  (c.phone && c.phone.includes(q))
                );
              })
              .map((c) => (
                <div
                  key={c.userId || c.phone}
                  className={`bg-white rounded-3xl border p-4 space-y-3 shadow-2xs flex flex-col justify-between ${
                    c.isBlocked ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
                          {c.name ? c.name[0] : 'ع'}
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900">
                            {c.name || 'عميل'}
                          </h4>
                          <a
                            href={`tel:${c.phone}`}
                            className="text-[11px] font-mono text-purple-700 hover:underline"
                          >
                            {c.phone}
                          </a>
                        </div>
                      </div>
                      {c.isBlocked ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                          🚫 محظور
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          نشط
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 p-2 bg-slate-50 rounded-2xl text-center text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block">الطلبات</span>
                        <span className="font-bold text-slate-800 font-mono">{c.totalOrders}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-emerald-600 block">ناجحة</span>
                        <span className="font-bold text-emerald-700 font-mono">
                          {c.completedOrders}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-rose-500 block">ملغاة</span>
                        <span className="font-bold text-rose-600 font-mono">
                          {c.cancelledOrders}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                      <span className="text-slate-500">إجمالي الإنفاق:</span>
                      <span className="font-bold font-mono text-emerald-700">
                        {c.totalSpent} ج.م
                      </span>
                    </div>

                    {c.notes && (
                      <div className="p-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-[11px] leading-relaxed">
                        <span className="font-bold block text-[10px] text-amber-700">
                          ملاحظات الفرع:
                        </span>
                        {c.notes}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenCustomerCrm(c)}
                      className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      {c.isBlocked ? 'تعديل الحظر والملاحظات' : 'حظر / كتابة ملاحظة'}
                    </button>
                    {c.isBlocked && c.userId && (
                      <button
                        type="button"
                        onClick={() => onUnblockCustomer(c.userId)}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        title="فك الحظر"
                      >
                        فك الحظر
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'REVIEWS' || activeTab === 'SUPPORT') {
    return (
      <div className="space-y-6">
        {/* Reviews Summary Card */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-amber-100 text-amber-700 rounded-2xl">
                <Star className="w-5 h-5 text-amber-600 fill-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">تقييمات وآراء العملاء بالمتجر</h3>
                <p className="text-[11px] text-slate-500">
                  رأي وتقييم العملاء في الوجبات والتوصيل وجودة الخدمة
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefreshReviewsAndTickets}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
              title="تحديث"
            >
              <RotateCw className={`w-4 h-4 ${loadingReviews ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="flex flex-col items-center justify-center p-3 bg-amber-50/50 rounded-2xl border border-amber-100">
              <div className="text-3xl font-black font-mono text-amber-600">
                {reviewsSummary.averageRating}
              </div>
              <div className="flex items-center gap-1 my-1 text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(reviewsSummary.averageRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-slate-500">
                من إجمالي {reviewsSummary.totalReviews} تقييم
              </span>
            </div>

            <div className="sm:col-span-2 space-y-1.5 justify-center flex flex-col">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = reviewsSummary.ratingDistribution?.[stars] || 0;
                const pct =
                  reviewsSummary.totalReviews > 0
                    ? (count / reviewsSummary.totalReviews) * 100
                    : 0;
                return (
                  <div key={stars} className="flex items-center gap-2 text-xs">
                    <span className="w-12 font-bold text-slate-600 font-mono flex items-center gap-1">
                      <span>{stars}</span>
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    </span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 font-mono text-[11px] text-slate-400 text-left">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-3">
          <h4 className="text-xs font-black text-slate-900">أحدث تقييمات العملاء</h4>
          {reviews.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
              <Star className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="text-sm font-black text-slate-800">لا توجد تقييمات بعد</h4>
              <p className="text-xs text-slate-500">
                ستظهر هنا التقييمات فور قيام العملاء بتقييم طلباتهم بعد الاستلام.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-3xl border border-slate-200 p-4 space-y-2 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">
                      {rev.customerName || 'عميل'}
                    </span>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= (rev.rating || 0)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.review ? (
                    <p className="p-2.5 bg-slate-50 rounded-xl text-slate-700 text-xs leading-relaxed">
                      &quot;{rev.review}&quot;
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">
                      تقييم بالنجوم فقط بدون تعليق
                    </p>
                  )}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                    <span>{new Date(rev.createdAt).toLocaleDateString('ar-EG')}</span>
                    <span className="font-mono">فاتورة: {rev.total} ج.م</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Support Tickets Section */}
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <LifeBuoy className="w-4 h-4 text-rose-600" />
              <span>شكاوى واستفسارات العملاء المفتوحة</span>
            </h4>
            <span className="text-[11px] text-slate-500">{supportTickets.length} بلاغ</span>
          </div>

          {supportTickets.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                لا توجد أي شكاوى مفتوحة حالياً ✅
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {supportTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-purple-700 font-mono">
                      طلب #{ticket.orderNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        ticket.status === 'RESOLVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {ticket.status === 'RESOLVED' ? 'تم الحل' : 'قيد المراجعة'}
                    </span>
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-slate-900">
                      {ticket.customerName || 'عميل'} ({ticket.customerPhone})
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl text-slate-700 leading-relaxed text-[11px]">
                      {ticket.description || ticket.message}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSupportTicket(ticket)}
                    className="w-full py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-black transition-colors cursor-pointer"
                  >
                    الرد وحل الشكوى
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
};
