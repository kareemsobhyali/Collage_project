/**
 * UniFood Thermal Printing Service
 * Handles thermal receipt generation, silent printing without dialogs,
 * system printer detection, and automated printing on order arrival.
 */

import { api } from './api';
import { getDisplayAddress } from '../utils/address';
import { getActiveBranchInfo } from '../utils/authStorage';
import { toast } from '../utils/toast';

export interface DetectedPrinter {
  name: string;
  isDefault: boolean;
  displayName?: string;
  portName?: string;
}

export const isElectron = (): boolean => {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as any).electronAPI?.isElectron ||
    (window as any).process?.type ||
    (window as any).electron ||
    navigator.userAgent.toLowerCase().includes('electron') ||
    typeof (window as any).require === 'function'
  );
};

export const getElectronIpc = () => {
  if (typeof window !== 'undefined') {
    if ((window as any).electronAPI && typeof (window as any).electronAPI.invoke === 'function') {
      return (window as any).electronAPI;
    }
    if (typeof (window as any).require === 'function') {
      try {
        return (window as any).require('electron').ipcRenderer;
      } catch (_e) {}
    }
  }
  return null;
};

const escapeHtml = (val: unknown): string => {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// 1. استعلام الطابعات المتعرف عليها من نظام التشغيل
export const fetchSystemPrinters = async (): Promise<DetectedPrinter[]> => {
  // أولاً: فحص الطابعات عبر Electron إن كان التطبيق يعمل كـ Desktop App
  const ipc = getElectronIpc();
  if (ipc) {
    try {
      const printers = await ipc.invoke('get-system-printers');
      if (Array.isArray(printers) && printers.length > 0) {
        return printers;
      }
    } catch (e) {
      console.warn('Electron get-system-printers error:', e);
    }
  }

  // ثانياً: فحص الطابعات عبر سيرفر الـ Backend إن كان يعمل محلياً على جهاز الكاشير
  try {
    const printers = await api.getSystemPrinters();
    if (Array.isArray(printers) && printers.length > 0) {
      return printers;
    }
  } catch (_e) {}

  return [];
};

// 2. إعدادات الطباعة التلقائية والصامتة
export const getAutoPrintOnNewOrder = (): boolean => {
  const val = localStorage.getItem('unifood_autoprint_new_order');
  return val === 'true'; // الافتراضي false: لا يطبع قبل مراجعة وقبول الكاشير للطلب
};

export const setAutoPrintOnNewOrder = (enabled: boolean): void => {
  localStorage.setItem('unifood_autoprint_new_order', enabled ? 'true' : 'false');
};

export const getAutoPrintOnAccept = (): boolean => {
  const val = localStorage.getItem('unifood_autoprint_on_accept');
  return val === null ? true : val === 'true'; // الافتراضي true: طباعة البون فورياً عند قبول وبدء تجهيز الطلب
};

export const setAutoPrintOnAccept = (enabled: boolean): void => {
  localStorage.setItem('unifood_autoprint_on_accept', enabled ? 'true' : 'false');
};

export const getAutoPrintEnabled = (): boolean => {
  return getAutoPrintOnAccept();
};

export const setAutoPrintEnabled = (enabled: boolean): void => {
  setAutoPrintOnAccept(enabled);
};

export const getSilentPrintEnabled = (): boolean => {
  const val = localStorage.getItem('unifood_silent_print');
  return val === null ? true : val === 'true';
};

export const setSilentPrintEnabled = (enabled: boolean): void => {
  localStorage.setItem('unifood_silent_print', enabled ? 'true' : 'false');
};

export const getPreferredPrinter = (): string => {
  return localStorage.getItem('unifood_printer_name') || '';
};

export const setPreferredPrinter = (name: string): void => {
  localStorage.setItem('unifood_printer_name', name);
};

export const getReceiptPaperWidth = (): '80mm' | '58mm' => {
  return (localStorage.getItem('unifood_receipt_width') as '80mm' | '58mm') || '80mm';
};

export const setReceiptPaperWidth = (width: '80mm' | '58mm'): void => {
  localStorage.setItem('unifood_receipt_width', width);
};

// ---------------------------------------------------------------------------
// Receipt Layout & Visual Designer Configuration
// ---------------------------------------------------------------------------
export interface ReceiptConfig {
  // ترويسة البون وهوية المطعم
  showHeaderLogo: boolean;
  customBranchName: string;
  showHeaderAddress: boolean;
  showHeaderPhone: boolean;
  customHeaderMessage: string;

  // بيانات الطلب والعميل
  showOrderNumberBig: boolean;
  showOrderTime: boolean;
  showOrderType: boolean;
  showPaymentMethod: boolean;
  showCustomerName: boolean;
  showCustomerPhone: boolean;
  showDeliveryAddress: boolean;
  highlightCustomerNotes: boolean;

  // الأصناف والمطبخ
  receiptMode: 'FULL' | 'KITCHEN';
  itemFontSize: 'NORMAL' | 'LARGE' | 'XLARGE';
  showItemModifiers: boolean;

  // التذييل والحسابات
  showSubtotalAndFees: boolean;
  customFooterMessage: string;
  showDirectWebLink: boolean;
  feedLinesAfterCut: number;
  paperWidth: '80mm' | '58mm';
}

export const DEFAULT_RECEIPT_CONFIG: ReceiptConfig = {
  showHeaderLogo: true,
  customBranchName: '',
  showHeaderAddress: true,
  showHeaderPhone: true,
  customHeaderMessage: '',
  showOrderNumberBig: true,
  showOrderTime: true,
  showOrderType: true,
  showPaymentMethod: true,
  showCustomerName: true,
  showCustomerPhone: true,
  showDeliveryAddress: true,
  highlightCustomerNotes: true,
  receiptMode: 'FULL',
  itemFontSize: 'NORMAL',
  showItemModifiers: true,
  showSubtotalAndFees: true,
  customFooterMessage: '',
  showDirectWebLink: false,
  feedLinesAfterCut: 2,
  paperWidth: '80mm',
};

export const getReceiptConfig = (): ReceiptConfig => {
  try {
    const raw = localStorage.getItem('unifood_receipt_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_RECEIPT_CONFIG, ...parsed };
    }
  } catch (_e) {}
  const legacyWidth = (localStorage.getItem('unifood_receipt_width') as '80mm' | '58mm') || '80mm';
  return { ...DEFAULT_RECEIPT_CONFIG, paperWidth: legacyWidth };
};

export const saveReceiptConfig = (config: Partial<ReceiptConfig>): ReceiptConfig => {
  const current = getReceiptConfig();
  const updated: ReceiptConfig = { ...current, ...config };
  localStorage.setItem('unifood_receipt_config', JSON.stringify(updated));
  if (updated.paperWidth) {
    localStorage.setItem('unifood_receipt_width', updated.paperWidth);
  }
  return updated;
};

export const resetReceiptConfig = (): ReceiptConfig => {
  localStorage.removeItem('unifood_receipt_config');
  return { ...DEFAULT_RECEIPT_CONFIG };
};

export const generateReceiptHtml = (
  order: any, 
  branchName: string, 
  paperWidth?: '80mm' | '58mm',
  customConfig?: Partial<ReceiptConfig>
): string => {
  const config = { ...getReceiptConfig(), ...(customConfig || {}) };
  const branchInfo = getActiveBranchInfo();
  const effectivePaperWidth = paperWidth || config.paperWidth || '80mm';
  const rawBranchAddress = order.branchAddress || order.branch?.address || branchInfo?.address || '';
  const effectiveBranchAddress = getDisplayAddress(rawBranchAddress, '');
  const effectiveBranchPhone = order.branchPhone || order.branch?.phone || branchInfo?.phone || '';
  const effectiveHeaderMessage =
    config.customHeaderMessage?.trim() ||
    order.branch?.receiptHeader?.trim() ||
    branchInfo?.receiptHeader?.trim() ||
    '';
  const effectiveFooterMessage =
    config.customFooterMessage?.trim() ||
    order.branch?.receiptFooter?.trim() ||
    branchInfo?.receiptFooter?.trim() ||
    'شكراً لطلبكم عبر UniFood • وجبتك لحد عندك 🚀';
  const is58 = effectivePaperWidth === '58mm';

  // عرض آمن جداً لمنع قص الأرقام والأسعار من الحافة اليسرى لورق الطابعة
  const bodyWidth = is58 ? '46mm' : '62mm';
  const fontSize = is58 ? '11px' : '12px';
  const titleSize = is58 ? '16px' : '19px';

  const itemFontSize = config.itemFontSize === 'XLARGE' 
    ? (is58 ? '14px' : '16px') 
    : config.itemFontSize === 'LARGE' 
    ? (is58 ? '13px' : '14px') 
    : (is58 ? '12px' : '13px');

  const safeBranchName = escapeHtml(config.customBranchName?.trim() || branchName || 'UniFood');
  const safeOrderNumber = escapeHtml(order.orderNumber || '—');

  const formattedDate = escapeHtml(new Date(order.createdAt || Date.now()).toLocaleString('ar-EG', {
    dateStyle: 'short',
    timeStyle: 'short',
  }));

  const isKitchenMode = config.receiptMode === 'KITCHEN';

  const itemsHtml = (order.items || []).map((item: any) => {
    let modifiersList: any[] = [];
    if (item.selectedModifiers && config.showItemModifiers) {
      try {
        modifiersList = typeof item.selectedModifiers === 'string' 
          ? JSON.parse(item.selectedModifiers) 
          : item.selectedModifiers;
      } catch (e) {}
    }
    const modsText = modifiersList && modifiersList.length > 0 
      ? `<div style="font-size: 11px; font-weight: 700; color: #000; padding-right: 8px; margin-top: 2px;">+ ${modifiersList.map((m: any) => isKitchenMode ? escapeHtml(m.optionName) : `${escapeHtml(m.optionName)} (${escapeHtml(m.price)} ج.م)`).join('، ')}</div>`
      : '';

    const cleanItemNote = typeof item.notes === 'string' ? item.notes.trim() : '';
    const itemNoteHtml = cleanItemNote
      ? `<div style="font-size: ${isKitchenMode ? '12px' : '11px'}; font-weight: 900; color: #000; padding: 2px 6px; margin-top: 3px; border-right: 3px solid #000; background: #f3f4f6;">📝 ملاحظة: ${escapeHtml(cleanItemNote)}</div>`
      : '';

    if (isKitchenMode) {
      return `
        <div style="border-bottom: 1.5px dashed #000; padding: 6px 0;">
          <div style="display: flex; align-items: baseline; justify-content: flex-start; gap: 6px; font-weight: 900; font-size: ${itemFontSize}; color: #000;">
            <span style="display: inline-block; padding: 1px 6px; border: 2px solid #000; border-radius: 4px; font-size: 13px; font-weight: 900; background: #fff;">${escapeHtml(item.quantity)}×</span>
            <span style="text-align: right; flex: 1;">${escapeHtml(item.itemName)} ${item.sizeName ? `(${escapeHtml(item.sizeName)})` : ''}</span>
          </div>
          ${modsText}
          ${itemNoteHtml}
        </div>
      `;
    }

    return `
      <div style="border-bottom: 1px dashed #000; padding: 5px 0;">
        <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: ${itemFontSize}; color: #000;">
          <span style="text-align: right;">${escapeHtml(item.quantity)} × ${escapeHtml(item.itemName)} ${item.sizeName ? `(${escapeHtml(item.sizeName)})` : ''}</span>
          <span style="direction: ltr; font-weight: 900; padding-left: 4px; white-space: nowrap;">${escapeHtml(item.totalPrice)} ج.م</span>
        </div>
        ${modsText}
        ${itemNoteHtml}
      </div>
    `;
  }).join('');

  const isDirectTransferOnDelivery = (order.paymentMethod === 'VODAFONE_CASH' || order.paymentMethod === 'INSTAPAY') && !order.paymentProofUrl && !order.paymentSenderPhone;
  const paymentLabel = escapeHtml(
    order.paymentMethod === 'CASH' ? 'كاش عند الاستلام' :
    order.paymentMethod === 'VODAFONE_CASH' ? (isDirectTransferOnDelivery ? 'محفظة كاش (عند الاستلام)' : 'محفظة كاش') :
    order.paymentMethod === 'INSTAPAY' ? (isDirectTransferOnDelivery ? 'إنستاباي (عند الاستلام)' : 'إنستاباي') :
    order.paymentMethod === 'CARD' ? 'بطاقة دفع' : (order.paymentMethod || 'نقدي')
  );

  const rawOrderNotes = String(order.notes || order.orderNotes || '').trim();
  const hasCustomerInfo = config.showCustomerName || config.showCustomerPhone || config.showDeliveryAddress || Boolean(order.paymentSenderPhone);
  const customerCardHtml = hasCustomerInfo ? `
    <div class="customer-card">
      ${config.showCustomerName ? `<div><strong>العميل:</strong> ${escapeHtml(order.customerName || 'عميل')}</div>` : ''}
      ${config.showCustomerPhone ? `<div><strong>الهاتف:</strong> ${escapeHtml(order.customerPhone || '—')}</div>` : ''}
      ${config.showDeliveryAddress && order.orderType === 'DELIVERY' && order.deliveryZoneName ? `<div><strong>منطقة التوصيل:</strong> ${escapeHtml(order.deliveryZoneName)}</div>` : ''}
      ${config.showDeliveryAddress && order.orderType === 'DELIVERY' && order.addressText ? `<div><strong>العنوان:</strong> ${escapeHtml(getDisplayAddress(order.addressText, 'مقر العميل'))}</div>` : ''}
      ${order.paymentSenderPhone ? `<div><strong>رقم المحول منه:</strong> ${escapeHtml(order.paymentSenderPhone)}</div>` : ''}
    </div>
  ` : '';

  const orderNotesHtml = rawOrderNotes ? `
    <div style="margin: 6px 0; padding: 5px 6px; text-align: right; ${config.highlightCustomerNotes ? 'border: 2px solid #000; background: #fff; font-weight: 900; font-size: 12px;' : 'border: 1px dashed #000; font-weight: 800; font-size: 11px;'}">
      <div style="font-weight: 900; margin-bottom: 2px;">📝 ملاحظات الطلب:</div>
      <div style="white-space: pre-wrap; word-break: break-word;">${escapeHtml(rawOrderNotes)}</div>
    </div>
  ` : '';

  const totalsHtml = (!isKitchenMode && config.showSubtotalAndFees) ? `
    <div style="margin: 4px 0;">
      <div class="row">
        <span>المجموع الفرعي:</span>
        <span class="price-val">${escapeHtml(order.subtotal || 0)} ج.م</span>
      </div>
      ${order.orderType === 'DELIVERY' ? `
      <div class="row">
        <span>رسوم التوصيل:</span>
        <span class="price-val">${escapeHtml(order.deliveryFee || 0)} ج.م</span>
      </div>` : ''}
      ${order.discount && order.discount > 0 ? `
      <div class="row" style="font-weight: 900;">
        <span>خصم الكوبون${order.promoCode ? ` (${escapeHtml(order.promoCode)})` : ''}:</span>
        <span class="price-val">-${escapeHtml(order.discount)} ج.م</span>
      </div>` : ''}
      ${order.walletDiscount && order.walletDiscount > 0 ? `
      <div class="row" style="font-weight: 900;">
        <span>خصم المحفظة:</span>
        <span class="price-val">-${escapeHtml(order.walletDiscount)} ج.م</span>
      </div>` : ''}
      <div class="row font-black" style="border-top: 2px solid #000; padding-top: 4px; margin-top: 4px; font-size: 15px;">
        <span>الإجمالي المطلوب:</span>
        <span class="price-val" style="font-size: 16px;">${escapeHtml(order.total || 0)} ج.م</span>
      </div>
    </div>
  ` : (isKitchenMode ? `
    <div style="text-align: center; font-weight: 900; font-size: 12px; margin: 4px 0; padding: 3px 0; border-top: 1.5px dashed #000;">
      إجمالي عدد الأصناف: ${(order.items || []).reduce((acc: number, i: any) => acc + (Number(i.quantity) || 1), 0)} صنف
    </div>
  ` : '');

  const feedLines = Array(Math.max(1, Math.min(6, config.feedLinesAfterCut || 2)))
    .fill('<div style="height: 14px;"></div>')
    .join('');

  return `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8" />
        <title>بون طلب #${safeOrderNumber} - ${safeBranchName}</title>
        <style>
          @page {
            margin: 0 !important;
            size: auto;
          }
          * {
            box-sizing: border-box !important;
            margin: 0;
            padding: 0;
            color: #000000 !important; /* أسود داكن نقي لمنع أي بهتان في رؤوس الطابعات الحرارية */
          }
          body {
            /* استخدام خطوط النظام المدمجة في ويندوز فوراً وبدون أي استدعاء خارجي للإنترنت لسرعة طباعة فائقة (أقل من ثانية) */
            font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
            direction: rtl;
            color: #000000 !important;
            background: #ffffff !important;
            font-size: ${fontSize};
            font-weight: 700;
            line-height: 1.35;
            width: ${bodyWidth} !important;
            max-width: ${bodyWidth} !important;
            margin: 0 auto !important;
            padding: 4px 2px 8px 6px !important; /* هامش أمان إضافي في اليسار 6mm لمنع قص الأرقام */
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .center { text-align: center; }
          .right { text-align: right; }
          .font-bold { font-weight: 800; }
          .font-black { font-weight: 900; }
          .dashed {
            border-bottom: 1.5px dashed #000000;
            margin: 5px 0;
          }
          .solid {
            border-bottom: 2px solid #000000;
            margin: 5px 0;
          }
          .row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin: 3px 0;
            padding: 0 1px;
          }
          .price-val {
            direction: ltr;
            text-align: left;
            font-weight: 900;
            padding-left: 4px;
            white-space: nowrap;
          }
          .customer-card {
            background: #ffffff;
            border: 1.5px solid #000000;
            border-radius: 4px;
            padding: 5px;
            margin: 5px 0;
            text-align: right;
            font-size: 11px;
            font-weight: 800;
          }
          .customer-card div {
            margin-bottom: 2px;
          }
          .customer-card div:last-child {
            margin-bottom: 0;
          }
        </style>
      </head>
      <body>
        <div class="center">
          ${config.showHeaderLogo ? '<div style="font-size: 11px; font-weight: 900; letter-spacing: 0.5px;">UNIFOOD • منصة طلب وتوصيل الوجبات</div>' : ''}
          <div style="font-size: ${titleSize}; font-weight: 900; margin: 2px 0;">${safeBranchName}</div>
          ${effectiveHeaderMessage
            ? `<div style="font-size: 11px; font-weight: 800; margin-bottom: 2px;">${escapeHtml(effectiveHeaderMessage)}</div>`
            : '<div style="font-size: 11px; font-weight: 800;">منظومة طلب وتوصيل وجبات المطاعم</div>'}
          ${(config.showHeaderAddress && effectiveBranchAddress) ? `<div style="font-size: 10px; font-weight: 700;">العنوان: ${escapeHtml(effectiveBranchAddress)}</div>` : ''}
          ${(config.showHeaderPhone && effectiveBranchPhone) ? `<div style="font-size: 10px; font-weight: 700;">الهاتف: ${escapeHtml(effectiveBranchPhone)}</div>` : ''}
          <div class="dashed"></div>

          ${config.showOrderNumberBig ? `
          <div style="border: 2px solid #000; padding: 4px; margin: 4px 0; text-align: center; background: #fff;">
            <div style="font-size: 10px; font-weight: 800; letter-spacing: 0.5px;">رقم الطلب</div>
            <div style="font-size: 22px; font-weight: 900; letter-spacing: 1px;">#${safeOrderNumber}</div>
          </div>
          ` : `
          <div class="row">
            <span class="font-bold">رقم الطلب:</span>
            <span class="price-val" style="font-size: 16px; font-weight: 900;">#${safeOrderNumber}</span>
          </div>
          `}

          ${config.showOrderTime ? `
          <div class="row">
            <span>الوقت:</span>
            <span style="font-size: 11px; font-weight: 800;">${formattedDate}</span>
          </div>` : ''}

          ${config.showOrderType ? `
          <div class="row">
            <span>نوع الطلب:</span>
            <span class="font-bold">${order.orderType === 'DELIVERY' ? 'توصيل للعنوان' : 'استلام من الفرع'}</span>
          </div>` : ''}

          ${order.isScheduled && order.scheduledFor ? `
          <div style="border: 2px dashed #000; padding: 4px; margin: 4px 0; text-align: center; background: #eee;">
            <div style="font-weight: 900; font-size: 13px;">⏰ طلب مجدول لوقت لاحق</div>
            <div style="font-weight: 800; font-size: 11px;">موعد التسليم: ${new Date(order.scheduledFor).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}</div>
          </div>` : ''}

          ${config.showPaymentMethod ? `
          <div class="row">
            <span>طريقة الدفع:</span>
            <span class="font-bold">${paymentLabel}</span>
          </div>` : ''}

          ${order.estimatedMinutes ? `
          <div class="row" style="font-weight: 900;">
            <span>الوقت المقدر:</span>
            <span>${escapeHtml(order.estimatedMinutes)} دقيقة</span>
          </div>` : ''}

          ${customerCardHtml}

          <div class="solid"></div>

          <div style="width: 100%; text-align: right;">
            ${isKitchenMode ? `
            <div style="text-align: center; font-weight: 900; font-size: 13px; padding: 3px 0; border-bottom: 2px solid #000; margin-bottom: 4px;">
              🧑‍🍳 تذكرة تحضير الوجبات (المطبخ)
            </div>
            ` : `
            <div class="row font-bold" style="border-bottom: 1.5px solid #000; padding-bottom: 3px; font-size: 12px;">
              <span>الصنف / التفاصيل</span>
              <span class="price-val">المبلغ</span>
            </div>
            `}
            ${itemsHtml}
            ${orderNotesHtml}
          </div>

          <div class="dashed"></div>

          ${totalsHtml}

          ${effectiveFooterMessage ? `
          <div class="dashed"></div>
          <div style="font-size: 11px; font-weight: 800; margin-top: 4px; line-height: 1.4;">
            ${escapeHtml(effectiveFooterMessage)}
          </div>` : ''}

          ${config.showDirectWebLink ? `
          <div style="font-size: 10px; font-weight: 700; margin-top: 3px; direction: ltr; color: #333;">
            order via: unifood.app
          </div>` : ''}

          ${feedLines}
        </div>
      </body>
    </html>
  `;
};

// تنفيذ أمر الطباعة المباشرة الصامتة مع التراجع التلقائي والبدائل الموثوقة
export const printOrderReceipt = async (
  order: any, 
  branchName: string, 
  forceDialog: boolean = false,
  customConfig?: Partial<ReceiptConfig>
): Promise<boolean> => {
  const config = { ...getReceiptConfig(), ...(customConfig || {}) };
  const paperWidth = config.paperWidth || getReceiptPaperWidth();
  const html = generateReceiptHtml(order, branchName, paperWidth, config);
  const preferredPrinter = getPreferredPrinter();
  const isSilent = !forceDialog && getSilentPrintEnabled();

  // 1. إذا كان التطبيق يعمل داخل Electron (الطباعة الصامتة المباشرة مع بديل نافذة الطباعة):
  const ipc = getElectronIpc();
  if (ipc) {
    try {
      if (forceDialog) {
        const res = await ipc.invoke('print-receipt-dialog', { html });
        if (res && res.success) {
          toast.success('تم إرسال أمر الطباعة بنجاح 🧾');
          return true;
        }
      } else {
        const res = await ipc.invoke('print-receipt-silent', {
          html,
          deviceName: preferredPrinter && preferredPrinter !== 'DEFAULT' ? preferredPrinter : undefined,
          silent: isSilent
        });

        if (res && res.success) {
          if (res.methodUsed === 'silent') {
            toast.success('تمت الطباعة الصامتة بنجاح 🧾');
          } else {
            toast.info('تم فتح شاشة الطباعة لإتمام أمر الطباعة');
          }
          return true;
        }
        if (res && res.failureReason) {
          console.warn('[Print] Electron print notice:', res.failureReason);
        }
      }
    } catch (err) {
      console.warn('Electron print IPC error, fallback to browser print:', err);
    }
  }

  // 2. إذا كان يعمل داخل المتصفح (Chrome / Edge / PWA):
  return new Promise((resolve) => {
    try {
      // تجربة فتح نافذة طباعة مصغرة نظيفة وموثوقة 100% في كافة متصفحات الويب
      const printWindow = window.open('', '_blank', 'width=420,height=600,menubar=no,toolbar=no,location=no,status=no');
      if (printWindow && printWindow.document) {
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();

        setTimeout(() => {
          try {
            printWindow.focus();
            printWindow.print();
            toast.success('تم إرسال أمر البون للطباعة 🧾');
            setTimeout(() => {
              try { printWindow.close(); } catch (_e) {}
            }, 800);
            resolve(true);
          } catch (e) {
            console.error('Popup print error:', e);
            resolve(false);
          }
        }, 300);
        return;
      }

      // خيار احتياطي مضمون 100% في حال حظر النوافذ المنبثقة أو العمل كـ PWA / متصفح:
      let printContainer = document.getElementById('unifood-print-container');
      if (!printContainer) {
        printContainer = document.createElement('div');
        printContainer.id = 'unifood-print-container';
        document.body.appendChild(printContainer);
      }
      printContainer.innerHTML = html;

      setTimeout(() => {
        try {
          window.focus();
          window.print();
          toast.success('تم إرسال أمر البون للطباعة 🧾');
          setTimeout(() => {
            if (printContainer && printContainer.parentNode) {
              printContainer.parentNode.removeChild(printContainer);
            }
          }, 2000);
          resolve(true);
        } catch (e) {
          console.warn('In-page print error:', e);
          resolve(false);
        }
      }, 150);
    } catch (e) {
      console.error('Print receipt fatal error:', e);
      toast.error('تعذر إتمام أمر الطباعة، يرجى فحص الطابعة');
      resolve(false);
    }
  });
};

export const printReceiptWithDialog = (order: any, branchName: string): Promise<boolean> => {
  return printOrderReceipt(order, branchName, true);
};

export const printTestReceipt = (branchName: string, customConfig?: Partial<ReceiptConfig>): Promise<boolean> => {
  const dummyOrder = {
    orderNumber: 999,
    createdAt: new Date().toISOString(),
    orderType: 'DELIVERY',
    deliveryZoneName: 'مبنى كلية الهندسة (تجربة)',
    paymentMethod: 'CASH',
    customerName: 'عميل تجريبي',
    customerPhone: '01012345678',
    addressText: 'شارع النصر - عمارة 4 - الدور الثاني',
    notes: 'بون فحص وتجربة الطابعة الحرارية الصامتة',
    items: [
      {
        itemName: 'برجر كلاسيك سينجل',
        quantity: 1,
        totalPrice: 85,
        sizeName: 'وسط',
        notes: 'بدون بصل - زيادة صوص',
        selectedModifiers: JSON.stringify([{ optionName: 'جبنة شيدر إضافية', price: 15 }])
      },
      {
        itemName: 'كانز بيبسي مثلج',
        quantity: 1,
        totalPrice: 20
      }
    ],
    subtotal: 105,
    deliveryFee: 10,
    total: 115,
  };

  return printOrderReceipt(dummyOrder, branchName, false, customConfig);
};

// دالة لتوليد وتحميل ملف تشغيل المتصفح بوضع الطباعة الصامتة الفورية (Kiosk Printing)
export const downloadKioskPrintingShortcut = (appUrl: string = window.location.href) => {
  let safeUrl = 'http://localhost:5000/branch/';
  try {
    const parsed = new URL(appUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      safeUrl = parsed.href.replace(/["%&|<>^`\r\n]/g, '');
    }
  } catch (_e) {}

  const batContent = `@echo off
chcp 65001 > nul
title تشغيل كاشير UniFood بالطباعة الصامتة
echo ======================================================================
echo    UniFood POS - تشغيل شاشة الكاشير بالطباعة الحرارية التلقائية الصامتة
echo ======================================================================

set PROFILE_DIR="%LOCALAPPDATA%\\UniFoodPOSProfile"

:: التحقق من وجود مسار جوجل كروم
if exist "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --user-data-dir=%PROFILE_DIR% --kiosk-printing --app="${safeUrl}"
    exit
)

if exist "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" --user-data-dir=%PROFILE_DIR% --kiosk-printing --app="${safeUrl}"
    exit
)

if exist "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe" (
    start "" "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe" --user-data-dir=%PROFILE_DIR% --kiosk-printing --app="${safeUrl}"
    exit
)

:: إن لم يتوفر كروم، استخدام إيدج
if exist "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" (
    start "" "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" --user-data-dir=%PROFILE_DIR% --kiosk-printing --app="${safeUrl}"
    exit
)

start chrome --user-data-dir=%PROFILE_DIR% --kiosk-printing --app="${safeUrl}"
exit
`;

  const blob = new Blob([batContent], { type: 'application/x-bat' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'UniFood-POS-SilentPrint.bat';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
