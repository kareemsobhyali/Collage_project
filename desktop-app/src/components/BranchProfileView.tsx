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
import { downloadRowsAsXlsx, readWorkbookSheets } from '../utils/menuExcelParser';
import { api, getFullImageUrl, getPublicWebUrl } from '../services/api';
import { toast } from '../utils/toast';
import { cleanAddressText, getDisplayAddress, cleanZoneName } from '../utils/address';
import { ConfirmModal } from './ConfirmModal';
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
} from '../services/printer';

import { BranchDetailsAndPaymentTabs } from './branch-profile/BranchDetailsAndPaymentTabs';
import { BranchMarketingAndPrinterTabs } from './branch-profile/BranchMarketingAndPrinterTabs';
import { BranchHoursSecurityAndBlockedTabs } from './branch-profile/BranchHoursSecurityAndBlockedTabs';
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

interface BranchProfileViewProps {
  branch: any;
  onUpdateBranch?: (updatedBranch: any) => void;
  onLockSettings?: () => void;
}

export const BranchProfileView: React.FC<BranchProfileViewProps> = ({ 
  branch, 
  onUpdateBranch,
  onLockSettings,
}) => {
  // 1. Branch Details States
  const [name, setName] = useState(branch?.name || '');
  const [phone, setPhone] = useState(branch?.phone || '');
  const [address, setAddress] = useState(cleanAddressText(branch?.address) || '');
  const [googleMapsUrl, setGoogleMapsUrl] = useState(branch?.googleMapsUrl || '');
  const [deliveryZoneMode, setDeliveryZoneMode] = useState<'GPS_RADIUS' | 'MANUAL_ZONES'>(branch?.deliveryZoneMode || 'GPS_RADIUS');
  const [spinWheelEnabled, setSpinWheelEnabled] = useState<boolean>(branch?.spinWheelEnabled ?? true);
  const [spinWheelCouponDays, setSpinWheelCouponDays] = useState<string>(String(branch?.spinWheelCouponDays ?? 7));
  const [wheelPrizes, setWheelPrizes] = useState<SpinWheelPrizeItem[]>(() => {
    if (branch?.spinWheelPrizes) {
      try {
        const parsed = JSON.parse(branch.spinWheelPrizes);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (_e) {}
    }
    return DEFAULT_SPIN_PRIZES;
  });
  const [logoUrl, setLogoUrl] = useState(branch?.logoUrl || '');
  const [logoError, setLogoError] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [deliveryType, setDeliveryType] = useState<'FIXED' | 'ZONES'>(branch?.deliveryType || 'FIXED');
  const [deliveryFee, setDeliveryFee] = useState<string>(String(branch?.deliveryFee ?? 10));
  const [allowDelivery, setAllowDelivery] = useState<boolean>(branch?.allowDelivery ?? true);
  const [allowPickup, setAllowPickup] = useState<boolean>(branch?.allowPickup ?? true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsSuccess, setDetailsSuccess] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [copiedBranchLink, setCopiedBranchLink] = useState(false);

  // Free Delivery States
  const [freeDeliveryEnabled, setFreeDeliveryEnabled] = useState<boolean>(branch?.freeDeliveryEnabled ?? false);
  const [freeDeliveryMinAmount, setFreeDeliveryMinAmount] = useState<string>(String(branch?.freeDeliveryMinAmount ?? 200));
  const [freeDeliveryDays, setFreeDeliveryDays] = useState<string>(branch?.freeDeliveryDays || 'SUN,MON,TUE,WED,THU,FRI,SAT');
  const [freeDeliveryStartTime, setFreeDeliveryStartTime] = useState<string>(branch?.freeDeliveryStartTime || '');
  const [freeDeliveryEndTime, setFreeDeliveryEndTime] = useState<string>(branch?.freeDeliveryEndTime || '');
  const [freeDeliveryIncludesDeals, setFreeDeliveryIncludesDeals] = useState<boolean>(branch?.freeDeliveryIncludesDeals ?? true);

  // Delivery Zones Management
  const [deliveryZones, setDeliveryZones] = useState<any[]>(branch?.deliveryZones || []);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('10');
  const [addingZone, setAddingZone] = useState(false);

  // Thermal Printer Settings
  const [autoPrintEnabled, setAutoPrintState] = useState<boolean>(getAutoPrintEnabled());
  const [printerName, setPrinterNameState] = useState<string>(getPreferredPrinter());
  const [testingPrint, setTestingPrint] = useState(false);
  const [printTestSuccess, setPrintTestSuccess] = useState(false);
  const [receiptConfig, setReceiptConfig] = useState<ReceiptConfig>(getReceiptConfig());
  const [silentPrint, setSilentPrint] = useState(getSilentPrintEnabled());
  const [receiptSaveSuccess, setReceiptSaveSuccess] = useState(false);

  // 2. Payment Methods States
  const p = branch?.paymentConfig;
  const [cashEnabled, setCashEnabled] = useState<boolean>(p?.cashEnabled ?? true);
  const [vodafoneCashEnabled, setVodafoneCashEnabled] = useState<boolean>(p?.vodafoneCashEnabled ?? false);
  const [vodafoneCashNumber, setVodafoneCashNumber] = useState<string>(p?.vodafoneCashNumber || '');
  const [instapayEnabled, setInstapayEnabled] = useState<boolean>(p?.instapayEnabled ?? false);
  const [instapayHandle, setInstapayHandle] = useState<string>(p?.instapayHandle || '');
  const [cardEnabled, setCardEnabled] = useState<boolean>(p?.cardEnabled ?? false);
  const [requirePaymentProof, setRequirePaymentProof] = useState<boolean>(p?.requirePaymentProof ?? true);
  const [paymentProofMode, setPaymentProofMode] = useState<'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER'>(
    p?.paymentProofMode === 'AFTER_ORDER' || p?.paymentProofMode === 'WITH_DRIVER' || p?.paymentProofMode === 'BEFORE_ORDER'
      ? p.paymentProofMode
      : p?.requirePaymentProof === false
      ? 'WITH_DRIVER'
      : 'BEFORE_ORDER'
  );
  const [recommenderEnabled, setRecommenderEnabled] = useState<boolean>(branch?.recommenderEnabled ?? true);
  const [supportPhone, setSupportPhone] = useState<string>(branch?.supportPhone || '');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // 3. Working Hours & Scheduled Orders States
  const [openingTime, setOpeningTime] = useState<string>(branch?.openingTime || '09:00');
  const [closingTime, setClosingTime] = useState<string>(branch?.closingTime || '23:00');
  const [workingDays, setWorkingDays] = useState<string>(branch?.workingDays || 'السبت - الخميس');
  const [scheduledLeadMins, setScheduledLeadMins] = useState<string>(String(branch?.scheduledLeadMins ?? 20));
  const [hoursLoading, setHoursLoading] = useState(false);
  const [hoursSuccess, setHoursSuccess] = useState(false);
  const [hoursError, setHoursError] = useState<string | null>(null);

  // 4. Blocked Customers State
  interface BlockedCustomerItem {
    id: string;
    userId: string;
    name: string;
    phone: string;
    notes?: string | null;
    blockedAt: string;
    orderCount: number;
  }
  const [blockedCustomers, setBlockedCustomers] = useState<BlockedCustomerItem[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(false);
  const [blockedSearchQuery, setBlockedSearchQuery] = useState('');
  const [confirmUnblockUser, setConfirmUnblockUser] = useState<BlockedCustomerItem | null>(null);
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);

  // 5. Active Settings Sub-Tab & Marketing State
  const [activeSettingsTab, setActiveSettingsTab] = useState<SettingsTab>('PROFILE');
  const [marketingLoading, setMarketingLoading] = useState(false);
  const [marketingSuccess, setMarketingSuccess] = useState(false);
  const [marketingError, setMarketingError] = useState<string | null>(null);

  const fetchBlockedCustomers = async () => {
    try {
      setLoadingBlocked(true);
      const data = await api.getBlockedCustomers();
      setBlockedCustomers(data || []);
    } catch (err: any) {
      console.error('Failed to fetch blocked customers:', err);
    } finally {
      setLoadingBlocked(false);
    }
  };

  useEffect(() => {
    fetchBlockedCustomers();
  }, []);

  const handleExecuteUnblock = async () => {
    if (!confirmUnblockUser) return;
    try {
      setUnblockingUserId(confirmUnblockUser.userId);
      await api.unblockCustomer(confirmUnblockUser.userId);
      toast.success(`تم إلغاء الحظر عن العميل "${confirmUnblockUser.name}" بنجاح! يمكنه الطلب من الفرع الآن.`);
      setBlockedCustomers(prev => prev.filter(c => c.userId !== confirmUnblockUser.userId));
      setConfirmUnblockUser(null);
    } catch (err: any) {
      toast.error(err.message || 'فشل إلغاء حظر العميل');
    } finally {
      setUnblockingUserId(null);
    }
  };

  // Delivery Zone Delete State
  const [confirmDeleteZone, setConfirmDeleteZone] = useState<{ id: string; name: string } | null>(null);
  const [deletingZone, setDeletingZone] = useState(false);

  // Sync state if branch prop changes
  useEffect(() => {
    if (branch) {
      setName(branch.name || '');
      setPhone(branch.phone || '');
      setAddress(cleanAddressText(branch.address) || '');
      setGoogleMapsUrl(branch.googleMapsUrl || '');
      setDeliveryZoneMode(branch.deliveryZoneMode || 'GPS_RADIUS');
      setSpinWheelEnabled(branch.spinWheelEnabled ?? true);
      setSpinWheelCouponDays(String(branch.spinWheelCouponDays ?? 7));
      if (branch.spinWheelPrizes) {
        try {
          const parsed = JSON.parse(branch.spinWheelPrizes);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setWheelPrizes(parsed);
          }
        } catch (_e) {}
      }
      setLogoUrl(branch.logoUrl || '');
      setLogoError(false);
      setDeliveryType(branch.deliveryType || 'FIXED');
      setDeliveryFee(String(branch.deliveryFee ?? 10));
      setAllowDelivery(branch.allowDelivery ?? true);
      setAllowPickup(branch.allowPickup ?? true);
      setFreeDeliveryEnabled(branch.freeDeliveryEnabled ?? false);
      setFreeDeliveryMinAmount(String(branch.freeDeliveryMinAmount ?? 200));
      setFreeDeliveryDays(branch.freeDeliveryDays || 'SUN,MON,TUE,WED,THU,FRI,SAT');
      setFreeDeliveryStartTime(branch.freeDeliveryStartTime || '');
      setFreeDeliveryEndTime(branch.freeDeliveryEndTime || '');
      setFreeDeliveryIncludesDeals(branch.freeDeliveryIncludesDeals ?? true);
      setDeliveryZones(branch.deliveryZones || []);
      setOpeningTime(branch.openingTime || '09:00');
      setClosingTime(branch.closingTime || '23:00');
      setWorkingDays(branch.workingDays || 'السبت - الخميس');
      setScheduledLeadMins(String(branch.scheduledLeadMins ?? 20));

      const payment = branch.paymentConfig;
      setCashEnabled(payment?.cashEnabled ?? true);
      setVodafoneCashEnabled(payment?.vodafoneCashEnabled ?? false);
      setVodafoneCashNumber(payment?.vodafoneCashNumber || '');
      setInstapayEnabled(payment?.instapayEnabled ?? false);
      setInstapayHandle(payment?.instapayHandle || '');
      setCardEnabled(payment?.cardEnabled ?? false);
      const cfgMode = payment?.paymentProofMode;
      const resolvedMode: 'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER' =
        cfgMode === 'AFTER_ORDER' || cfgMode === 'WITH_DRIVER' || cfgMode === 'BEFORE_ORDER'
          ? cfgMode
          : payment?.requirePaymentProof === false
          ? 'WITH_DRIVER'
          : 'BEFORE_ORDER';
      setPaymentProofMode(resolvedMode);
      setRequirePaymentProof(resolvedMode === 'BEFORE_ORDER');
      setRecommenderEnabled(branch?.recommenderEnabled ?? true);
      setSupportPhone(branch?.supportPhone || '');
    }
  }, [branch]);

  // Handle Logo Upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingLogo(true);
      const res = await api.uploadImage(file);
      const targetUrl = res.fileUrl || res.url;
      if (targetUrl) {
        setLogoUrl(targetUrl);
        setLogoError(false);
        toast.success('تم رفع لوجو المطعم بنجاح');
      }
    } catch (err: any) {
      toast.error(err.message || 'فشل رفع لوجو المطعم');
    } finally {
      setUploadingLogo(false);
    }
  };

  // Handle Adding Delivery Zone
  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim()) return;

    try {
      setAddingZone(true);
      const res = await api.addDeliveryZone(newZoneName.trim(), parseFloat(newZoneFee) || 0);
      const createdZone = res?.zone || (res?.id ? res : null);
      if (createdZone) {
        setDeliveryZones(prev => [...prev, createdZone]);
        setNewZoneName('');
        setNewZoneFee('10');
        toast.success(`تمت إضافة منطقة التوصيل "${createdZone.name}"`);
      }
    } catch (err: any) {
      toast.error(err.message || 'فشل إضافة منطقة التوصيل');
    } finally {
      setAddingZone(false);
    }
  };

  // تحميل نموذج إكسيل لمناطق التوصيل
  const handleDownloadZoneTemplate = async () => {
    try {
      const wsData = [
        { 'اسم المنطقة': 'مبنى كلية الهندسة', 'سعر التوصيل': 15 },
        { 'اسم المنطقة': 'المدينة الجامعية طلبة', 'سعر التوصيل': 20 },
        { 'اسم المنطقة': 'مجمع الكليات الطبية', 'سعر التوصيل': 10 },
        { 'اسم المنطقة': 'بوابة الجامعة 2', 'سعر التوصيل': 10 },
      ];
      await downloadRowsAsXlsx(
        'مناطق التوصيل',
        ['اسم المنطقة', 'سعر التوصيل'],
        wsData,
        'نموذج_مناطق_التوصيل.xlsx',
        [32, 18]
      );
      toast.success('تم تحميل نموذج إكسيل لمناطق التوصيل');
    } catch (err: any) {
      toast.error('فشل إنشاء ملف النموذج');
    }
  };

  // استيراد مناطق التوصيل من ملف إكسيل
  const handleImportZonesExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setAddingZone(true);
      const data = await file.arrayBuffer();
      const sheets = await readWorkbookSheets(data, file.name);
      const rawRows: any[][] = sheets[0] || [];

      if (!rawRows || rawRows.length < 2) {
        toast.error('الملف فارغ أو لا يحتوي على صفوف صالحة');
        return;
      }

      const headers = (rawRows[0] || []).map((h: any) => String(h || '').trim());
      const zonesToImport: { name: string; fee: number }[] = [];
      for (let i = 1; i < rawRows.length; i++) {
        const vals = rawRows[i];
        if (!Array.isArray(vals) || vals.length === 0) continue;
        const r: Record<string, any> = {};
        headers.forEach((h, idx) => {
          if (h) r[h] = vals[idx];
        });
        const name = String(r['اسم المنطقة'] || r['المنطقة'] || r['name'] || r['Zone'] || r['اسم منطقة التوصيل'] || vals[0] || '').trim();
        const feeRaw = r['سعر التوصيل'] ?? r['الرسوم'] ?? r['fee'] ?? r['السعر'] ?? vals[1] ?? 10;
        const fee = parseFloat(feeRaw) || 0;
        if (name) {
          zonesToImport.push({ name, fee });
        }
      }

      if (zonesToImport.length === 0) {
        toast.error('لم يتم العثور على أعمدة (اسم المنطقة) و (سعر التوصيل) في الملف');
        return;
      }

      const res = await api.bulkAddDeliveryZones(zonesToImport, false);
      if (res.zones) {
        setDeliveryZones(res.zones);
        toast.success(`تم استيراد ${res.count || zonesToImport.length} منطقة توصيل بنجاح!`);
      }
    } catch (err: any) {
      console.error('Import zones error:', err);
      toast.error(err.message || 'حدث خطأ أثناء قراءة ملف الإكسيل');
    } finally {
      setAddingZone(false);
      if (e.target) e.target.value = '';
    }
  };

  // Handle Deleting Delivery Zone
  const handleDeleteZone = (zoneId: string, zoneName: string) => {
    setConfirmDeleteZone({ id: zoneId, name: zoneName });
  };

  const handleExecuteDeleteZone = async () => {
    if (!confirmDeleteZone) return;
    try {
      setDeletingZone(true);
      await api.deleteDeliveryZone(confirmDeleteZone.id);
      setDeliveryZones(deliveryZones.filter(z => z.id !== confirmDeleteZone.id));
      toast.success(`تم حذف منطقة "${confirmDeleteZone.name}" بنجاح`);
      setConfirmDeleteZone(null);
    } catch (err: any) {
      toast.error(err.message || 'فشل حذف منطقة التوصيل');
    } finally {
      setDeletingZone(false);
    }
  };

  // Handle Printer & Receipt Designer Settings
  const handleToggleAutoPrint = (checked: boolean) => {
    setAutoPrintState(checked);
    setAutoPrintEnabled(checked);
  };

  const handlePrinterNameChange = (val: string) => {
    setPrinterNameState(val);
    setPreferredPrinter(val);
  };

  const handleToggleSilentPrint = (checked: boolean) => {
    setSilentPrint(checked);
    setSilentPrintEnabled(checked);
  };

  const handleUpdateReceiptConfig = (patch: Partial<ReceiptConfig>) => {
    setReceiptConfig(prev => {
      const next = { ...prev, ...patch };
      saveReceiptConfig(next);
      return next;
    });
  };

  const handleSaveReceiptSettings = () => {
    saveReceiptConfig(receiptConfig);
    setReceiptSaveSuccess(true);
    toast.success('تم حفظ إعدادات وتصميم البون بنجاح 🧾');
    setTimeout(() => setReceiptSaveSuccess(false), 3000);
  };

  const handleResetReceiptDefaults = () => {
    const defaults = resetReceiptConfig();
    setReceiptConfig(defaults);
    toast.success('تمت استعادة تصميم البون الافتراضي 🔄');
  };

  const handleTestPrintReceipt = async () => {
    try {
      setTestingPrint(true);
      setPrintTestSuccess(false);
      await printTestReceipt(name || 'مطعم يونيفود', receiptConfig);
      setPrintTestSuccess(true);
      setTimeout(() => setPrintTestSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setTestingPrint(false);
    }
  };

  // Spin Wheel Configuration Helpers
  const totalWeight = wheelPrizes.reduce((sum, p) => sum + (Number(p.weight) || 0), 0);

  const handleAddPrize = () => {
    const newId = `prize_${Date.now()}`;
    const colors = ['#6366f1', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6', '#06b6d4', '#ef4444', '#14b8a6', '#f97316'];
    const randomColor = colors[wheelPrizes.length % colors.length];
    setWheelPrizes(prev => [
      ...prev,
      {
        id: newId,
        label: 'جائزة جديدة',
        type: 'COUPON',
        discountType: 'PERCENT',
        value: 10,
        minOrder: 0,
        weight: 10,
        icon: '🎁',
        color: randomColor,
      }
    ]);
  };

  const handleRemovePrize = (index: number) => {
    if (wheelPrizes.length <= 2) {
      toast.error('يجب الإبقاء على جائزتين على الأقل في عجلة الحظ');
      return;
    }
    setWheelPrizes(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdatePrize = (index: number, updates: Partial<SpinWheelPrizeItem>) => {
    setWheelPrizes(prev => prev.map((item, i) => i === index ? { ...item, ...updates } : item));
  };

  const handleAutoBalanceWeights = () => {
    if (wheelPrizes.length === 0) return;
    const equalWeight = Math.floor(100 / wheelPrizes.length);
    const remainder = 100 - (equalWeight * wheelPrizes.length);
    setWheelPrizes(prev => prev.map((item, idx) => ({
      ...item,
      weight: equalWeight + (idx === 0 ? remainder : 0)
    })));
    toast.success('تمت موازنة نسب الظهور بالتساوي ليصبح الإجمالي 100% ⚖️');
  };

  const handleResetDefaultPrizes = () => {
    setWheelPrizes(DEFAULT_SPIN_PRIZES);
    toast.success('تمت استعادة الجوائز الافتراضية');
  };

  // Handle Save Branch Details
  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsError(null);
    setDetailsSuccess(false);

    if (!name.trim()) {
      setDetailsError('اسم المطعم مطلوب ولا يمكن تركه فارغاً');
      return;
    }

    try {
      setDetailsLoading(true);
      // الحفاظ على إحداثيات GPS إن وجدت مسبقاً دون إظهارها في حقل التعديل
      const existingCoordsMatch = branch?.address?.match(/\[GPS:[0-9.-]+,[0-9.-]+\]/);
      let finalAddress = cleanAddressText(address).trim();
      if (existingCoordsMatch && finalAddress) {
        finalAddress = `${existingCoordsMatch[0]} ${finalAddress}`;
      } else if (!finalAddress && existingCoordsMatch) {
        finalAddress = existingCoordsMatch[0];
      }

      const res = await api.updateBranchDetails({
        name: name.trim(),
        phone: phone.trim() || undefined,
        address: finalAddress || undefined,
        supportPhone: supportPhone.trim() || undefined,
        recommenderEnabled,
        logoUrl: logoUrl.trim() || undefined,
        deliveryType,
        deliveryFee: parseFloat(deliveryFee) || 10,
        allowDelivery,
        allowPickup,
        freeDeliveryEnabled,
        freeDeliveryMinAmount: parseFloat(freeDeliveryMinAmount) || 0,
        freeDeliveryDays,
        freeDeliveryStartTime: freeDeliveryStartTime.trim() || null,
        freeDeliveryEndTime: freeDeliveryEndTime.trim() || null,
        freeDeliveryIncludesDeals,
        googleMapsUrl: googleMapsUrl.trim() || null,
        deliveryZoneMode,
        spinWheelEnabled,
        spinWheelCouponDays: parseInt(spinWheelCouponDays, 10) || 7,
        spinWheelPrizes: JSON.stringify(wheelPrizes),
      });

      if (res.branch) {
        setDetailsSuccess(true);
        if (onUpdateBranch) onUpdateBranch({ ...res.branch, deliveryZones });
        setTimeout(() => setDetailsSuccess(false), 3500);
      }
    } catch (err: any) {
      setDetailsError(err.message || 'فشل حفظ بيانات المطعم');
    } finally {
      setDetailsLoading(false);
    }
  };

  // Handle Save Marketing Settings (Free Delivery & Wheel of Fortune)
  const handleSaveMarketing = async (e: React.FormEvent) => {
    e.preventDefault();
    setMarketingError(null);
    setMarketingSuccess(false);

    try {
      setMarketingLoading(true);
      const existingCoordsMatch = branch?.address?.match(/\[GPS:[0-9.-]+,[0-9.-]+\]/);
      let finalAddress = cleanAddressText(address).trim();
      if (existingCoordsMatch && finalAddress) {
        finalAddress = `${existingCoordsMatch[0]} ${finalAddress}`;
      } else if (!finalAddress && existingCoordsMatch) {
        finalAddress = existingCoordsMatch[0];
      }

      const res = await api.updateBranchDetails({
        name: name.trim() || branch?.name || 'الفرع',
        phone: phone.trim() || undefined,
        address: finalAddress || undefined,
        logoUrl: logoUrl.trim() || undefined,
        deliveryType,
        deliveryFee: parseFloat(deliveryFee) || 10,
        allowDelivery,
        allowPickup,
        freeDeliveryEnabled,
        freeDeliveryMinAmount: parseFloat(freeDeliveryMinAmount) || 0,
        freeDeliveryDays,
        freeDeliveryStartTime: freeDeliveryStartTime.trim() || null,
        freeDeliveryEndTime: freeDeliveryEndTime.trim() || null,
        freeDeliveryIncludesDeals,
        googleMapsUrl: googleMapsUrl.trim() || null,
        deliveryZoneMode,
        spinWheelEnabled,
        spinWheelCouponDays: parseInt(spinWheelCouponDays, 10) || 7,
        spinWheelPrizes: JSON.stringify(wheelPrizes),
      });

      if (res.branch) {
        setMarketingSuccess(true);
        if (onUpdateBranch) onUpdateBranch({ ...res.branch, deliveryZones });
        setTimeout(() => setMarketingSuccess(false), 3500);
      }
    } catch (err: any) {
      setMarketingError(err.message || 'فشل حفظ إعدادات العروض والمكافآت');
    } finally {
      setMarketingLoading(false);
    }
  };

  // Handle Save Payment Methods
  const handleSavePaymentMethods = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    setPaymentSuccess(false);

    try {
      setPaymentLoading(true);
      const res = await api.updateBranchPaymentMethods({
        cashEnabled: true, // الدفع كاش إجباري دائم في كل المطاعم
        vodafoneCashEnabled,
        instapayEnabled,
        cardEnabled,
        requirePaymentProof: paymentProofMode === 'BEFORE_ORDER',
        paymentProofMode,
      });

      if (res.branch) {
        setPaymentSuccess(true);
        if (onUpdateBranch) onUpdateBranch(res.branch);
        setTimeout(() => setPaymentSuccess(false), 3500);
      }
    } catch (err: any) {
      setPaymentError(err.message || 'فشل تحديث طرق الدفع');
    } finally {
      setPaymentLoading(false);
    }
  };

  // Handle Save Working Hours & Scheduled Order Settings
  const handleSaveWorkingHours = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setHoursLoading(true);
      setHoursError(null);
      setHoursSuccess(false);

      await Promise.all([
        api.updateWorkingHours({ openingTime, closingTime, workingDays }),
        api.updateScheduledLeadMins(parseInt(scheduledLeadMins) || 20),
      ]);

      setHoursSuccess(true);
      if (onUpdateBranch) {
        onUpdateBranch({
          ...branch,
          openingTime,
          closingTime,
          workingDays,
          scheduledLeadMins: parseInt(scheduledLeadMins) || 20,
        });
      }
      setTimeout(() => setHoursSuccess(false), 3500);
    } catch (err: any) {
      setHoursError(err.message || 'فشل حفظ مواعيد العمل');
    } finally {
      setHoursLoading(false);
    }
  };

  // إدارة كلمة مرور وقفل إعدادات وتحكمات الفرع (Settings Password)
  const [currSettingsPassword, setCurrSettingsPassword] = useState('');
  const [newSettingsPassword, setNewSettingsPassword] = useState('');
  const [showSettingsPinText, setShowSettingsPinText] = useState(false);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securitySuccess, setSecuritySuccess] = useState<string | null>(null);
  const [securityError, setSecurityError] = useState<string | null>(null);

  const handleUpdateSettingsPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (branch?.hasSettingsPassword && !currSettingsPassword.trim()) {
      setSecurityError('يرجى إدخال كلمة المرور الحالية لتأكيد التعديل');
      return;
    }
    if (!newSettingsPassword.trim()) {
      setSecurityError('يرجى كتابة كلمة المرور الجديدة');
      return;
    }
    try {
      setSecurityLoading(true);
      setSecurityError(null);
      const res = await api.updateSettingsPassword(currSettingsPassword.trim(), newSettingsPassword.trim());
      setSecuritySuccess(res.message || 'تم تعيين كلمة مرور قفل اللوحة بنجاح 🔒');
      setCurrSettingsPassword('');
      setNewSettingsPassword('');
      if (onUpdateBranch) {
        onUpdateBranch({ ...branch, hasSettingsPassword: res.hasSettingsPassword });
      }
      setTimeout(() => setSecuritySuccess(null), 3500);
    } catch (err: any) {
      setSecurityError(err.message || 'فشل تحديث كلمة المرور');
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleRemoveSettingsPassword = async () => {
    if (branch?.hasSettingsPassword && !currSettingsPassword.trim()) {
      setSecurityError('يرجى إدخال كلمة المرور الحالية لتأكيد إزالة القفل');
      return;
    }
    if (!window.confirm('هل أنت متأكد من إلغاء كلمة المرور؟ ستصبح شاشة الإعدادات مفتوحة لأي كاشير دون رمز!')) return;
    try {
      setSecurityLoading(true);
      setSecurityError(null);
      const res = await api.updateSettingsPassword(currSettingsPassword.trim(), null);
      setSecuritySuccess(res.message || 'تم إلغاء كلمة المرور وأصبحت اللوحة مفتوحة دون رمز');
      setCurrSettingsPassword('');
      setNewSettingsPassword('');
      if (onUpdateBranch) {
        onUpdateBranch({ ...branch, hasSettingsPassword: false });
      }
      setTimeout(() => setSecuritySuccess(null), 3500);
    } catch (err: any) {
      setSecurityError(err.message || 'فشل إزالة كلمة المرور');
    } finally {
      setSecurityLoading(false);
    }
  };

  const SETTINGS_TABS: { id: SettingsTab; label: string; icon: React.ElementType; badge?: string }[] = [
    { id: 'PROFILE', label: 'بيانات الفرع والتوصيل', icon: Store },
    { id: 'PAYMENT', label: 'طرق الدفع والمحافظ', icon: CreditCard },
    { id: 'MARKETING', label: 'العروض والمكافآت', icon: Sparkles, badge: 'جديد' },
    { id: 'PRINTER', label: 'الطابعة الحرارية', icon: Printer },
    { id: 'HOURS', label: 'مواعيد العمل والبريك', icon: Clock },
    { id: 'SECURITY', label: 'الأمان وقفل اللوحة', icon: Lock, badge: branch?.hasSettingsPassword ? 'محمي 🔒' : undefined },
    { id: 'BLOCKED', label: 'العملاء المحظورين', icon: UserX, badge: blockedCustomers.length > 0 ? String(blockedCustomers.length) : undefined },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Banner Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {logoUrl && !logoError ? (
            <img 
              src={getFullImageUrl(logoUrl)} 
              alt={branch?.name} 
              onError={() => setLogoError(true)}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm shrink-0" 
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm shrink-0">
              <Store className="w-8 h-8" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900">{branch?.name}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                branch?.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {branch?.isActive ? 'نشط في المنظومة' : 'موقوف إدارياً'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>{getDisplayAddress(branch?.address, 'عنوان الفرع')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200 text-xs text-slate-600">
            <span className="text-[10px] text-slate-400 block font-bold">حالة الاستقبال:</span>
            <span className="font-black text-slate-900 text-xs">
              {branch?.operationalStatus === 'OPEN' && '🟢 مفتوح'}
              {branch?.operationalStatus === 'BUSY' && '🟡 مغلق مؤقتاً'}
              {branch?.operationalStatus === 'CLOSED' && '🔴 مغلق'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              const identifier = branch?.slug || branch?.id || '';
              const url = `${getPublicWebUrl()}/?branch=${encodeURIComponent(identifier)}`;
              navigator.clipboard.writeText(url);
              setCopiedBranchLink(true);
              setTimeout(() => setCopiedBranchLink(false), 2500);
            }}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
            title="نسخ رابط المطعم المباشر للمشاركة"
          >
            {copiedBranchLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">تم نسخ الرابط!</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 text-indigo-600" />
                <span>نسخ رابط المطعم 🔗</span>
              </>
            )}
          </button>

          {onLockSettings && (
            <button
              type="button"
              onClick={onLockSettings}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border border-amber-600/40 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              title="العودة لشاشة الطلبات وقفل لوحة التحكمات فوراً"
            >
              <Lock className="w-4 h-4" />
              <span>قفل اللوحة والعودة 🔒</span>
            </button>
          )}
        </div>
      </div>

      {/* Sticky Sub-Tabs Navigation Bar */}
      <div className="sticky top-16 md:top-[96px] z-30 bg-white/95 backdrop-blur-md rounded-3xl p-2 sm:p-2.5 border border-slate-200/90 shadow-md transition-all">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 sm:pb-0">
          {SETTINGS_TABS.map((tab) => {
            const isActive = activeSettingsTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSettingsTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-black text-xs transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-2 ring-indigo-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="whitespace-nowrap">{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <BranchDetailsAndPaymentTabs
        name={name}
        setName={setName}
        phone={phone}
        setPhone={setPhone}
        address={address}
        setAddress={setAddress}
        supportPhone={supportPhone}
        setSupportPhone={setSupportPhone}
        recommenderEnabled={recommenderEnabled}
        setRecommenderEnabled={setRecommenderEnabled}
        googleMapsUrl={googleMapsUrl}
        setGoogleMapsUrl={setGoogleMapsUrl}
        deliveryZoneMode={deliveryZoneMode}
        setDeliveryZoneMode={setDeliveryZoneMode}
        logoUrl={logoUrl}
        logoError={logoError}
        setLogoError={setLogoError}
        uploadingLogo={uploadingLogo}
        deliveryType={deliveryType}
        setDeliveryType={setDeliveryType}
        deliveryFee={deliveryFee}
        setDeliveryFee={setDeliveryFee}
        allowDelivery={allowDelivery}
        setAllowDelivery={setAllowDelivery}
        allowPickup={allowPickup}
        setAllowPickup={setAllowPickup}
        detailsLoading={detailsLoading}
        detailsSuccess={detailsSuccess}
        detailsError={detailsError}
        deliveryZones={deliveryZones}
        newZoneName={newZoneName}
        setNewZoneName={setNewZoneName}
        newZoneFee={newZoneFee}
        setNewZoneFee={setNewZoneFee}
        addingZone={addingZone}
        p={p}
        vodafoneCashEnabled={vodafoneCashEnabled}
        setVodafoneCashEnabled={setVodafoneCashEnabled}
        vodafoneCashNumber={vodafoneCashNumber}
        instapayEnabled={instapayEnabled}
        setInstapayEnabled={setInstapayEnabled}
        instapayHandle={instapayHandle}
        cardEnabled={cardEnabled}
        setCardEnabled={setCardEnabled}
        requirePaymentProof={requirePaymentProof}
        setRequirePaymentProof={setRequirePaymentProof}
        paymentProofMode={paymentProofMode}
        setPaymentProofMode={setPaymentProofMode}
        paymentLoading={paymentLoading}
        paymentSuccess={paymentSuccess}
        paymentError={paymentError}
        activeSettingsTab={activeSettingsTab}
        handleLogoUpload={handleLogoUpload}
        handleAddZone={handleAddZone}
        handleDownloadZoneTemplate={handleDownloadZoneTemplate}
        handleImportZonesExcel={handleImportZonesExcel}
        handleDeleteZone={handleDeleteZone}
        handleSaveDetails={handleSaveDetails}
        handleSavePaymentMethods={handleSavePaymentMethods}
      />
      <BranchMarketingAndPrinterTabs
        branch={branch}
        name={name}
        phone={phone}
        address={address}
        spinWheelEnabled={spinWheelEnabled}
        setSpinWheelEnabled={setSpinWheelEnabled}
        spinWheelCouponDays={spinWheelCouponDays}
        setSpinWheelCouponDays={setSpinWheelCouponDays}
        wheelPrizes={wheelPrizes}
        freeDeliveryEnabled={freeDeliveryEnabled}
        setFreeDeliveryEnabled={setFreeDeliveryEnabled}
        freeDeliveryMinAmount={freeDeliveryMinAmount}
        setFreeDeliveryMinAmount={setFreeDeliveryMinAmount}
        freeDeliveryDays={freeDeliveryDays}
        setFreeDeliveryDays={setFreeDeliveryDays}
        freeDeliveryStartTime={freeDeliveryStartTime}
        setFreeDeliveryStartTime={setFreeDeliveryStartTime}
        freeDeliveryEndTime={freeDeliveryEndTime}
        setFreeDeliveryEndTime={setFreeDeliveryEndTime}
        freeDeliveryIncludesDeals={freeDeliveryIncludesDeals}
        setFreeDeliveryIncludesDeals={setFreeDeliveryIncludesDeals}
        autoPrintEnabled={autoPrintEnabled}
        printerName={printerName}
        testingPrint={testingPrint}
        printTestSuccess={printTestSuccess}
        receiptConfig={receiptConfig}
        silentPrint={silentPrint}
        receiptSaveSuccess={receiptSaveSuccess}
        p={p}
        activeSettingsTab={activeSettingsTab}
        marketingLoading={marketingLoading}
        marketingSuccess={marketingSuccess}
        marketingError={marketingError}
        handleToggleAutoPrint={handleToggleAutoPrint}
        handlePrinterNameChange={handlePrinterNameChange}
        handleToggleSilentPrint={handleToggleSilentPrint}
        handleUpdateReceiptConfig={handleUpdateReceiptConfig}
        handleSaveReceiptSettings={handleSaveReceiptSettings}
        handleResetReceiptDefaults={handleResetReceiptDefaults}
        handleTestPrintReceipt={handleTestPrintReceipt}
        totalWeight={totalWeight}
        handleAddPrize={handleAddPrize}
        handleRemovePrize={handleRemovePrize}
        handleUpdatePrize={handleUpdatePrize}
        handleAutoBalanceWeights={handleAutoBalanceWeights}
        handleResetDefaultPrizes={handleResetDefaultPrizes}
        handleSaveMarketing={handleSaveMarketing}
      />
      <BranchHoursSecurityAndBlockedTabs
        branch={branch}
        onLockSettings={onLockSettings}
        name={name}
        phone={phone}
        p={p}
        openingTime={openingTime}
        setOpeningTime={setOpeningTime}
        closingTime={closingTime}
        setClosingTime={setClosingTime}
        workingDays={workingDays}
        setWorkingDays={setWorkingDays}
        scheduledLeadMins={scheduledLeadMins}
        setScheduledLeadMins={setScheduledLeadMins}
        hoursLoading={hoursLoading}
        hoursSuccess={hoursSuccess}
        hoursError={hoursError}
        blockedCustomers={blockedCustomers}
        loadingBlocked={loadingBlocked}
        blockedSearchQuery={blockedSearchQuery}
        setBlockedSearchQuery={setBlockedSearchQuery}
        confirmUnblockUser={confirmUnblockUser}
        setConfirmUnblockUser={setConfirmUnblockUser}
        unblockingUserId={unblockingUserId}
        activeSettingsTab={activeSettingsTab}
        fetchBlockedCustomers={fetchBlockedCustomers}
        handleExecuteUnblock={handleExecuteUnblock}
        confirmDeleteZone={confirmDeleteZone}
        setConfirmDeleteZone={setConfirmDeleteZone}
        deletingZone={deletingZone}
        handleExecuteDeleteZone={handleExecuteDeleteZone}
        handleSaveWorkingHours={handleSaveWorkingHours}
        currSettingsPassword={currSettingsPassword}
        setCurrSettingsPassword={setCurrSettingsPassword}
        newSettingsPassword={newSettingsPassword}
        setNewSettingsPassword={setNewSettingsPassword}
        showSettingsPinText={showSettingsPinText}
        setShowSettingsPinText={setShowSettingsPinText}
        securityLoading={securityLoading}
        securitySuccess={securitySuccess}
        securityError={securityError}
        handleUpdateSettingsPassword={handleUpdateSettingsPassword}
        handleRemoveSettingsPassword={handleRemoveSettingsPassword}
      />
    </div>
  );
};
