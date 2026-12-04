import React from 'react';
import {
  Store,
  ChevronDown,
  ShoppingBag,
  Timer,
  Eye,
  Coins,
  RefreshCw,
  FileSpreadsheet,
  Truck,
  Download,
  Calendar,
  Filter,
  AlertCircle,
  TrendingUp,
  Clock,
  Wallet,
  CreditCard,
  ChefHat,
  Phone,
} from 'lucide-react';
import { cleanAddressText, extractCoordinatesFromAddress } from '../../services/campusLocations';
import { openExternalLink } from '../../services/notifications';

export const AdminOrdersAndFinanceTabs: React.FC<any> = ({
  activeTab,
  orderStatusFilter,
  setOrderStatusFilter,
  setShowOrderBranchSelectModal,
  orderBranchFilter,
  branches,
  filteredOrders,
  setAdminCancellingOrder,
  setAdminCancelReason,
  handleAdminUpdateOrderStatus,
  setSelectedOrderDetails,
  fetchFinanceReport,
  financeLoading,
  exportShiftsToExcel,
  financeReportData,
  exportDriversToExcel,
  exportAllOrdersToExcel,
  setShowFinanceBranchSelectModal,
  financeBranchFilter,
  setFinanceStartDate,
  setFinanceEndDate,
  financeShowExactHours,
  setFinanceShowExactHours,
  financeStartDate,
  financeEndDate,
  financeError,
  financeSubTab,
  setFinanceSubTab,
  setFinanceBranchFilter,
  setFinanceShiftMode,
  setSelectedDriverOrdersModal,
}) => {
  return (
    <>
      {activeTab === 'ORDERS' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-1 w-full sm:w-auto">
              <span className="text-xs text-slate-500 font-bold ml-1 shrink-0">الحالة:</span>
              {['ALL', 'PENDING', 'PREPARING', 'READY', 'COMPLETED', 'REJECTED'].map(st => (
                <button
                  key={st}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-2.5 sm:px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    orderStatusFilter === st
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {st === 'ALL' && 'الكل'}
                  {st === 'PENDING' && 'جديدة'}
                  {st === 'PREPARING' && 'قيد التحضير'}
                  {st === 'READY' && 'جاهزة'}
                  {st === 'COMPLETED' && 'مكتملة'}
                  {st === 'REJECTED' && 'ملغية/مرفوضة'}
                </button>
              ))}
            </div>

            {/* Branch Filter Button */}
            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <span className="text-xs text-slate-500 font-bold shrink-0">الفرع:</span>
              <button
                type="button"
                onClick={() => setShowOrderBranchSelectModal(true)}
                className="flex items-center justify-between gap-2 bg-slate-100 hover:bg-slate-100 border border-slate-200 hover:border-purple-500 text-slate-900 text-xs font-bold rounded-xl px-3 py-2 transition-all shadow-sm max-w-[210px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Store className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">
                    {orderBranchFilter === 'ALL'
                      ? 'كافة فروع المنصة'
                      : branches.find((b: any) => b.id === orderBranchFilter)?.name || 'الفرع المحدد'}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </button>
            </div>
          </div>

          {/* Orders Feed */}
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
              <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <h4 className="text-sm font-bold text-slate-500">لا توجد طلبات تطابق الفلترة المحددة</h4>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order: any) => {
                const statusColors: any = {
                  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
                  ACCEPTED: 'bg-blue-50 text-blue-700 border-blue-200',
                  PREPARING: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  READY: 'bg-purple-50 text-purple-700 border-purple-200',
                  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
                };

                const statusLabels: any = {
                  PENDING: 'طلب جديد',
                  ACCEPTED: 'مقبول',
                  PREPARING: 'جاري التحضير',
                  READY: 'جاهز للتسليم',
                  COMPLETED: 'تم التسليم',
                  REJECTED: 'مرفوض/ملغي',
                };

                return (
                  <div
                    key={order.id}
                    className="p-3.5 sm:p-4 bg-white border border-slate-200 rounded-2xl hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-slate-900 text-base">#{order.orderNumber}</span>
                        <span className="text-xs font-bold text-purple-400 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-200">
                          {order.branch?.name}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusColors[order.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                          {statusLabels[order.status] || order.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-500">
                        <span className="font-bold text-slate-800">{order.customerName}</span>
                        <a
                          href={`tel:${order.customerPhone}`}
                          className="font-mono text-purple-400 hover:text-purple-700 hover:underline flex items-center gap-1"
                        >
                          📞 {order.customerPhone}
                        </a>
                        {order.addressText && (
                          <span className="text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md inline-flex items-center gap-1.5">
                            <span>📍 {cleanAddressText(order.addressText)}</span>
                            {(() => {
                              const coords = extractCoordinatesFromAddress(order.addressText);
                              if (coords) {
                                return (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      openExternalLink(`https://www.google.com/maps?q=${coords.lat},${coords.lng}`);
                                    }}
                                    title="فتح الإحداثيات على الخريطة"
                                    className="text-[10px] text-cyan-400 hover:text-cyan-300 underline font-bold cursor-pointer"
                                  >
                                    خريطة
                                  </button>
                                );
                              }
                              return null;
                            })()}
                          </span>
                        )}
                        <span className="text-slate-500 font-mono">
                          {new Date(order.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-mono flex items-center gap-1">
                          <Timer className="w-3 h-3 text-amber-400" />
                          <span>
                            {order.completedAt
                              ? `استغرق ${Math.max(0, Math.round((new Date(order.completedAt).getTime() - new Date(order.createdAt).getTime()) / 60000))} د`
                              : `منذ ${Math.max(0, Math.round((Date.now() - new Date(order.createdAt).getTime()) / 60000))} د`}
                          </span>
                        </span>
                      </div>

                      {/* Items preview */}
                      <div className="text-xs text-slate-500 font-mono">
                        {order.items?.map((it: any) => `${it.quantity}x ${it.itemName}${it.sizeName ? ` (${it.sizeName})` : ''}`).join(' • ')}
                      </div>
                    </div>

                    {/* Right actions */}
                    <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-2 shrink-0">
                      <div className="text-left">
                        <span className="text-base font-black text-slate-900 font-mono">{order.total} ج.م</span>
                        <span className="block text-[10px] text-slate-500">
                          {order.paymentMethod === 'CASH' && '💵 كاش'}
                          {order.paymentMethod === 'VODAFONE_CASH' && '📱 فودافون كاش'}
                          {order.paymentMethod === 'INSTAPAY' && '⚡ إنستاباي'}
                          {order.paymentMethod === 'CARD' && '💳 فيزا'}
                          {order.paymentSenderPhone && ` (${order.paymentSenderPhone})`}
                          {order.paymentProofUrl && ' 📎'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {order.status === 'PENDING' && (
                          <button
                            onClick={() => {
                              setAdminCancellingOrder(order);
                              setAdminCancelReason('المطعم مغلق حالياً');
                            }}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg border border-rose-200 transition-colors"
                          >
                            إلغاء الطلب
                          </button>
                        )}
                        {order.status === 'READY' && (
                          <button
                            onClick={() => handleAdminUpdateOrderStatus(order.id, 'COMPLETED')}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200"
                          >
                            تسليم الطلب
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedOrderDetails(order)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg"
                          title="تفاصيل الطلب الكاملة"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Finance & Shifts Accounting */}
      {activeTab === 'FINANCE' && (
        <div className="space-y-6">
          {/* 1. Header Bar with Title and Quick Excel Exports */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 shadow-inner">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    قسم الإدارة المالية وحسابات الشيفتات
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-400 border border-emerald-200">
                    محاسبة وإكسل
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  حساب مبيعات الفروع من موعد الفتح للإغلاق، ومتابعة عهدة كباتن التوصيل وأجرة التوصيل وصافي التوريد للإدارة
                </p>
              </div>
            </div>

            {/* Action Buttons: Refresh & Excel Exports */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={fetchFinanceReport}
                disabled={financeLoading}
                className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition-all active:scale-95 disabled:opacity-50"
                title="تحديث البيانات المحاسبية"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${financeLoading ? 'animate-spin text-emerald-400' : ''}`} />
                <span>تحديث</span>
              </button>

              {/* Export Dropdown / Buttons */}
              <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={exportShiftsToExcel}
                  disabled={financeLoading || !financeReportData?.branchBreakdown?.length}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-black transition-all active:scale-95 disabled:opacity-40"
                  title="تصدير مبيعات وشيفتات الفروع لملف إكسل"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>شيفتات الفروع (Excel)</span>
                </button>

                <button
                  type="button"
                  onClick={exportDriversToExcel}
                  disabled={financeLoading || !financeReportData?.driversBreakdown?.length}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-black transition-all active:scale-95 disabled:opacity-40"
                  title="تصدير كشف حساب وتصفية كباتن التوصيل لملف إكسل"
                >
                  <Truck className="w-3.5 h-3.5 text-indigo-600" />
                  <span>حساب الطيارين (Excel)</span>
                </button>

                <button
                  type="button"
                  onClick={exportAllOrdersToExcel}
                  disabled={financeLoading || !financeReportData?.orders?.length}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-lg text-xs font-black transition-all active:scale-95 disabled:opacity-40"
                  title="تصدير كافة طلبات الفترة لملف إكسل"
                >
                  <Download className="w-3.5 h-3.5 text-purple-600" />
                  <span>سجل الطلبات (Excel)</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Filter & Shift Control Box */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            {/* Row 1: Branch Selection & Quick Presets */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              {/* Branch Selection Custom Button */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 whitespace-nowrap">المطعم / الفرع:</span>
                <button
                  type="button"
                  onClick={() => setShowFinanceBranchSelectModal(true)}
                  className="flex items-center justify-between gap-2 bg-slate-50 hover:bg-white border border-slate-200 hover:border-emerald-500 text-slate-900 text-xs font-bold rounded-xl px-3 py-2 transition-all shadow-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate max-w-[200px]">
                      {financeBranchFilter === 'ALL'
                        ? `جميع الفروع والمطاعم (${branches.length})`
                        : branches.find((b: any) => b.id === financeBranchFilter)?.name || 'الفرع المحدد'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                </button>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 self-start md:self-auto overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date().toISOString().split('T')[0];
                    setFinanceStartDate(`${today}T00:00`);
                    setFinanceEndDate(`${today}T23:59`);
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  اليوم
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() - 1);
                    const yest = d.toISOString().split('T')[0];
                    setFinanceStartDate(`${yest}T00:00`);
                    setFinanceEndDate(`${yest}T23:59`);
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  أمس
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() - 7);
                    const past7 = d.toISOString().split('T')[0];
                    const today = new Date().toISOString().split('T')[0];
                    setFinanceStartDate(`${past7}T00:00`);
                    setFinanceEndDate(`${today}T23:59`);
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  آخر 7 أيام
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                    const today = now.toISOString().split('T')[0];
                    setFinanceStartDate(`${firstDay}T00:00`);
                    setFinanceEndDate(`${today}T23:59`);
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  هذا الشهر
                </button>
              </div>
            </div>

            {/* Row 2: Date Range Inputs ("من ... إلى ...") */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* From Date */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">من تاريخ:</span>
                  <div
                    onClick={(e) => {
                      const inp = e.currentTarget.querySelector('input');
                      try { (inp as any)?.showPicker?.(); } catch (_) { inp?.focus(); }
                    }}
                    className="relative flex items-center bg-slate-50 border border-slate-200 hover:border-slate-200 rounded-xl px-2.5 py-1.5 focus-within:border-emerald-500 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-emerald-400 shrink-0 ml-1.5" />
                    <input
                      type={financeShowExactHours ? 'datetime-local' : 'date'}
                      value={financeShowExactHours ? financeStartDate : financeStartDate.split('T')[0]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFinanceStartDate(financeShowExactHours ? val : `${val}T00:00`);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        try { (e.currentTarget as any).showPicker?.(); } catch (_) {}
                      }}
                      style={{ colorScheme: 'light' }}
                      className="bg-transparent text-slate-900 text-xs font-bold focus:outline-none font-mono cursor-pointer"
                    />
                  </div>
                </div>

                {/* To Date */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">إلى تاريخ:</span>
                  <div
                    onClick={(e) => {
                      const inp = e.currentTarget.querySelector('input');
                      try { (inp as any)?.showPicker?.(); } catch (_) { inp?.focus(); }
                    }}
                    className="relative flex items-center bg-slate-50 border border-slate-200 hover:border-slate-200 rounded-xl px-2.5 py-1.5 focus-within:border-emerald-500 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-emerald-400 shrink-0 ml-1.5" />
                    <input
                      type={financeShowExactHours ? 'datetime-local' : 'date'}
                      value={financeShowExactHours ? financeEndDate : financeEndDate.split('T')[0]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFinanceEndDate(financeShowExactHours ? val : `${val}T23:59`);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        try { (e.currentTarget as any).showPicker?.(); } catch (_) {}
                      }}
                      style={{ colorScheme: 'light' }}
                      className="bg-transparent text-slate-900 text-xs font-bold focus:outline-none font-mono cursor-pointer"
                    />
                  </div>
                </div>

                {/* Exact Hours Toggle */}
                <label className="flex items-center gap-2 cursor-pointer select-none bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 font-bold hover:border-slate-200">
                  <input
                    type="checkbox"
                    checked={financeShowExactHours}
                    onChange={(e) => setFinanceShowExactHours(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 bg-white border-slate-200 cursor-pointer"
                  />
                  <span>تحديد الساعات بدقة (بالوقت والدقائق) ⏱️</span>
                </label>
              </div>

              {/* Apply Button */}
              <button
                type="button"
                onClick={fetchFinanceReport}
                disabled={financeLoading}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-md shadow-emerald-600/30 transition-all active:scale-95 flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
              >
                <Filter className="w-4 h-4" />
                <span>تطبيق الفلتر وعرض الحسابات</span>
              </button>
            </div>

            {/* Timeframe Confirmation Notice */}
            {financeReportData?.timeframe && (
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200 gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">● الفترة النشطة المعتمدة:</span>
                  <span>
                    من{' '}
                    <strong className="text-slate-900">
                      {new Date(financeReportData.timeframe.start).toLocaleString('ar-EG')}
                    </strong>{' '}
                    إلى{' '}
                    <strong className="text-slate-900">
                      {new Date(financeReportData.timeframe.end).toLocaleString('ar-EG')}
                    </strong>
                  </span>
                </div>
                <span className="text-slate-500 font-mono">
                  {financeReportData.timeframe.shiftMode === 'SHIFT' ? 'نظام الشيفت اليومي' : 'فترة مخصصة بالوقت'}
                </span>
              </div>
            )}
          </div>

          {/* Error Message if any */}
          {financeError && (
            <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{financeError}</span>
            </div>
          )}

          {/* 3. Subtabs Bar */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto custom-scrollbar">
            <button
              type="button"
              onClick={() => setFinanceSubTab('OVERVIEW')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                financeSubTab === 'OVERVIEW'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>نظرة عامة وطرق الدفع</span>
            </button>

            <button
              type="button"
              onClick={() => setFinanceSubTab('SHIFTS')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                financeSubTab === 'SHIFTS'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>مبيعات وشيفتات الفروع</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600 font-mono">
                {financeReportData?.branchBreakdown?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFinanceSubTab('DRIVERS')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                financeSubTab === 'DRIVERS'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>حساب وتصفية الطيارين (الكباتن)</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-50 text-indigo-700 font-mono">
                {financeReportData?.driversBreakdown?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFinanceSubTab('ORDERS')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                financeSubTab === 'ORDERS'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>سجل الطلبات المفصل</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-purple-50 text-purple-700 font-mono">
                {financeReportData?.orders?.length || 0}
              </span>
            </button>
          </div>

          {/* 4. Subtab Content */}
          {financeLoading ? (
            <div className="py-20 text-center">
              <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500 font-bold">جاري تحميل وتجميع الحسابات المالية والشيفتات...</p>
            </div>
          ) : !financeReportData ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
              <Coins className="w-12 h-12 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-600">لم يتم جلب أي بيانات حتى الآن</p>
              <p className="text-xs text-slate-500 mt-1">اضغط على زر "تطبيق الفلتر وعرض الحسابات" بالأعلى</p>
            </div>
          ) : (
            <>
              {/* SUBTAB 1: OVERVIEW */}
              {financeSubTab === 'OVERVIEW' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Hero KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 1. Total Gross Sales */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-white border border-emerald-200 shadow-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-emerald-400">إجمالي المبيعات الكلية</span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                          <Coins className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="text-2xl font-black text-slate-900 font-mono">
                        {Number(financeReportData.summary?.totalGrossSales || 0).toFixed(2)}
                        <span className="text-xs font-bold text-emerald-400 mr-1.5">ج.م</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
                        <span>الطلبات المكتملة:</span>
                        <strong className="text-emerald-700 font-mono font-bold">
                          {financeReportData.summary?.completedOrdersCount || 0} طلب
                        </strong>
                      </div>
                    </div>

                    {/* 2. Total Food Net */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-purple-50 via-white to-white border border-purple-200 shadow-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-purple-400">صافي مبيعات الوجبات (للمطاعم)</span>
                        <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                          <Store className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="text-2xl font-black text-slate-900 font-mono">
                        {Number(financeReportData.summary?.totalFoodNet || 0).toFixed(2)}
                        <span className="text-xs font-bold text-purple-400 mr-1.5">ج.م</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
                        <span>إيراد المطاعم باستثناء التوصيل</span>
                      </div>
                    </div>

                    {/* 3. Total Delivery Fees */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-white border border-indigo-200/60 shadow-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-indigo-400">إجمالي رسوم التوصيل</span>
                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                          <Truck className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="text-2xl font-black text-slate-900 font-mono">
                        {Number(financeReportData.summary?.totalDeliveryFees || 0).toFixed(2)}
                        <span className="text-xs font-bold text-indigo-400 mr-1.5">ج.م</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
                        <span>مستحقات خدمة التوصيل</span>
                      </div>
                    </div>

                    {/* 4. Cash Collected in Hand */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-white border border-amber-200/60 shadow-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-amber-400">الكاش المحصل يدوياً</span>
                        <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                          <Wallet className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="text-2xl font-black text-slate-900 font-mono">
                        {Number(financeReportData.paymentBreakdown?.CASH?.total || 0).toFixed(2)}
                        <span className="text-xs font-bold text-amber-400 mr-1.5">ج.م</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
                        <span>مقابل إلكتروني:</span>
                        <strong className="text-sky-700 font-mono font-bold">
                          {(
                            Number(financeReportData.summary?.totalGrossSales || 0) -
                            Number(financeReportData.paymentBreakdown?.CASH?.total || 0)
                          ).toFixed(2)}{' '}
                          ج.م
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Metrics Bar */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                    <div>
                      <span className="text-[11px] text-slate-500 block">إجمالي الخصومات والكوبونات:</span>
                      <span className="text-sm font-bold text-rose-400 font-mono">
                        {Number(financeReportData.summary?.totalDiscounts || 0).toFixed(2)} ج.م
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">إجمالي عمولات المنصة:</span>
                      <span className="text-sm font-black text-indigo-600 font-mono">
                        {Number(financeReportData.summary?.totalPlatformCommission || 0).toFixed(2)} ج.م
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">الطلبات الملغاة / المرفوضة:</span>
                      <span className="text-sm font-bold text-rose-400 font-mono">
                        {financeReportData.summary?.rejectedOrdersCount || 0} طلب (خسارة{' '}
                        {Number(financeReportData.summary?.rejectedLostSales || 0).toFixed(0)} ج.م)
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">إجمالي طلبات الفترة:</span>
                      <span className="text-sm font-bold text-slate-900 font-mono">
                        {financeReportData.summary?.totalOrdersCount || 0} طلب
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">نسبة إنجاز الطلبات بنجاح:</span>
                      <span className="text-sm font-bold text-emerald-400 font-mono">
                        {financeReportData.summary?.totalOrdersCount > 0
                          ? (
                              (Number(financeReportData.summary?.completedOrdersCount || 0) /
                                Number(financeReportData.summary?.totalOrdersCount)) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                  </div>

                  {/* Payment Methods Breakdown */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                      <span>تفصيل التحصيل حسب طريقة الدفع</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {/* Cash */}
                      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-400">نقداً (كاش مع الطيار)</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {financeReportData.paymentBreakdown?.CASH?.count || 0} طلب
                          </span>
                        </div>
                        <div className="text-xl font-black text-slate-900 font-mono">
                          {Number(financeReportData.paymentBreakdown?.CASH?.total || 0).toFixed(2)}{' '}
                          <span className="text-xs text-slate-500 font-sans">ج.م</span>
                        </div>
                        <div className="text-[10px] text-slate-500 flex justify-between">
                          <span>رسوم التوصيل المضمنة:</span>
                          <span className="font-mono text-slate-600">
                            {Number(financeReportData.paymentBreakdown?.CASH?.deliveryFees || 0).toFixed(2)} ج.م
                          </span>
                        </div>
                      </div>

                      {/* Vodafone Cash */}
                      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-rose-400">فودافون كاش</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {financeReportData.paymentBreakdown?.VODAFONE_CASH?.count || 0} طلب
                          </span>
                        </div>
                        <div className="text-xl font-black text-slate-900 font-mono">
                          {Number(financeReportData.paymentBreakdown?.VODAFONE_CASH?.total || 0).toFixed(2)}{' '}
                          <span className="text-xs text-slate-500 font-sans">ج.م</span>
                        </div>
                        <div className="text-[10px] text-slate-500 flex justify-between">
                          <span>رسوم التوصيل المضمنة:</span>
                          <span className="font-mono text-slate-600">
                            {Number(financeReportData.paymentBreakdown?.VODAFONE_CASH?.deliveryFees || 0).toFixed(2)} ج.م
                          </span>
                        </div>
                      </div>

                      {/* InstaPay */}
                      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-400">إنستاباي (InstaPay)</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {financeReportData.paymentBreakdown?.INSTAPAY?.count || 0} طلب
                          </span>
                        </div>
                        <div className="text-xl font-black text-slate-900 font-mono">
                          {Number(financeReportData.paymentBreakdown?.INSTAPAY?.total || 0).toFixed(2)}{' '}
                          <span className="text-xs text-slate-500 font-sans">ج.م</span>
                        </div>
                        <div className="text-[10px] text-slate-500 flex justify-between">
                          <span>رسوم التوصيل المضمنة:</span>
                          <span className="font-mono text-slate-600">
                            {Number(financeReportData.paymentBreakdown?.INSTAPAY?.deliveryFees || 0).toFixed(2)} ج.م
                          </span>
                        </div>
                      </div>

                      {/* Card */}
                      <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-sky-400">فيزا / بطاقة إلكترونية</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {financeReportData.paymentBreakdown?.CARD?.count || 0} طلب
                          </span>
                        </div>
                        <div className="text-xl font-black text-slate-900 font-mono">
                          {Number(financeReportData.paymentBreakdown?.CARD?.total || 0).toFixed(2)}{' '}
                          <span className="text-xs text-slate-500 font-sans">ج.م</span>
                        </div>
                        <div className="text-[10px] text-slate-500 flex justify-between">
                          <span>رسوم التوصيل المضمنة:</span>
                          <span className="font-mono text-slate-600">
                            {Number(financeReportData.paymentBreakdown?.CARD?.deliveryFees || 0).toFixed(2)} ج.م
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Top Selling Meals in this Period */}
                  {financeReportData.topItems && financeReportData.topItems.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                      <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <ChefHat className="w-4 h-4 text-purple-400" />
                        <span>أعلى الوجبات طلباً ومبيعاً خلال هذه الفترة</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {financeReportData.topItems.map((item: any, idx: number) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-700 flex items-center justify-center font-bold text-[11px] shrink-0 font-mono">
                                #{idx + 1}
                              </span>
                              <div>
                                <span className="font-black text-slate-900 block">{item.name}</span>
                                <span className="text-[10px] text-slate-500">
                                  تم بيع <strong className="text-emerald-400 font-mono">{item.qty}</strong> وجبة
                                </span>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-slate-900 text-xs">
                              {Number(item.revenue || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 2: SHIFTS */}
              {financeSubTab === 'SHIFTS' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">تقرير شيفتات ومبيعات الفروع</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        تجميع مبيعات كل فرع منفصلاً مع مواعيد الفتح والإغلاق، الكاش المحصل، والمبالغ الإلكترونية
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={exportShiftsToExcel}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-md transition-all active:scale-95 shrink-0"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>تصدير تقرير الشيفتات للإكسل</span>
                    </button>
                  </div>

                  {/* Branches Shifts Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {financeReportData.branchBreakdown?.map((b: any) => (
                      <div
                        key={b.branchId}
                        className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4 shadow-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center font-bold text-base shrink-0">
                              <Store className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-black text-base text-slate-900">{b.branchName}</h3>
                              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                <span>
                                  الشيفت الرسمي: {b.openingTime || '08:00'} ص إلى {b.closingTime || '22:00'} م
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setFinanceBranchFilter(b.branchId);
                              setFinanceShiftMode('SHIFT');
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg border border-slate-200 transition-colors"
                            title="تخصيص الفلتر لهذا الفرع فقط"
                          >
                            عزل الفرع
                          </button>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl text-xs font-mono border border-slate-200">
                          <div>
                            <span className="text-[10px] text-slate-500 font-sans block">إجمالي المبيعات:</span>
                            <span className="font-bold text-emerald-400 text-sm">
                              {Number(b.grossSales || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-sans block">صافي الوجبات:</span>
                            <span className="font-bold text-purple-400 text-sm">
                              {Number(b.foodNet || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-sans block">رسوم التوصيل:</span>
                            <span className="font-bold text-indigo-400">
                              {Number(b.deliveryFees || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-sans block">كاش / إلكتروني:</span>
                            <span className="text-slate-600 font-bold">
                              {Number(b.cashSales || 0).toFixed(0)} / {Number(b.electronicSales || 0).toFixed(0)} ج.م
                            </span>
                          </div>
                          {(Number(b.commissionRate || 0) > 0 || Number(b.platformCommission || 0) > 0) && (
                            <>
                              <div>
                                <span className="text-[10px] text-slate-500 font-sans block">عمولة المنصة ({b.commissionRate || 0}%):</span>
                                <span className="font-bold text-indigo-600">
                                  {Number(b.platformCommission || 0).toFixed(2)} ج.م
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-sans block">صافي مستحقات المتجر:</span>
                                <span className="font-bold text-emerald-700">
                                  {Number(b.netBranchRevenue || 0).toFixed(2)} ج.م
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Footer Order Counts */}
                        <div className="flex items-center justify-between text-[11px] pt-1 text-slate-500">
                          <span>
                            الطلبات المكتملة:{' '}
                            <strong className="text-emerald-400 font-mono">{b.completedCount || 0}</strong>
                          </span>
                          <span>
                            الطلبات الملغاة:{' '}
                            <strong className="text-rose-400 font-mono">{b.rejectedCount || 0}</strong>
                          </span>
                          <span>
                            الإجمالي: <strong className="text-slate-900 font-mono">{b.totalOrders || 0}</strong>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBTAB 3: DRIVERS */}
              {financeSubTab === 'DRIVERS' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Hero Settlement Ledger */}
                  <div className="bg-gradient-to-r from-indigo-50 via-white to-purple-50 border border-indigo-700/50 rounded-2xl p-5 shadow-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <Truck className="w-5 h-5 text-indigo-400" />
                          <h4 className="text-base font-black text-slate-900">
                            كشف حسابات وتصفية عهدة كباتن التوصيل (الطيارين)
                          </h4>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          حساب كل طيار: عدد الطلبات المسلمة، الكاش المحصل بيده من الزبائن، أجرة التوصيل المستحقة، وصافي النقد المطلوب توريده للإدارة
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={exportDriversToExcel}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-md transition-all active:scale-95 shrink-0"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>تصدير كشف حساب الطيارين للإكسل</span>
                      </button>
                    </div>

                    {/* Cumulative Driver Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
                      <div>
                        <span className="text-[11px] text-slate-500 block font-bold">إجمالي الكباتن النشطين:</span>
                        <span className="text-xl font-black text-slate-900 font-mono">
                          {financeReportData.driversBreakdown?.length || 0} طيار
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block font-bold">الكاش في يد الطيارين:</span>
                        <span className="text-xl font-black text-amber-400 font-mono">
                          {financeReportData.driversBreakdown
                            ?.reduce((sum: number, d: any) => sum + (d.cashCollectedInHand || 0), 0)
                            .toFixed(2)}{' '}
                          ج.م
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block font-bold">إجمالي أجرة التوصيل المستحقة:</span>
                        <span className="text-xl font-black text-indigo-400 font-mono">
                          {financeReportData.driversBreakdown
                            ?.reduce((sum: number, d: any) => sum + (d.totalDeliveryFeesEarned || 0), 0)
                            .toFixed(2)}{' '}
                          ج.م
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block font-bold">صافي التوريد المطلوب للخزينة:</span>
                        <span className="text-xl font-black text-emerald-400 font-mono">
                          {financeReportData.driversBreakdown
                            ?.reduce((sum: number, d: any) => sum + (d.netCashToDeliver || 0), 0)
                            .toFixed(2)}{' '}
                          ج.م
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Drivers Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                    {financeReportData.driversBreakdown?.map((d: any) => (
                      <div
                        key={d.driverId}
                        className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3.5 shadow-md hover:border-slate-200/80 transition-all"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold text-base shrink-0">
                              <Truck className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <h3 className="font-black text-sm sm:text-base text-slate-900 leading-tight truncate">
                                  {d.driverName}
                                </h3>
                                {d.isActive ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-400 border border-emerald-200 shrink-0">
                                    نشط
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
                                    معطل
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-mono">
                                {d.driverPhone && (
                                  <a
                                    href={`tel:${d.driverPhone}`}
                                    className="flex items-center gap-1 hover:text-indigo-700 transition-colors shrink-0"
                                  >
                                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                                    <span>{d.driverPhone}</span>
                                  </a>
                                )}
                                {d.driverUsername && (
                                  <span
                                    className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-600 text-[10px] border border-slate-200 shrink-0"
                                    dir="ltr"
                                  >
                                    @{d.driverUsername}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedDriverOrdersModal(d)}
                            className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-indigo-50 hover:bg-indigo-900 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 shrink-0 shadow-sm"
                            title="عرض تفاصيل طلبات هذا الكابتن"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>الطلبات ({d.deliveredOrdersCount || 0})</span>
                          </button>
                        </div>

                        {/* Driver Financial Breakdown */}
                        <div className="grid grid-cols-2 gap-2 p-2.5 sm:p-3 bg-slate-50 rounded-xl text-xs font-mono border border-slate-200">
                          <div className="bg-white p-2 rounded-lg border border-slate-200">
                            <span className="text-[10px] text-slate-500 font-sans block mb-0.5">الطلبات المسلمة:</span>
                            <span className="font-bold text-slate-900 text-sm">
                              {d.deliveredOrdersCount || 0} طلب
                            </span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-200">
                            <span className="text-[10px] text-slate-500 font-sans block mb-0.5">إجمالي قيمة الطلبات:</span>
                            <span className="font-bold text-slate-800 text-sm">
                              {Number(d.totalOrdersValue || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-200">
                            <span className="text-[10px] text-slate-500 font-sans block mb-0.5">الكاش في يد الكابتن:</span>
                            <span className="font-bold text-amber-400 text-sm">
                              {Number(d.cashCollectedInHand || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-200">
                            <span className="text-[10px] text-slate-500 font-sans block mb-0.5">أجرة التوصيل المستحقة:</span>
                            <span className="font-bold text-indigo-400 text-sm">
                              {Number(d.totalDeliveryFeesEarned || 0).toFixed(2)} ج.م
                            </span>
                          </div>
                        </div>

                        {/* Settlement Verdict Card */}
                        <div
                          className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold transition-all ${
                            d.netCashToDeliver > 0
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : d.netCashToDeliver < 0
                              ? 'bg-sky-50 border-sky-200 text-sky-700'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Wallet className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                              {d.netCashToDeliver > 0
                                ? 'المطلوب توريده للإدارة:'
                                : d.netCashToDeliver < 0
                                ? 'مستحق للكابتن طرف الإدارة:'
                                : 'الحساب مصفى تماماً:'}
                            </span>
                          </div>
                          <span className="text-sm sm:text-base font-black font-mono shrink-0">
                            {Math.abs(Number(d.netCashToDeliver || 0)).toFixed(2)} ج.م
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBTAB 4: ORDERS */}
              {financeSubTab === 'ORDERS' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">سجل كافة طلبات الفترة</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        عرض تفصيلي لـ {financeReportData.orders?.length || 0} طلب خلال الفترة المحددة مع إمكانية التصدير للإكسل
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={exportAllOrdersToExcel}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black shadow-md transition-all active:scale-95 shrink-0"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>تصدير السجل الكامل للإكسل</span>
                    </button>
                  </div>

                  {/* Orders Table */}
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-lg">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold">
                          <tr>
                            <th className="py-3 px-4">رقم الطلب</th>
                            <th className="py-3 px-4">الفرع</th>
                            <th className="py-3 px-4">العميل والموقع</th>
                            <th className="py-3 px-4">طريقة الدفع</th>
                            <th className="py-3 px-4">الوجبات</th>
                            <th className="py-3 px-4">التوصيل</th>
                            <th className="py-3 px-4">الإجمالي</th>
                            <th className="py-3 px-4">الحالة</th>
                            <th className="py-3 px-4">الطيار</th>
                            <th className="py-3 px-4">التاريخ والوقت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {financeReportData.orders?.map((ord: any) => (
                            <tr key={ord.id} className="hover:bg-slate-100/30 transition-colors">
                              <td className="py-3 px-4 font-mono font-bold text-purple-400">
                                #{ord.orderNumber}
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-900">{ord.branchName}</td>
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900">{ord.customerName}</div>
                                <div className="text-[10px] text-slate-500">
                                  {cleanAddressText(ord.addressText) || ord.deliveryZoneName || ord.customerPhone}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    ord.paymentMethod === 'CASH'
                                      ? 'bg-emerald-50 text-emerald-400 border border-emerald-200'
                                      : ord.paymentMethod === 'VODAFONE_CASH'
                                      ? 'bg-rose-50 text-rose-400 border border-rose-200'
                                      : ord.paymentMethod === 'INSTAPAY'
                                      ? 'bg-indigo-50 text-indigo-400 border border-indigo-200'
                                      : 'bg-sky-50 text-sky-400 border border-sky-200'
                                  }`}
                                >
                                  {ord.paymentMethod === 'CASH' && 'كاش'}
                                  {ord.paymentMethod === 'VODAFONE_CASH' && 'فودافون كاش'}
                                  {ord.paymentMethod === 'INSTAPAY' && 'إنستاباي'}
                                  {ord.paymentMethod === 'CARD' && 'فيزا'}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-600">
                                {Number(ord.subtotal || 0).toFixed(2)}
                              </td>
                              <td className="py-3 px-4 font-mono text-indigo-400">
                                {Number(ord.deliveryFee || 0).toFixed(2)}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                                {Number(ord.total || 0).toFixed(2)} ج.م
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    ord.status === 'COMPLETED'
                                      ? 'bg-emerald-50 text-emerald-400'
                                      : ord.status === 'REJECTED'
                                      ? 'bg-rose-50 text-rose-400'
                                      : 'bg-amber-50 text-amber-400'
                                  }`}
                                >
                                  {ord.status === 'COMPLETED'
                                    ? 'مكتمل'
                                    : ord.status === 'REJECTED'
                                    ? 'ملغي'
                                    : 'قيد التنفيذ'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-slate-600 font-bold">
                                {ord.driverName || <span className="text-slate-500 font-normal">بدون طيار</span>}
                              </td>
                              <td className="py-3 px-4 text-[10px] text-slate-500 font-mono">
                                {new Date(ord.createdAt).toLocaleTimeString('ar-EG', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}{' '}
                                - {new Date(ord.createdAt).toLocaleDateString('ar-EG')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
};
