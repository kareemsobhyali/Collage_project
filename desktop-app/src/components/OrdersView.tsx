import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, 
  CheckCircle, 
  Truck, 
  XCircle, 
  Printer, 
  Phone, 
  MapPin, 
  User, 
  DollarSign, 
  ShoppingBag, 
  BellRing, 
  AlertTriangle,
  Eye,
  Image as ImageIcon,
  X,
  Tag,
  Timer,
  ArrowUpDown,
  History,
  ChefHat,
  Flame,
  Check,
  Calendar,
  Users,
  KeyRound,
  RotateCcw,
  MessageSquare,
  ArrowRight,
  Copy,
  ExternalLink,
  Navigation,
  Gift,
  Sparkles,
  Percent
} from 'lucide-react';
import { api, getFullImageUrl } from '../services/api';
import { toast } from '../utils/toast';
import { useLockBodyScroll } from '../utils/scrollLock';
import { 
  getDisplayAddress,
  extractCoordinatesFromAddress,
  calculateDistanceMeters,
  calculateEtaMinutes,
  formatDistance,
  DEFAULT_CAMPUS_RESTAURANT_COORDS
} from '../utils/address';
import { ReceiptModal } from './ReceiptModal';
import { soundNotifier } from '../services/audioAlert';
import { getAutoPrintEnabled, getAutoPrintOnAccept, printOrderReceipt } from '../services/printer';
import { OrderDriverLiveMap } from './OrderDriverLiveMap';

import { OrderDetailedTicketView } from './orders/OrderDetailedTicketView';
import { OrdersGridAndFilterSection } from './orders/OrdersGridAndFilterSection';
import { OrdersActionModals } from './orders/OrdersActionModals';
import { OrderModifyItemsModal } from './orders/OrderModifyItemsModal';
interface OrdersViewProps {
  orders: any[];
  branchName: string;
  branch?: any;
  socket?: any;
  liveDriverLocations?: Record<string, { lat: number; lng: number; orderId?: string; timestamp: number }>;
  onRefreshOrders: () => void;
  onOptimisticOrderUpdate?: (orderId: string, patch: Record<string, any>) => void;
  initialDetailedOrder?: any | null;
  onClearDetailedOrder?: () => void;
  onDetailedOrderOpenChange?: (isOpen: boolean) => void;
  newOrderTrigger?: number;
}

// دالات مساعدة لحساب الفترات الزمنية وتنسيقها
const formatDuration = (minutes: number | null | undefined): string => {
  if (minutes === null || minutes === undefined || isNaN(minutes)) return '-';
  if (minutes < 1) return 'أقل من دقيقة';
  if (minutes < 60) return `${Math.round(minutes)} دقيقة`;
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  return `${hrs} س ${rem > 0 ? `و ${rem} د` : ''}`;
};

const formatTimeOnly = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '-';
  }
};

const getDiffMins = (start?: string | null, end?: string | null): number | null => {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (isNaN(s) || isNaN(e)) return null;
  return Math.max(0, Math.round(((e - s) / 60000) * 10) / 10);
};

const cleanDriverName = (name?: string | null): string => {
  if (!name) return 'كابتن التوصيل';
  return name.replace(/\s*\(طيار عام\)\s*/g, '').trim() || name;
};

export const OrdersView: React.FC<OrdersViewProps> = ({ 
  orders, 
  branchName, 
  branch,
  socket,
  liveDriverLocations,
  onRefreshOrders,
  onOptimisticOrderUpdate,
  initialDetailedOrder,
  onClearDetailedOrder,
  onDetailedOrderOpenChange,
  newOrderTrigger
}) => {
  const [selectedTab, setSelectedTab] = useState<string>('PENDING');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST'>('NEWEST');
  const [currentTime, setCurrentTime] = useState<number>(Date.now());
  const [expandedTimingId, setExpandedTimingId] = useState<string | null>(null);

  // Detailed Full Order Modal state
  const [detailedOrder, setDetailedOrder] = useState<any | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<boolean>(false);
  const [showDriverPicker, setShowDriverPicker] = useState<boolean>(false);
  const [trackingOrderMap, setTrackingOrderMap] = useState<any | null>(null);

  // مرجع لتسجيل وقت آخر طلب جديد تم التوجيه له، لضمان التحويل مرة واحدة فقط وعدم تكرار الإغلاق
  const lastHandledNewOrderRef = useRef<number>(0);

  // عند وصول طلب جديد فعلياً: يتم إرجاع الكاشير لشاشة الطلبات الجديدة لمرة واحدة فقط
  useEffect(() => {
    if (newOrderTrigger && newOrderTrigger > lastHandledNewOrderRef.current) {
      lastHandledNewOrderRef.current = newOrderTrigger;
      // يحدث لمرة واحدة فقط لحظة استلام طلب جديد فعلي
      setDetailedOrder(null);
      setTrackingOrderMap(null);
      setAcceptingOrder(null);
      setRejectingOrder(null);
      setSelectedTab('PENDING');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [newOrderTrigger]);

  // عند فتح تفاصيل الطلب أو خريطة التتبع، ننضم لغرفة السوكيت ونطلب موقع الطيار اللحظي
  useEffect(() => {
    const activeOrd = detailedOrder || trackingOrderMap;
    const activeDriverId = activeOrd?.driver?.id || activeOrd?.driverId;
    if (socket && activeOrd?.id) {
      socket.emit('join_order', activeOrd.id);
    }
    if (socket && activeDriverId) {
      socket.emit('get_driver_location', activeDriverId);
    }
  }, [detailedOrder?.id, trackingOrderMap?.id, socket]);

  // Return Modal state (PIN and direct confirm from cashier)
  const [returnModalOrder, setReturnModalOrder] = useState<any | null>(null);
  const [returnPin, setReturnPin] = useState<string>('');
  const [returnPinLoading, setReturnPinLoading] = useState<boolean>(false);
  const [confirmingDirectReturn, setConfirmingDirectReturn] = useState<boolean>(false);

  useEffect(() => {
    if (initialDetailedOrder) {
      setDetailedOrder(initialDetailedOrder);
    }
  }, [initialDetailedOrder]);

  useEffect(() => {
    onDetailedOrderOpenChange?.(Boolean(detailedOrder));
    if (detailedOrder) {
      window.scrollTo(0, 0);
    }
  }, [detailedOrder, onDetailedOrderOpenChange]);

  const [printingOrder, setPrintingOrder] = useState<any | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Acceptance & Prep Time Dialog
  const [acceptingOrder, setAcceptingOrder] = useState<any | null>(null);
  const [prepMinutes, setPrepMinutes] = useState<number>(15);

  // Rejection & Cancellation Dialog State with Compensation
  const [rejectingOrder, setRejectingOrder] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [compensationType, setCompensationType] = useState<'NONE' | 'COUPON' | 'POINTS'>('NONE');
  const [compensationValue, setCompensationValue] = useState<string>('15');
  const [compensationDiscountType, setCompensationDiscountType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [compensationNote, setCompensationNote] = useState<string>('');

  // Propose Custom Add-on Proposal Dialog State
  const [proposingAddonOrder, setProposingAddonOrder] = useState<any | null>(null);
  const [modifyingItemsOrder, setModifyingItemsOrder] = useState<any | null>(null);
  const [addonName, setAddonName] = useState<string>('');
  const [addonPrice, setAddonPrice] = useState<string>('');
  const [addonNote, setAddonNote] = useState<string>('');
  const [submittingAddon, setSubmittingAddon] = useState<boolean>(false);

  const handleSendAddonProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposingAddonOrder) return;
    if (!addonName.trim()) {
      alert('يرجى إدخال اسم الإضافة أو الصنف المطلوب');
      return;
    }
    const numPrice = Number(addonPrice);
    if (isNaN(numPrice) || numPrice < 0) {
      alert('يرجى تحديد سعر صحيح للإضافة (مثلاً 20 ج.م)');
      return;
    }

    try {
      setSubmittingAddon(true);
      await api.proposeOrderAddon(proposingAddonOrder.id, {
        name: addonName.trim(),
        price: numPrice,
        note: addonNote.trim() || undefined,
      });

      alert(`تم إرسال اقتراح إضافة (${addonName.trim()}) بسعر ${numPrice} ج.م للعميل بنجاح! 🚀\nسيظهر للعميل في شاشة التتبع إشعار فوري بخياري القبول والرفض وتعديل الفاتورة.`);
      setProposingAddonOrder(null);
      setAddonName('');
      setAddonPrice('');
      setAddonNote('');
      if (onRefreshOrders) await onRefreshOrders();
    } catch (err: any) {
      alert(err.message || 'فشل إرسال اقتراح الإضافة للعميل');
    } finally {
      setSubmittingAddon(false);
    }
  };

  // مزامنة الطلب المفتوح مع التحديثات اللحظية وإرجاع الكاشير فوراً لشاشة الطلبات الجديدة إذا أُلغي الطلب من العميل أو تغيرت حالته من جديد (PENDING)
  useEffect(() => {
    if (acceptingOrder) {
      const freshAccept = orders.find(o => o.id === acceptingOrder.id);
      if (!freshAccept || freshAccept.status !== 'PENDING') {
        setAcceptingOrder(null);
        setPrintingOrder((prev: any) => (prev?.id === acceptingOrder.id ? null : prev));
        setDetailedOrder(null);
        onClearDetailedOrder?.();
        onDetailedOrderOpenChange?.(false);
        setSelectedTab('PENDING');
        window.scrollTo(0, 0);
        return;
      }
    }

    if (rejectingOrder) {
      const freshReject = orders.find(o => o.id === rejectingOrder.id);
      if (!freshReject || freshReject.status === 'REJECTED' || freshReject.status === 'CANCELLED') {
        setRejectingOrder(null);
        setPrintingOrder((prev: any) => (prev?.id === rejectingOrder.id ? null : prev));
        setDetailedOrder(null);
        onClearDetailedOrder?.();
        onDetailedOrderOpenChange?.(false);
        setSelectedTab('PENDING');
        window.scrollTo(0, 0);
        return;
      }
    }

    if (detailedOrder) {
      const fresh = orders.find(o => o.id === detailedOrder.id);
      if (!fresh) {
        setPrintingOrder((prev: any) => (prev?.id === detailedOrder.id ? null : prev));
        setDetailedOrder(null);
        onClearDetailedOrder?.();
        onDetailedOrderOpenChange?.(false);
        setSelectedTab('PENDING');
        window.scrollTo(0, 0);
        return;
      }

      const wasRejectedBefore =
        detailedOrder.status === 'REJECTED' || detailedOrder.status === 'CANCELLED';
      const isRejectedNow =
        fresh.status === 'REJECTED' || fresh.status === 'CANCELLED';
      const wasPendingAndMoved =
        detailedOrder.status === 'PENDING' && fresh.status !== 'PENDING';

      if ((!wasRejectedBefore && isRejectedNow) || wasPendingAndMoved) {
        setPrintingOrder((prev: any) => (prev?.id === detailedOrder.id ? null : prev));
        setDetailedOrder(null);
        setAcceptingOrder(null);
        setRejectingOrder(null);
        setTrackingOrderMap(null);
        onClearDetailedOrder?.();
        onDetailedOrderOpenChange?.(false);
        setSelectedTab('PENDING');
        window.scrollTo(0, 0);
        return;
      }

      setDetailedOrder(fresh);
    }
  }, [orders]);

  // Payment Proof Modal
  const [viewingProofUrl, setViewingProofUrl] = useState<string | null>(null);

  // Branch Delivery Zones & Custom Zone Assignment State
  const [branchDeliveryZones, setBranchDeliveryZones] = useState<any[]>(
    Array.isArray(branch?.deliveryZones) ? branch.deliveryZones : []
  );
  const [editingZoneOrder, setEditingZoneOrder] = useState<any | null>(null);
  const [zoneAssignMode, setZoneAssignMode] = useState<'EXISTING' | 'MANUAL'>('EXISTING');
  const [selectedExistingZoneId, setSelectedExistingZoneId] = useState<string>('');
  const [manualZoneName, setManualZoneName] = useState<string>('');
  const [manualDeliveryFee, setManualDeliveryFee] = useState<string>('0');
  const [saveManualZoneToBranch, setSaveManualZoneToBranch] = useState<boolean>(false);
  const [savingOrderZone, setSavingOrderZone] = useState<boolean>(false);

  useEffect(() => {
    api.getDeliveryZones()
      .then((zones: any) => {
        if (Array.isArray(zones)) {
          setBranchDeliveryZones(zones);
        }
      })
      .catch(() => {});
  }, [branch?.id]);

  const handleOpenEditZoneModal = (order: any) => {
    const rawZone = String(order?.deliveryZoneName || '');
    const strippedZone = rawZone.replace(/^\s*\[منطقة مخصصة\]\s*/g, '').replace(/\s*\[GEO:[^\]]*\]/gi, '').trim();
    const hasZonesList = branchDeliveryZones.length > 0;
    setEditingZoneOrder(order);
    setZoneAssignMode(hasZonesList ? 'EXISTING' : 'MANUAL');
    setSelectedExistingZoneId(hasZonesList ? branchDeliveryZones[0].id : '');
    setManualZoneName(strippedZone);
    setManualDeliveryFee(String(Number(order?.deliveryFee) || 0));
    setSaveManualZoneToBranch(false);
  };

  const handleSaveOrderDeliveryZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZoneOrder) return;

    if (zoneAssignMode === 'EXISTING') {
      if (!selectedExistingZoneId) {
        toast.warning('يرجى اختيار منطقة من قائمة مناطق الفرع');
        return;
      }
    } else {
      if (manualZoneName.trim().length < 2) {
        toast.warning('يرجى كتابة اسم المنطقة بشكل صحيح');
        return;
      }
      const feeNum = Number(manualDeliveryFee);
      if (!Number.isFinite(feeNum) || feeNum < 0) {
        toast.warning('يرجى إدخال قيمة صحيحة لرسوم التوصيل');
        return;
      }
    }

    try {
      setSavingOrderZone(true);
      const res: any = await api.updateOrderDeliveryZone(editingZoneOrder.id, {
        mode: zoneAssignMode,
        zoneId: zoneAssignMode === 'EXISTING' ? selectedExistingZoneId : undefined,
        zoneName: zoneAssignMode === 'MANUAL' ? manualZoneName.trim() : undefined,
        deliveryFee: zoneAssignMode === 'MANUAL' ? Number(manualDeliveryFee) : undefined,
        saveToBranchZones: zoneAssignMode === 'MANUAL' ? saveManualZoneToBranch : false,
      });

      if (res?.createdZone) {
        setBranchDeliveryZones((prev: any[]) => [...prev, res.createdZone]);
      }
      if (res?.order) {
        if (detailedOrder?.id === editingZoneOrder.id) {
          setDetailedOrder(res.order);
        }
        onOptimisticOrderUpdate?.(editingZoneOrder.id, res.order);
      }
      toast.success('تم تحديث منطقة ورسوم التوصيل وتحديث إجمالي الطلب بنجاح ✅');
      setEditingZoneOrder(null);
      onRefreshOrders();
    } catch (err: any) {
      toast.error(err?.message || 'فشل تحديث منطقة التوصيل');
    } finally {
      setSavingOrderZone(false);
    }
  };

  // Drivers Management & Assignment State
  const [drivers, setDrivers] = useState<any[]>([]);
  const [selectedDriverMap, setSelectedDriverMap] = useState<Record<string, string>>({});
  const [assigningDriverOrderId, setAssigningDriverOrderId] = useState<string | null>(null);

  // Customer CRM (Notes & Account Block) Modal State
  const [editingCustomerCRM, setEditingCustomerCRM] = useState<{
    userId: string;
    customerName: string;
    customerPhone: string;
    restaurantNotes: string;
    isBlocked: boolean;
    orderCount: number;
  } | null>(null);
  const [crmNotesInput, setCrmNotesInput] = useState<string>('');
  const [crmBlockedInput, setCrmBlockedInput] = useState<boolean>(false);
  const [savingCRM, setSavingCRM] = useState<boolean>(false);

  // Synchronous scroll locking whenever any modal/dialog is visible
  useLockBodyScroll(
    Boolean(
      acceptingOrder ||
      rejectingOrder ||
      viewingProofUrl ||
      editingCustomerCRM ||
      printingOrder ||
      trackingOrderMap ||
      editingZoneOrder
    )
  );

  const handleOpenCustomerCRM = (order: any, orderCount: number) => {
    const userId = order.userId || order.user?.id;
    if (!userId) {
      toast.warning('هذا الطلب غير مرتبط بحساب مسجل');
      return;
    }
    const existingNotes = order.user?.restaurantNotes || '';
    const existingBlocked = Boolean(order.user?.isBlocked);
    setEditingCustomerCRM({
      userId,
      customerName: order.customerName || order.user?.name || 'عميل',
      customerPhone: order.customerPhone || order.user?.phone || '',
      restaurantNotes: existingNotes,
      isBlocked: existingBlocked,
      orderCount,
    });
    setCrmNotesInput(existingNotes);
    setCrmBlockedInput(existingBlocked);
  };

  const handleSaveCustomerCRM = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomerCRM) return;
    try {
      setSavingCRM(true);
      await api.updateCustomerCRM(editingCustomerCRM.userId, {
        restaurantNotes: crmNotesInput.trim(),
        isBlocked: crmBlockedInput,
      });
      toast.success('تم حفظ بيانات وملاحظات العميل بنجاح');
      setEditingCustomerCRM(null);
      onRefreshOrders();
    } catch (err: any) {
      toast.error(err.message || 'فشل حفظ ملاحظات أو حالة حساب العميل');
    } finally {
      setSavingCRM(false);
    }
  };

  const [acceptDriverId, setAcceptDriverId] = useState<string>('');

  const fetchDrivers = async () => {
    try {
      const data = await api.getDrivers();
      setDrivers(data || []);
    } catch (e) {}
  };

  useEffect(() => {
    fetchDrivers();
  }, [orders.length]);

  useEffect(() => {
    if (!socket) return;
    const handleDriverPresence = ({ driverId, isOnline }: { driverId: string; isOnline: boolean }) => {
      setDrivers(prev => prev.map(d => (d.id === driverId ? { ...d, isOnline } : d)));
    };
    socket.on('driver_presence_changed', handleDriverPresence);
    return () => {
      socket.off('driver_presence_changed', handleDriverPresence);
    };
  }, [socket]);

  const handleAssignDriver = async (orderId: string, driverId: string | null) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (driverId && targetOrder?.status === 'PENDING') {
      toast.warning('يجب قبول الطلب وتأكيده أولاً قبل إسناده لكابتن التوصيل (الطيار)');
      return;
    }
    if (driverId === '') {
      toast.warning('يرجى اختيار كابتن التوصيل (الطيار) من القائمة أولاً');
      return;
    }

    if (driverId && driverId !== 'AUTO') {
      const selectedDrv = drivers.find(d => d.id === driverId);
      if (selectedDrv && !selectedDrv.isOnline) {
        const confirmed = window.confirm(
          `⚠️ تنبيه: الكابتن "${cleanDriverName(selectedDrv.name)}" غير متصل حالياً (التطبيق مغلق أو لا يوجد إنترنت لديه).\n\nيفضل اختيار كابتن متصل لضمان استلام الطلب وتوصيله في أسرع وقت.\nهل أنت متأكد من رغبتك في إسناد الطلب إليه الآن؟`
        );
        if (!confirmed) {
          return;
        }
      }
    }
    try {
      setAssigningDriverOrderId(orderId);
      const res: any = await api.assignDriver(orderId, driverId || null);
      if (driverId === 'AUTO' && res?.autoAssignedDriver) {
        const cleanName = cleanDriverName(res.autoAssignedDriver.name);
        const distInfo = res.autoAssignedDriver.distanceKm !== null && res.autoAssignedDriver.distanceKm !== undefined
          ? ` (${res.autoAssignedDriver.distanceKm} كم)`
          : '';
        toast.success(`🤖 تم الإسناد التلقائي الذكي للكابتن: ${cleanName}${distInfo} بنجاح!`);
      } else {
        toast.success(driverId ? 'تم إسناد الطلب للطيار بنجاح' : 'تم إلغاء إسناد الطلب');
      }
      onRefreshOrders();
    } catch (error: any) {
      toast.error(error.message || 'فشل إسناد الطلب للطيار');
    } finally {
      setAssigningDriverOrderId(null);
    }
  };

  const handleOpenReturnModal = async (order: any) => {
    setReturnModalOrder(order);
    setReturnPin('');
    setReturnPinLoading(true);
    try {
      const res = await api.getBranchReturnPin(order.id);
      setReturnPin(res.pin);
    } catch (err: any) {
      toast.error(err.message || 'فشل استخراج رمز الاستلام');
    } finally {
      setReturnPinLoading(false);
    }
  };

  const handleConfirmDirectReturn = async () => {
    if (!returnModalOrder) return;
    try {
      setConfirmingDirectReturn(true);
      await api.confirmReturnFromDriver(returnModalOrder.id);
      toast.success('تم تأكيد استلام الوجبة من الطيار بنجاح ✅');
      setReturnModalOrder(null);
      onRefreshOrders();
    } catch (err: any) {
      toast.error(err.message || 'فشل استلام الطلب من الطيار');
    } finally {
      setConfirmingDirectReturn(false);
    }
  };

  // تحديث التوقيت الحي كل 10 ثوانٍ لحساب الفترات المنقضية بدقة
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const pendingOrders = orders.filter(o => o.status === 'PENDING');
  const scheduledOrders = orders.filter(o => o.isScheduled && o.status !== 'COMPLETED' && o.status !== 'REJECTED');
  const preparingOrders = orders.filter(o => o.status === 'PREPARING' || o.status === 'ACCEPTED');
  const readyOrders = orders.filter(o => o.status === 'READY');
  const completedOrders = orders.filter(o => o.status === 'COMPLETED');

  // إيقاف التنبيه الصوتي إذا لم يعد هناك طلبات معلقة
  if (pendingOrders.length === 0) {
    soundNotifier.stopRepeatingAlarm();
  }

  const handleUpdateStatus = async (orderId: string, newStatus: string, estimatedMinutes?: number, reason?: string) => {
    try {
      setUpdatingId(orderId);
      await api.updateOrderStatus(orderId, newStatus, estimatedMinutes, reason);
      if (newStatus !== 'PENDING') {
        soundNotifier.stopRepeatingAlarm();
      }
      if (detailedOrder && detailedOrder.id === orderId) {
        setDetailedOrder(null);
        onClearDetailedOrder?.();
        onDetailedOrderOpenChange?.(false);
        if (newStatus === 'PREPARING' || newStatus === 'ACCEPTED' || newStatus === 'REJECTED') {
          setSelectedTab('PENDING');
        }
      }
      onRefreshOrders();
    } catch (error: any) {
      toast.error(error.message || 'فشل تحديث حالة الطلب');
      onRefreshOrders();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingOrder) return;
    const orderToReject = rejectingOrder;
    const finalReason = rejectionReason.trim() || 'نفاد المكونات المطلوبة';
    const nowIso = new Date().toISOString();

    const compPayload = compensationType !== 'NONE' ? {
      type: compensationType,
      value: parseFloat(compensationValue) || 10,
      discountType: compensationDiscountType,
      note: compensationNote.trim() || undefined,
    } : undefined;

    setRejectingOrder(null);
    setAcceptingOrder(null);
    soundNotifier.stopRepeatingAlarm();
    onOptimisticOrderUpdate?.(orderToReject.id, {
      status: 'REJECTED',
      rejectionReason: finalReason,
      cancelledAt: nowIso,
    });
    setDetailedOrder(null);
    onClearDetailedOrder?.();
    onDetailedOrderOpenChange?.(false);
    setSelectedTab('PENDING');
    window.scrollTo(0, 0);

    try {
      setUpdatingId(orderToReject.id);
      await api.updateOrderStatus(orderToReject.id, 'REJECTED', undefined, finalReason, compPayload);
      toast.success(
        compPayload
          ? `تم إلغاء الطلب وإرسال التعويض للعميل بنجاح 🎁`
          : 'تم إلغاء الطلب وإشعار العميل بنجاح'
      );
      onRefreshOrders();
    } catch (error: any) {
      toast.error(error.message || 'فشل إلغاء الطلب');
      onRefreshOrders();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmAccept = async () => {
    if (!acceptingOrder) return;
    const orderToAccept = acceptingOrder;
    const minutes = prepMinutes || 15;
    const driverToAssign = acceptDriverId;
    const nowIso = new Date().toISOString();

    setAcceptingOrder(null);
    setRejectingOrder(null);

    // تحديث فوري متفائل لإزالة الطلب المقبول من قائمة الطلبات الجديدة والرجوع مباشرة لشاشة الطلبات الجديدة
    onOptimisticOrderUpdate?.(orderToAccept.id, {
      status: 'PREPARING',
      estimatedMinutes: minutes,
      acceptedAt: nowIso,
      preparingAt: nowIso,
    });
    setDetailedOrder(null);
    onClearDetailedOrder?.();
    onDetailedOrderOpenChange?.(false);
    setSelectedTab('PENDING');
    window.scrollTo(0, 0);

    // إيقاف صوت التنبيه فور قبول الطلب
    soundNotifier.stopRepeatingAlarm();

    // 1. تحديث حالة الطلب إلى قيد التحضير أولاً (قبول الطلب وتأكيده)
    await handleUpdateStatus(orderToAccept.id, 'PREPARING', minutes);

    // 2. إذا اختار المطعم طياراً فورياً أو إسناداً تلقائياً ذكياً عند القبول، يتم إسناده الآن بعد أن تم قبول الطلب
    if (driverToAssign) {
      if (driverToAssign !== 'AUTO') {
        const selectedDrv = drivers.find(d => d.id === driverToAssign);
        if (selectedDrv && !selectedDrv.isOnline) {
          const confirmed = window.confirm(
            `⚠️ تنبيه: الكابتن "${cleanDriverName(selectedDrv.name)}" غير متصل حالياً (التطبيق مغلق أو لا يوجد إنترنت لديه).\n\nيفضل اختيار كابتن متصل لضمان استلام الطلب وتوصيله في أسرع وقت.\nهل تريد المتابعة وإسناد الطلب إليه على أي حال؟`
          );
          if (!confirmed) {
            onRefreshOrders();
            return;
          }
        }
      }
      try {
        const res: any = await api.assignDriver(orderToAccept.id, driverToAssign);
        if (driverToAssign === 'AUTO' && res?.autoAssignedDriver) {
          toast.success(`🤖 تم الإسناد التلقائي الذكي للكابتن: ${cleanDriverName(res.autoAssignedDriver.name)}`);
        }
        onRefreshOrders();
      } catch (err: any) {
        console.error('Assign driver on accept error:', err);
      }
    }

    // طباعة البون تلقائياً عند قبول الطلب
    if (getAutoPrintOnAccept() || getAutoPrintEnabled()) {
      try {
        await printOrderReceipt({ ...orderToAccept, estimatedMinutes: minutes }, branchName);
      } catch (err) {
        console.error('Auto-print on accept error:', err);
      }
    }
  };

  const filteredOrders = orders.filter(order => {
    if (selectedTab === 'ALL') return true;
    if (selectedTab === 'PENDING') return order.status === 'PENDING';
    if (selectedTab === 'SCHEDULED') return order.isScheduled && order.status !== 'COMPLETED' && order.status !== 'REJECTED';
    if (selectedTab === 'PREPARING') return order.status === 'PREPARING' || order.status === 'ACCEPTED';
    if (selectedTab === 'READY') return order.status === 'READY';
    if (selectedTab === 'COMPLETED') return order.status === 'COMPLETED';
    return true;
  });

  // فرز الطلبات حسب الأحدث أو الأقدم (FIFO)
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return sortBy === 'OLDEST' ? timeA - timeB : timeB - timeA;
  });

  return (
    <div className="space-y-6">
      {detailedOrder ? (
        <OrderDetailedTicketView
          orders={orders}
          onClearDetailedOrder={onClearDetailedOrder}
          onDetailedOrderOpenChange={onDetailedOrderOpenChange}
          setSelectedTab={setSelectedTab}
          currentTime={currentTime}
          detailedOrder={detailedOrder}
          setDetailedOrder={setDetailedOrder}
          showDriverPicker={showDriverPicker}
          setShowDriverPicker={setShowDriverPicker}
          setTrackingOrderMap={setTrackingOrderMap}
          setPrintingOrder={setPrintingOrder}
          branchName={branchName}
          updatingId={updatingId}
          setAcceptingOrder={setAcceptingOrder}
          setPrepMinutes={setPrepMinutes}
          setRejectingOrder={setRejectingOrder}
          rejectionReason={rejectionReason}
          setRejectionReason={setRejectionReason}
          setCompensationType={setCompensationType}
          setCompensationValue={setCompensationValue}
          setCompensationDiscountType={setCompensationDiscountType}
          setCompensationNote={setCompensationNote}
          setProposingAddonOrder={setProposingAddonOrder}
          setAddonName={setAddonName}
          setAddonPrice={setAddonPrice}
          setAddonNote={setAddonNote}
          setViewingProofUrl={setViewingProofUrl}
          drivers={drivers}
          selectedDriverMap={selectedDriverMap}
          setSelectedDriverMap={setSelectedDriverMap}
          assigningDriverOrderId={assigningDriverOrderId}
          handleOpenCustomerCRM={handleOpenCustomerCRM}
          setAcceptDriverId={setAcceptDriverId}
          handleAssignDriver={handleAssignDriver}
          handleOpenReturnModal={handleOpenReturnModal}
          handleUpdateStatus={handleUpdateStatus}
          handleOpenEditZoneModal={handleOpenEditZoneModal}
          setModifyingItemsOrder={setModifyingItemsOrder}
        />
      ) : (
        <OrdersGridAndFilterSection
          orders={orders}
          branch={branch}
          liveDriverLocations={liveDriverLocations}
          selectedTab={selectedTab}
          setSelectedTab={setSelectedTab}
          sortBy={sortBy}
          setSortBy={setSortBy}
          setDetailedOrder={setDetailedOrder}
          setTrackingOrderMap={setTrackingOrderMap}
          setAcceptingOrder={setAcceptingOrder}
          setPrepMinutes={setPrepMinutes}
          setRejectingOrder={setRejectingOrder}
          setRejectionReason={setRejectionReason}
          setCompensationType={setCompensationType}
          setCompensationValue={setCompensationValue}
          setCompensationDiscountType={setCompensationDiscountType}
          setCompensationNote={setCompensationNote}
          setViewingProofUrl={setViewingProofUrl}
          drivers={drivers}
          setAcceptDriverId={setAcceptDriverId}
          pendingOrders={pendingOrders}
          scheduledOrders={scheduledOrders}
          preparingOrders={preparingOrders}
          readyOrders={readyOrders}
          completedOrders={completedOrders}
          sortedOrders={sortedOrders}
          handleOpenEditZoneModal={handleOpenEditZoneModal}
        />
      )}

      <OrdersActionModals
        orders={orders}
        branchName={branchName}
        branch={branch}
        socket={socket}
        liveDriverLocations={liveDriverLocations}
        trackingOrderMap={trackingOrderMap}
        setTrackingOrderMap={setTrackingOrderMap}
        returnModalOrder={returnModalOrder}
        setReturnModalOrder={setReturnModalOrder}
        returnPin={returnPin}
        returnPinLoading={returnPinLoading}
        confirmingDirectReturn={confirmingDirectReturn}
        printingOrder={printingOrder}
        setPrintingOrder={setPrintingOrder}
        updatingId={updatingId}
        acceptingOrder={acceptingOrder}
        setAcceptingOrder={setAcceptingOrder}
        prepMinutes={prepMinutes}
        setPrepMinutes={setPrepMinutes}
        rejectingOrder={rejectingOrder}
        setRejectingOrder={setRejectingOrder}
        rejectionReason={rejectionReason}
        setRejectionReason={setRejectionReason}
        compensationType={compensationType}
        setCompensationType={setCompensationType}
        compensationValue={compensationValue}
        setCompensationValue={setCompensationValue}
        compensationDiscountType={compensationDiscountType}
        setCompensationDiscountType={setCompensationDiscountType}
        compensationNote={compensationNote}
        setCompensationNote={setCompensationNote}
        proposingAddonOrder={proposingAddonOrder}
        setProposingAddonOrder={setProposingAddonOrder}
        addonName={addonName}
        setAddonName={setAddonName}
        addonPrice={addonPrice}
        setAddonPrice={setAddonPrice}
        addonNote={addonNote}
        setAddonNote={setAddonNote}
        submittingAddon={submittingAddon}
        handleSendAddonProposal={handleSendAddonProposal}
        viewingProofUrl={viewingProofUrl}
        setViewingProofUrl={setViewingProofUrl}
        drivers={drivers}
        editingCustomerCRM={editingCustomerCRM}
        setEditingCustomerCRM={setEditingCustomerCRM}
        crmNotesInput={crmNotesInput}
        setCrmNotesInput={setCrmNotesInput}
        crmBlockedInput={crmBlockedInput}
        setCrmBlockedInput={setCrmBlockedInput}
        savingCRM={savingCRM}
        handleSaveCustomerCRM={handleSaveCustomerCRM}
        acceptDriverId={acceptDriverId}
        setAcceptDriverId={setAcceptDriverId}
        handleConfirmDirectReturn={handleConfirmDirectReturn}
        handleConfirmReject={handleConfirmReject}
        handleConfirmAccept={handleConfirmAccept}
        branchDeliveryZones={branchDeliveryZones}
        editingZoneOrder={editingZoneOrder}
        setEditingZoneOrder={setEditingZoneOrder}
        zoneAssignMode={zoneAssignMode}
        setZoneAssignMode={setZoneAssignMode}
        selectedExistingZoneId={selectedExistingZoneId}
        setSelectedExistingZoneId={setSelectedExistingZoneId}
        manualZoneName={manualZoneName}
        setManualZoneName={setManualZoneName}
        manualDeliveryFee={manualDeliveryFee}
        setManualDeliveryFee={setManualDeliveryFee}
        saveManualZoneToBranch={saveManualZoneToBranch}
        setSaveManualZoneToBranch={setSaveManualZoneToBranch}
        savingOrderZone={savingOrderZone}
        handleSaveOrderDeliveryZone={handleSaveOrderDeliveryZone}
      />

      <OrderModifyItemsModal
        order={modifyingItemsOrder}
        onClose={() => setModifyingItemsOrder(null)}
        onSuccess={(updatedOrder) => {
          if (updatedOrder) {
            if (detailedOrder?.id === updatedOrder.id) {
              setDetailedOrder(updatedOrder);
            }
            onOptimisticOrderUpdate?.(updatedOrder.id, updatedOrder);
          }
          onRefreshOrders();
        }}
      />
    </div>
  );
};
