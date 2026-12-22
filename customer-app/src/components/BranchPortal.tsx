import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Store,
  ShoppingBag,
  UtensilsCrossed,
  Sliders,
  Truck,
  LogOut,
  Volume2,
  VolumeX,
  TrendingUp,
  Copy,
  Power,
  LayoutDashboard,
  Flame,
  Award,
  Users,
  Star,
  MessageSquare,
} from 'lucide-react';
import { API_BASE_URL, api, getFullImageUrl } from '../services/api';
import { BranchPortalLoginView } from './branch-portal/BranchPortalLoginView';
import { BranchOverviewTab } from './branch-portal/BranchOverviewTab';
import { BranchOrdersTab } from './branch-portal/BranchOrdersTab';
const BranchMenuAndModifiersTab = React.lazy(() => import('./branch-portal/BranchMenuAndModifiersTab').then(m => ({ default: m.BranchMenuAndModifiersTab })));
const BranchMarketingAndCrmTabs = React.lazy(() => import('./branch-portal/BranchMarketingAndCrmTabs').then(m => ({ default: m.BranchMarketingAndCrmTabs })));
const BranchSettingsAndFinanceTabs = React.lazy(() => import('./branch-portal/BranchSettingsAndFinanceTabs').then(m => ({ default: m.BranchSettingsAndFinanceTabs })));
const BranchWhatsAppTab = React.lazy(() => import('./branch-portal/BranchWhatsAppTab').then(m => ({ default: m.BranchWhatsAppTab })));
import { BranchPortalModals } from './branch-portal/BranchPortalModals';
import { BranchOrderModifyModal } from './branch-portal/BranchOrderModifyModal';

export interface BranchPortalProps {
  onLogout?: () => void;
  onClose?: () => void;
}

export const BranchPortal: React.FC<BranchPortalProps> = ({ onLogout }) => {
  // Authentication & Branch Profile State
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('branch_token') || localStorage.getItem('admin_token') || null;
  });

  const [branch, setBranch] = useState<any | null>(() => {
    try {
      const saved = localStorage.getItem('branch_info') || localStorage.getItem('admin_user');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed.branchId && !parsed.name && parsed.branchName) {
        return { ...parsed, name: parsed.branchName, logoUrl: parsed.branchLogo };
      }
      return parsed.branch || (parsed.role === 'BRANCH_MANAGER' ? parsed : null);
    } catch {
      return null;
    }
  });

  // Login Form State (When not authenticated)
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Active Navigation Tab
  type BranchPortalTab =
    | 'OVERVIEW'
    | 'ORDERS'
    | 'DEALS'
    | 'WHEEL'
    | 'CUSTOMERS'
    | 'REVIEWS'
    | 'MENU'
    | 'MODIFIERS'
    | 'DELIVERY'
    | 'SUPPORT'
    | 'WHATSAPP'
    | 'SETTINGS'
    | 'FINANCE';
  const [activeTab, setActiveTab] = useState<BranchPortalTab>('OVERVIEW');

  // Flash Deals State
  const [flashDeals, setFlashDeals] = useState<any[]>([]);
  const [loadingDeals, setLoadingDeals] = useState(false);
  const [showDealModal, setShowDealModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<any | null>(null);
  const [dealTitle, setDealTitle] = useState('');
  const [dealSubtitle, setDealSubtitle] = useState('');
  const [dealType, setDealType] = useState('COMBO');
  const [dealMenuItemId, setDealMenuItemId] = useState('');
  const [dealOriginalPrice, setDealOriginalPrice] = useState('');
  const [dealDiscountPrice, setDealDiscountPrice] = useState('');
  const [dealBadgeText, setDealBadgeText] = useState('عرض خاص 🔥');
  const [dealMaxQuantity, setDealMaxQuantity] = useState('');
  const [dealIsUnlimited, setDealIsUnlimited] = useState(true);
  const [dealExpiresAt, setDealExpiresAt] = useState('');
  const [dealImageUrl, setDealImageUrl] = useState('');
  const [savingDeal, setSavingDeal] = useState(false);

  // Spin Wheel State
  const [spinWheelEnabled, setSpinWheelEnabled] = useState(true);
  const [spinWheelCouponDays, setSpinWheelCouponDays] = useState(7);
  const [spinWheelPrizes, setSpinWheelPrizes] = useState<any[]>([]);
  const [savingWheel, setSavingWheel] = useState(false);

  // Cashback & Loyalty Settings State
  const [cashbackEnabled, setCashbackEnabled] = useState(false);
  const [cashbackPercentage, setCashbackPercentage] = useState(5.0);
  const [savingCashback, setSavingCashback] = useState(false);

  // Manager Password Change State
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // Customers State
  const [customers, setCustomers] = useState<any[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customerFilter, setCustomerFilter] = useState<'ALL' | 'BLOCKED' | 'VIP'>('ALL');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerForCrm, setSelectedCustomerForCrm] = useState<any | null>(null);
  const [crmNotes, setCrmNotes] = useState('');
  const [crmIsBlocked, setCrmIsBlocked] = useState(false);
  const [savingCrm, setSavingCrm] = useState(false);

  // Reviews State
  const [reviews, setReviews] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsSummary, setReviewsSummary] = useState<any>({
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: {},
  });

  // Data States
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersFilter, setOrdersFilter] = useState<
    'ALL' | 'PENDING' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'COMPLETED' | 'CANCELLED'
  >('PENDING');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<any | null>(null);
  const [orderActionLoading, setOrderActionLoading] = useState(false);

  // Cancellation Modal with Compensation
  const [cancellingOrder, setCancellingOrder] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState('نفاد الكمية المطلوبة');
  const [sendCompensation, setSendCompensation] = useState(false);
  const [compensationPercent, setCompensationPercent] = useState('15');

  // Assign Driver Modal
  const [assigningOrder, setAssigningOrder] = useState<any | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');

  // Propose Custom Add-on / Bill Adjustment Modal
  const [proposingAddonOrder, setProposingAddonOrder] = useState<any | null>(null);
  const [modifyingItemsOrder, setModifyingItemsOrder] = useState<any | null>(null);
  const [addonName, setAddonName] = useState('');
  const [addonPrice, setAddonPrice] = useState('');
  const [addonNote, setAddonNote] = useState('');
  const [submittingAddon, setSubmittingAddon] = useState(false);

  // Order Delivery Zone Assignment State
  const [editingZoneOrder, setEditingZoneOrder] = useState<any | null>(null);
  const [zoneAssignMode, setZoneAssignMode] = useState<'EXISTING' | 'MANUAL'>('EXISTING');
  const [selectedExistingZoneId, setSelectedExistingZoneId] = useState<string>('');
  const [manualZoneName, setManualZoneName] = useState<string>('');
  const [manualDeliveryFee, setManualDeliveryFee] = useState<string>('0');
  const [saveManualZoneToBranch, setSaveManualZoneToBranch] = useState<boolean>(false);
  const [savingOrderZone, setSavingOrderZone] = useState<boolean>(false);

  // Menu State
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryIsDeals, setNewCategoryIsDeals] = useState(false);
  const [newCategoryParentId, setNewCategoryParentId] = useState('');
  const [newCategoryImageUrl, setNewCategoryImageUrl] = useState('');
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  const [quickUploadingCategoryId, setQuickUploadingCategoryId] = useState<string | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);

  // Item Form Modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [itemIsDeal, setItemIsDeal] = useState(false);
  const [itemOriginalPrice, setItemOriginalPrice] = useState('');
  const [itemStockQuantity, setItemStockQuantity] = useState('');
  const [itemSizes, setItemSizes] = useState<{ name: string; price: number }[]>([]);
  const [savingItem, setSavingItem] = useState(false);

  // Modifiers State
  const [modifierGroups, setModifierGroups] = useState<any[]>([]);
  const [showModifierGroupModal, setShowModifierGroupModal] = useState(false);
  const [editingModifierGroup, setEditingModifierGroup] = useState<any | null>(null);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupIsRequired, setGroupIsRequired] = useState(false);
  const [groupMinSelection, setGroupMinSelection] = useState('0');
  const [groupMaxSelection, setGroupMaxSelection] = useState('1');
  const [groupOptions, setGroupOptions] = useState<{ id?: string; name: string; price: number }[]>(
    []
  );
  const [savingModifierGroup, setSavingModifierGroup] = useState(false);

  // Delivery & Drivers State
  const [deliveryZones, setDeliveryZones] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [showAddZoneModal, setShowAddZoneModal] = useState(false);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('15');
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverUsername, setNewDriverUsername] = useState('');
  const [newDriverPassword, setNewDriverPassword] = useState('');
  const [savingDriver, setSavingDriver] = useState(false);

  // Support Tickets State
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [updatingTicket, setUpdatingTicket] = useState(false);

  // Financial Stats
  const [stats, setStats] = useState<any | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Sound & Live Alert State
  const [isMuted, setIsMuted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Settings Save Feedback
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editSupportPhone, setEditSupportPhone] = useState('');
  const [editRecommenderEnabled, setEditRecommenderEnabled] = useState(true);
  const [editCuisine, setEditCuisine] = useState('');
  const [editStoreDisplayMode, setEditStoreDisplayMode] = useState<'RESTAURANT' | 'MARKET'>('RESTAURANT');
  const [editDeliveryFee, setEditDeliveryFee] = useState('10');
  const [editMinOrder, setEditMinOrder] = useState('0');
  const [editPickupEnabled, setEditPickupEnabled] = useState(true);
  const [editFreeDeliveryEnabled, setEditFreeDeliveryEnabled] = useState(false);
  const [editFreeDeliveryMinOrder, setEditFreeDeliveryMinOrder] = useState('200');
  const [editOpeningTime, setEditOpeningTime] = useState('08:00');
  const [editClosingTime, setEditClosingTime] = useState('22:00');
  const [editWorkingDays, setEditWorkingDays] = useState('SUN,MON,TUE,WED,THU,FRI,SAT');
  const [editReceiptHeader, setEditReceiptHeader] = useState('');
  const [editReceiptFooter, setEditReceiptFooter] = useState('');
  const [editCashEnabled, setEditCashEnabled] = useState(true);
  const [editVodafoneCashEnabled, setEditVodafoneCashEnabled] = useState(false);
  const [editVodafoneCashNumber, setEditVodafoneCashNumber] = useState('');
  const [editInstapayEnabled, setEditInstapayEnabled] = useState(false);
  const [editInstapayUsername, setEditInstapayUsername] = useState('');
  const [editPaymentProofMode, setEditPaymentProofMode] = useState<'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER'>('BEFORE_ORDER');

  // Play audio chime for incoming new orders
  const playSoundAlert = useCallback(() => {
    if (isMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.6);
      }
    } catch (_e) {}
  }, [isMuted]);

  // Load Branch Profile & Core Data
  const loadBranchData = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [profData, ordersData, menuData, modData, zonesData, driversData] = await Promise.all([
        api.getBranchProfile().catch(() => null),
        api.getBranchOrders().catch(() => []),
        api.getBranchMenuManagement().catch(() => ({ categories: [] })),
        api.getBranchModifierGroups().catch(() => []),
        api.getBranchDeliveryZones().catch(() => []),
        api.getBranchDrivers().catch(() => []),
      ]);

      const b = profData?.branch || (profData?.id ? profData : null);
      if (b) {
        setBranch(b);
        localStorage.setItem('branch_info', JSON.stringify(b));
        setEditName(b.name || '');
        setEditPhone(b.phone || '');
        setEditAddress(b.address || '');
        setEditSupportPhone(b.supportPhone || '');
        setEditRecommenderEnabled(b.recommenderEnabled !== false);
        setEditCuisine(b.cuisine || '');
        setEditStoreDisplayMode(b.storeDisplayMode === 'MARKET' ? 'MARKET' : 'RESTAURANT');
        setEditDeliveryFee(String(b.deliveryFee ?? 10));
        setEditMinOrder(String(b.minOrderPrice ?? 0));
        setEditPickupEnabled(b.allowPickup !== false && b.pickupEnabled !== false);
        setEditFreeDeliveryEnabled(Boolean(b.freeDeliveryEnabled));
        setEditFreeDeliveryMinOrder(String(b.freeDeliveryMinAmount ?? b.freeDeliveryMinOrder ?? 200));
        setEditOpeningTime(b.openingTime || '08:00');
        setEditClosingTime(b.closingTime || '22:00');
        setEditWorkingDays(b.workingDays || 'SUN,MON,TUE,WED,THU,FRI,SAT');
        setEditReceiptHeader(b.receiptHeader || b.name || '');
        setEditReceiptFooter(
          b.receiptFooter || 'شكراً لطلبكم من مطعمنا • نتشرف دائماً بخدمتكم'
        );

        if (b.paymentConfig) {
          setEditCashEnabled(b.paymentConfig.cashEnabled !== false);
          setEditVodafoneCashEnabled(Boolean(b.paymentConfig.vodafoneCashEnabled));
          setEditVodafoneCashNumber(b.paymentConfig.vodafoneCashNumber || '');
          setEditInstapayEnabled(Boolean(b.paymentConfig.instapayEnabled));
          setEditInstapayUsername(b.paymentConfig.instapayHandle || b.paymentConfig.instapayUsername || '');
          const cfgMode = b.paymentConfig.paymentProofMode;
          setEditPaymentProofMode(
            cfgMode === 'AFTER_ORDER' || cfgMode === 'WITH_DRIVER' || cfgMode === 'BEFORE_ORDER'
              ? cfgMode
              : b.paymentConfig.requirePaymentProof === false
              ? 'WITH_DRIVER'
              : 'BEFORE_ORDER'
          );
        }

        // إعدادات عجلة الحظ
        setSpinWheelEnabled(b.spinWheelEnabled !== false);
        setSpinWheelCouponDays(b.spinWheelCouponDays || 7);
        let parsedPrizes = [];
        try {
          if (b.spinWheelPrizes) {
            parsedPrizes =
              typeof b.spinWheelPrizes === 'string'
                ? JSON.parse(b.spinWheelPrizes)
                : b.spinWheelPrizes;
          }
        } catch (_e) {}
        if (!Array.isArray(parsedPrizes) || parsedPrizes.length === 0) {
          parsedPrizes = [
            {
              id: '1',
              label: 'خصم 10%',
              type: 'COUPON',
              value: 10,
              discountType: 'PERCENT',
              icon: '🏷️',
              color: '#f59e0b',
            },
            { id: '2', label: '10 نقاط', type: 'POINTS', value: 10, icon: '🌟', color: '#6366f1' },
            {
              id: '3',
              label: 'توصيل مجاني',
              type: 'FREE_DELIVERY',
              value: 0,
              icon: '🚚',
              color: '#06b6d4',
            },
            {
              id: '4',
              label: 'خصم 15%',
              type: 'COUPON',
              value: 15,
              discountType: 'PERCENT',
              icon: '🔥',
              color: '#10b981',
            },
            {
              id: '5',
              label: 'وجبة هدية',
              type: 'FREE_ITEM',
              value: 0,
              icon: '🍔',
              color: '#ec4899',
            },
            {
              id: '6',
              label: 'حظ أوفر',
              type: 'BETTER_LUCK',
              value: 0,
              icon: '🍀',
              color: '#8b5cf6',
            },
          ];
        }
        setSpinWheelPrizes(parsedPrizes);
        setCashbackEnabled(Boolean(b.cashbackEnabled));
        setCashbackPercentage(
          b.cashbackPercentage !== undefined && b.cashbackPercentage !== null
            ? Number(b.cashbackPercentage)
            : 5.0
        );
      }

      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setCategories(Array.isArray(menuData?.categories) ? menuData.categories : []);
      setModifierGroups(Array.isArray(modData) ? modData : []);
      setDeliveryZones(Array.isArray(zonesData) ? zonesData : []);
      setDrivers(Array.isArray(driversData) ? driversData : []);
    } catch (err: any) {
      console.error('Error loading branch portal data:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Load Financial Stats
  const loadBranchStats = useCallback(async () => {
    if (!token) return;
    try {
      setLoadingStats(true);
      const res = await api.getBranchStats();
      if (res?.stats) {
        setStats(res.stats);
      }
    } catch (_err) {
    } finally {
      setLoadingStats(false);
    }
  }, [token]);

  // Load Flash Deals
  const loadBranchFlashDeals = useCallback(async () => {
    if (!token) return;
    try {
      setLoadingDeals(true);
      const res = await api.getBranchFlashDeals();
      setFlashDeals(res?.deals || []);
    } catch (_err) {
    } finally {
      setLoadingDeals(false);
    }
  }, [token]);

  // Load Customers
  const loadBranchCustomers = useCallback(async () => {
    if (!token) return;
    try {
      setLoadingCustomers(true);
      const res = await api.getBranchCustomers();
      setCustomers(res?.customers || []);
    } catch (_err) {
    } finally {
      setLoadingCustomers(false);
    }
  }, [token]);

  // Load Reviews
  const loadBranchReviews = useCallback(async () => {
    if (!token) return;
    try {
      setLoadingReviews(true);
      const res = await api.getBranchReviews();
      setReviews(res?.reviews || []);
      setReviewsSummary({
        averageRating: res?.totalReviews > 0 ? (res?.averageRating ?? 0) : 0,
        totalReviews: res?.totalReviews ?? 0,
        ratingDistribution: res?.ratingDistribution ?? {},
      });
    } catch (_err) {
    } finally {
      setLoadingReviews(false);
    }
  }, [token]);

  // Load Support Tickets
  const loadBranchTickets = useCallback(async () => {
    if (!token) return;
    try {
      const tickets = await api.getBranchSupportTickets();
      setSupportTickets(Array.isArray(tickets) ? tickets : []);
    } catch (_e) {}
  }, [token]);

  useEffect(() => {
    if (token) {
      loadBranchData();
      loadBranchStats();
      loadBranchFlashDeals();
      loadBranchCustomers();
      loadBranchReviews();
    }
  }, [
    token,
    loadBranchData,
    loadBranchStats,
    loadBranchFlashDeals,
    loadBranchCustomers,
    loadBranchReviews,
  ]);

  useEffect(() => {
    if (activeTab === 'FINANCE' || activeTab === 'OVERVIEW') {
      loadBranchStats();
    } else if (activeTab === 'DEALS') {
      loadBranchFlashDeals();
    } else if (activeTab === 'CUSTOMERS') {
      loadBranchCustomers();
    } else if (activeTab === 'REVIEWS' || activeTab === 'SUPPORT') {
      loadBranchReviews();
      loadBranchTickets();
    }
  }, [
    activeTab,
    loadBranchStats,
    loadBranchFlashDeals,
    loadBranchCustomers,
    loadBranchReviews,
    loadBranchTickets,
  ]);

  // Setup Real-time Socket.IO Connection for Branch
  useEffect(() => {
    if (!token || !branch?.id) return;
    const socketHost = API_BASE_URL.replace('/api', '');
    const socket = io(socketHost, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('join_branch_room', branch.id);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('branch_new_order', (newOrder: any) => {
      if (!newOrder) return;
      playSoundAlert();
      setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    });

    socket.on('order_status_updated', (updatedOrder: any) => {
      if (!updatedOrder) return;
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o))
      );
    });

    socket.on('branch_review_submitted', () => {
      loadBranchReviews();
    });

    return () => {
      socket.disconnect();
    };
  }, [token, branch?.id, playSoundAlert]);

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setLoginError('الرجاء إدخال اسم المستخدم وكلمة المرور');
      return;
    }
    try {
      setLoginLoading(true);
      const res = await api.branchLogin(loginUsername.trim(), loginPassword.trim());
      if (res?.token) {
        setToken(res.token);
        localStorage.setItem('branch_token', res.token);
        if (res.branch) {
          setBranch(res.branch);
          localStorage.setItem('branch_info', JSON.stringify(res.branch));
        }
      }
    } catch (err: any) {
      setLoginError(err.message || 'فشل تسجيل الدخول، تأكد من بيانات دخول المطعم');
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    localStorage.removeItem('branch_token');
    localStorage.removeItem('branch_info');
    setToken(null);
    setBranch(null);
    if (onLogout) onLogout();
  };

  // Toggle Restaurant Open / Busy / Closed Status
  const handleToggleOperationalStatus = async (newStatus: 'OPEN' | 'BUSY' | 'CLOSED') => {
    try {
      const res = await api.updateBranchOperationalStatus(newStatus);
      if (res?.branch) {
        setBranch(res.branch);
        localStorage.setItem('branch_info', JSON.stringify(res.branch));
      }
    } catch (err: any) {
      alert(err.message || 'فشل تحديث حالة المطعم');
    }
  };

  // Copy Direct Branch Link
  const handleCopyStoreLink = () => {
    if (!branch) return;
    const key = branch.slug || branch.id;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://unifood.store';
    const directUrl = `${origin}/${key}`;
    navigator.clipboard.writeText(directUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

  // Flash Deals Handlers
  const handleOpenAddDealModal = () => {
    setEditingDeal(null);
    setDealTitle('');
    setDealSubtitle('');
    setDealType('COMBO');
    setDealMenuItemId('');
    setDealOriginalPrice('');
    setDealDiscountPrice('');
    setDealBadgeText('عرض خاص 🔥');
    setDealMaxQuantity('');
    setDealIsUnlimited(true);
    setDealImageUrl('');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 7);
    setDealExpiresAt(tomorrow.toISOString().split('T')[0]);
    setShowDealModal(true);
  };

  const handleOpenEditDealModal = (deal: any) => {
    setEditingDeal(deal);
    setDealTitle(deal.title || '');
    setDealSubtitle(deal.subtitle || '');
    setDealType(deal.dealType || 'COMBO');
    setDealMenuItemId(deal.menuItemId || '');
    setDealOriginalPrice(deal.originalPrice ? String(deal.originalPrice) : '');
    setDealDiscountPrice(deal.discountPrice ? String(deal.discountPrice) : '');
    setDealBadgeText(deal.badgeText || 'عرض خاص 🔥');
    setDealMaxQuantity(deal.maxQuantity ? String(deal.maxQuantity) : '');
    setDealIsUnlimited(deal.isUnlimited !== false);
    setDealImageUrl(deal.imageUrl || '');
    setDealExpiresAt(
      deal.expiresAt ? new Date(deal.expiresAt).toISOString().split('T')[0] : ''
    );
    setShowDealModal(true);
  };

  const handleSaveDeal = async () => {
    if (!dealTitle.trim()) {
      alert('عنوان العرض مطلوب');
      return;
    }
    try {
      setSavingDeal(true);
      const payload: any = {
        title: dealTitle.trim(),
        subtitle: dealSubtitle.trim() || null,
        dealType,
        menuItemId: dealMenuItemId || null,
        originalPrice: dealOriginalPrice ? parseFloat(dealOriginalPrice) : null,
        discountPrice: dealDiscountPrice ? parseFloat(dealDiscountPrice) : null,
        badgeText: dealBadgeText.trim() || 'عرض خاص 🔥',
        isUnlimited: dealIsUnlimited,
        maxQuantity: dealIsUnlimited ? null : parseInt(dealMaxQuantity, 10) || null,
        imageUrl: dealImageUrl.trim() || null,
        expiresAt: dealExpiresAt ? new Date(dealExpiresAt).toISOString() : undefined,
      };

      if (editingDeal) {
        await api.updateBranchFlashDeal(editingDeal.id, payload);
        alert('تم تعديل العرض بنجاح! 🎉');
      } else {
        await api.createBranchFlashDeal(payload);
        alert('تم إنشاء العرض بنجاح! 🔥');
      }
      setShowDealModal(false);
      loadBranchFlashDeals();
    } catch (err: any) {
      alert(err.message || 'فشل حفظ العرض');
    } finally {
      setSavingDeal(false);
    }
  };

  const handleToggleDeal = async (dealId: string) => {
    try {
      await api.toggleBranchFlashDeal(dealId);
      loadBranchFlashDeals();
    } catch (err: any) {
      alert(err.message || 'فشل تغيير حالة العرض');
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا العرض نهائياً؟')) return;
    try {
      await api.deleteBranchFlashDeal(dealId);
      loadBranchFlashDeals();
    } catch (err: any) {
      alert(err.message || 'فشل حذف العرض');
    }
  };

  // Spin Wheel Handler
  const handleSaveSpinWheel = async () => {
    if (!branch?.id) return;
    try {
      setSavingWheel(true);
      const res = await api.updateBranchDetails({
        name: branch.name,
        spinWheelEnabled,
        spinWheelCouponDays,
        spinWheelPrizes: JSON.stringify(spinWheelPrizes),
      });
      if (res?.branch) {
        setBranch(res.branch);
        localStorage.setItem('branch_info', JSON.stringify(res.branch));
      }
      alert('تم حفظ إعدادات وجوائز عجلة الحظ بنجاح! 🎡');
    } catch (err: any) {
      alert(err.message || 'فشل حفظ إعدادات عجلة الحظ');
    } finally {
      setSavingWheel(false);
    }
  };

  const handleOpenEditDeliveryZone = (order: any) => {
    const rawZone = String(order?.deliveryZoneName || '');
    const cleanZone = rawZone
      .replace(/^\s*\[منطقة مخصصة\]\s*/g, '')
      .replace(/\s*\[GEO:[^\]]*\]/gi, '')
      .trim();
    const hasZonesList = deliveryZones.length > 0;
    setEditingZoneOrder(order);
    setZoneAssignMode(hasZonesList ? 'EXISTING' : 'MANUAL');
    setSelectedExistingZoneId(hasZonesList ? deliveryZones[0].id : '');
    setManualZoneName(cleanZone);
    setManualDeliveryFee(String(Number(order?.deliveryFee) || 0));
    setSaveManualZoneToBranch(false);
  };

  const handleSaveOrderDeliveryZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZoneOrder) return;

    if (zoneAssignMode === 'EXISTING') {
      if (!selectedExistingZoneId) {
        alert('يرجى اختيار منطقة من قائمة مناطق الفرع');
        return;
      }
    } else {
      if (manualZoneName.trim().length < 2) {
        alert('يرجى كتابة اسم المنطقة بشكل صحيح');
        return;
      }
      const feeNum = Number(manualDeliveryFee);
      if (!Number.isFinite(feeNum) || feeNum < 0) {
        alert('يرجى إدخال قيمة صحيحة لرسوم التوصيل');
        return;
      }
    }

    try {
      setSavingOrderZone(true);
      const res: any = await api.updateBranchOrderDeliveryZone(editingZoneOrder.id, {
        mode: zoneAssignMode,
        zoneId: zoneAssignMode === 'EXISTING' ? selectedExistingZoneId : undefined,
        zoneName: zoneAssignMode === 'MANUAL' ? manualZoneName.trim() : undefined,
        deliveryFee: zoneAssignMode === 'MANUAL' ? Number(manualDeliveryFee) : undefined,
        saveToBranchZones: zoneAssignMode === 'MANUAL' ? saveManualZoneToBranch : false,
      });

      if (res?.createdZone) {
        setDeliveryZones((prev: any[]) => [...prev, res.createdZone]);
      }
      if (res?.order) {
        setOrders((prev: any[]) => prev.map((o: any) => (o.id === res.order.id ? res.order : o)));
        if (selectedOrderDetails?.id === res.order.id) {
          setSelectedOrderDetails(res.order);
        }
      }
      setEditingZoneOrder(null);
      alert('تم تحديث منطقة ورسوم التوصيل وتحديث إجمالي الطلب بنجاح! ✅');
    } catch (err: any) {
      alert(err?.message || 'فشل تحديث منطقة ورسوم التوصيل');
    } finally {
      setSavingOrderZone(false);
    }
  };

  // Customers CRM Handlers
  const handleOpenCustomerCrmModal = (customer: any) => {
    setSelectedCustomerForCrm(customer);
    setCrmNotes(customer.notes || '');
    setCrmIsBlocked(Boolean(customer.isBlocked));
  };

  const handleSaveCustomerCrm = async () => {
    if (!selectedCustomerForCrm?.userId) {
      alert('لا يمكن حظر عميل مسجل كضيف بدون حساب');
      return;
    }
    try {
      setSavingCrm(true);
      await api.updateBranchCustomerCrm(selectedCustomerForCrm.userId, {
        isBlocked: crmIsBlocked,
        restaurantNotes: crmNotes.trim(),
      });
      alert(
        crmIsBlocked
          ? 'تم حظر هذا العميل من الطلب من مطعمك 🚫'
          : 'تم تحديث ملاحظات وبيانات العميل بنجاح'
      );
      setSelectedCustomerForCrm(null);
      loadBranchCustomers();
    } catch (err: any) {
      alert(err.message || 'فشل تحديث بيانات العميل');
    } finally {
      setSavingCrm(false);
    }
  };

  const handleUnblockCustomer = async (userId: string) => {
    if (!window.confirm('هل أنت متأكد من فك الحظر عن هذا العميل والسماح له بالطلب مجدداً؟'))
      return;
    try {
      await api.unblockBranchCustomer(userId);
      alert('تم فك الحظر عن العميل بنجاح ✅');
      loadBranchCustomers();
    } catch (err: any) {
      alert(err.message || 'فشل فك الحظر');
    }
  };

  // Update Order Status
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string, extraData?: any) => {
    try {
      setOrderActionLoading(true);
      const res = await api.updateBranchOrderStatus(orderId, newStatus, extraData);
      if (res?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...res.order } : o)));
        if (selectedOrderDetails?.id === orderId) {
          setSelectedOrderDetails({ ...selectedOrderDetails, ...res.order });
        }
      }
      setCancellingOrder(null);
      setAssigningOrder(null);
    } catch (err: any) {
      alert(err.message || 'فشل تحديث حالة الطلب');
    } finally {
      setOrderActionLoading(false);
    }
  };

  // Confirm Order Cancellation with Reason & Compensation Promo
  const handleConfirmCancelOrder = async () => {
    if (!cancellingOrder) return;
    await handleUpdateOrderStatus(cancellingOrder.id, 'REJECTED', {
      cancellationReason: cancelReason,
      sendCompensation,
      compensationDiscountPercent: sendCompensation ? parseInt(compensationPercent, 10) : 0,
    });
  };

  // Confirm Driver Assignment
  const handleConfirmAssignDriver = async () => {
    if (!assigningOrder) return;
    try {
      setOrderActionLoading(true);
      const res = await api.assignBranchDriver(assigningOrder.id, selectedDriverId || null);
      if (res?.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === assigningOrder.id ? { ...o, ...res.order } : o))
        );
      }
      setAssigningOrder(null);
    } catch (err: any) {
      alert(err.message || 'فشل تعيين الكابتن');
    } finally {
      setOrderActionLoading(false);
    }
  };

  // إرسال اقتراح إضافة خاصة / تعديل الفاتورة للعميل
  const handleSendAddonProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposingAddonOrder) return;
    if (!addonName.trim()) {
      alert('يرجى كتابة اسم الإضافة أو الصنف المطلوب');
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

      alert(
        `تم إرسال اقتراح إضافة (${addonName.trim()}) بسعر ${numPrice} ج.م للعميل بنجاح! 🚀\nسيظهر للعميل إشعار فوري بخياري القبول والرفض وتعديل الفاتورة.`
      );
      setProposingAddonOrder(null);
      setAddonName('');
      setAddonPrice('');
      setAddonNote('');
      await loadBranchData();
    } catch (err: any) {
      alert(err.message || 'فشل إرسال اقتراح الإضافة للعميل');
    } finally {
      setSubmittingAddon(false);
    }
  };

  // Toggle Item In-Stock / Out-of-Stock
  const handleToggleItemStock = async (itemId: string, currentAvail: boolean) => {
    try {
      const res = await api.toggleBranchItemAvailability(itemId, !currentAvail);
      if (res?.item) {
        setCategories((prev) =>
          prev.map((cat) => ({
            ...cat,
            items: cat.items?.map((it: any) =>
              it.id === itemId ? { ...it, isAvailable: !currentAvail } : it
            ),
          }))
        );
      }
    } catch (err: any) {
      alert(err.message || 'فشل تعديل حالة توفر الصنف');
    }
  };

  // Save Item (Create or Update)
  const handleSaveItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || !itemCategoryId) {
      alert('الرجاء كتابة اسم الوجبة واختيار القسم');
      return;
    }
    try {
      setSavingItem(true);
      const payload = {
        name: itemName.trim(),
        description: itemDesc.trim(),
        basePrice: parseFloat(itemPrice) || 0,
        imageUrl: itemImageUrl.trim(),
        categoryId: itemCategoryId,
        isDeal: itemIsDeal,
        originalPrice: itemIsDeal ? parseFloat(itemOriginalPrice) || null : null,
        stockQuantity:
          editStoreDisplayMode === 'MARKET'
            ? itemStockQuantity.trim() === ''
              ? null
              : Math.max(0, Math.floor(Number(itemStockQuantity) || 0))
            : undefined,
        sizes: itemSizes.filter((s) => s.name.trim() && s.price >= 0),
      };

      if (editingItem) {
        await api.updateBranchItem(editingItem.id, payload);
      } else {
        await api.createBranchItem(payload);
      }
      setShowItemModal(false);
      setEditingItem(null);
      await loadBranchData();
    } catch (err: any) {
      alert(err.message || 'فشل حفظ الوجبة');
    } finally {
      setSavingItem(false);
    }
  };

  const handleUploadCategoryImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCategoryImage(true);
      const res = await api.uploadImage(file);
      if (res?.url) {
        setNewCategoryImageUrl(res.url);
      }
    } catch (err: any) {
      alert(err?.message || 'فشل رفع صورة القسم');
    } finally {
      setUploadingCategoryImage(false);
      e.target.value = '';
    }
  };

  const handleOpenAddCategory = (defaultParentId = '') => {
    setEditingCategory(null);
    setNewCategoryName('');
    setNewCategoryParentId(defaultParentId || '');
    setNewCategoryImageUrl('');
    setNewCategoryIsDeals(false);
    setShowAddCategoryModal(true);
  };

  const handleOpenEditCategory = (cat: any) => {
    setEditingCategory(cat);
    setNewCategoryName(cat.name || '');
    setNewCategoryParentId(cat.parentId || '');
    setNewCategoryImageUrl(cat.imageUrl || '');
    setNewCategoryIsDeals(Boolean(cat.isDealsCategory));
    setShowAddCategoryModal(true);
  };

  const handleSaveCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      alert('يرجى كتابة اسم القسم أولاً');
      return;
    }
    try {
      setSavingCategory(true);
      const extraPayload = {
        parentId: newCategoryParentId ? newCategoryParentId : null,
        imageUrl: newCategoryImageUrl.trim() ? newCategoryImageUrl.trim() : null,
      };
      if (editingCategory) {
        await api.updateBranchCategory(
          editingCategory.id,
          newCategoryName.trim(),
          editingCategory.displayOrder ?? 0,
          newCategoryIsDeals,
          extraPayload
        );
      } else {
        await api.createBranchCategory(
          newCategoryName.trim(),
          0,
          newCategoryIsDeals,
          extraPayload
        );
      }
      setShowAddCategoryModal(false);
      setEditingCategory(null);
      await loadBranchData();
    } catch (err: any) {
      alert(err?.message || 'فشل حفظ القسم');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: any) => {
    if (!window.confirm(`هل أنت متأكد من حذف قسم "${cat.name}" وكافة أصنافه؟`)) return;
    try {
      await api.deleteBranchCategory(cat.id);
      if (selectedCategoryFilter === cat.id) {
        setSelectedCategoryFilter('ALL');
      }
      await loadBranchData();
    } catch (err: any) {
      alert(err?.message || 'فشل حذف القسم');
    }
  };

  const handleQuickUploadCategoryImage = async (
    cat: any,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setQuickUploadingCategoryId(cat.id);
      const res = await api.uploadImage(file);
      if (!res?.url) throw new Error('فشل رفع صورة القسم');
      await api.updateBranchCategory(
        cat.id,
        cat.name,
        cat.displayOrder ?? 0,
        Boolean(cat.isDealsCategory),
        { imageUrl: res.url }
      );
      await loadBranchData();
    } catch (err: any) {
      alert(err?.message || 'فشل رفع صورة القسم');
    } finally {
      setQuickUploadingCategoryId(null);
      e.target.value = '';
    }
  };

  // Save Branch Profile & Payment Settings
  const handleSaveBranchSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      setProfileSaveSuccess(false);

      await Promise.all([
        api.updateBranchDetails({
          name: editName.trim(),
          phone: editPhone.trim(),
          address: editAddress.trim(),
          supportPhone: editSupportPhone.trim(),
          recommenderEnabled: editRecommenderEnabled,
          cuisine: editCuisine.trim(),
          storeDisplayMode: editStoreDisplayMode,
          deliveryFee: parseFloat(editDeliveryFee) || 0,
          minOrderPrice: parseFloat(editMinOrder) || 0,
          allowPickup: editPickupEnabled,
          pickupEnabled: editPickupEnabled,
          freeDeliveryEnabled: editFreeDeliveryEnabled,
          freeDeliveryMinAmount: parseFloat(editFreeDeliveryMinOrder) || 0,
          freeDeliveryMinOrder: parseFloat(editFreeDeliveryMinOrder) || 0,
          receiptHeader: editReceiptHeader.trim(),
          receiptFooter: editReceiptFooter.trim(),
          cashbackEnabled,
          cashbackPercentage: Number(cashbackPercentage) || 5,
        }),
        api.updateBranchWorkingHours({
          openingTime: editOpeningTime,
          closingTime: editClosingTime,
          workingDays: editWorkingDays,
        }),
        api.updateBranchPaymentMethods({
          cashEnabled: editCashEnabled,
          vodafoneCashEnabled: editVodafoneCashEnabled,
          vodafoneCashNumber: editVodafoneCashNumber.trim(),
          instapayEnabled: editInstapayEnabled,
          instapayHandle: editInstapayUsername.trim(),
          instapayUsername: editInstapayUsername.trim(),
          paymentProofMode: editPaymentProofMode,
          requirePaymentProof: editPaymentProofMode === 'BEFORE_ORDER',
        }),
      ]);

      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3500);
      await loadBranchData();
    } catch (err: any) {
      alert(err.message || 'فشل حفظ بيانات وإعدادات المطعم');
    } finally {
      setSavingProfile(false);
    }
  };

  // حفظ إعدادات الكاش باك بشكل منفصل وفوري
  const handleSaveCashback = async () => {
    if (!branch?.id) return;
    try {
      setSavingCashback(true);
      const res = await api.updateBranchDetails({
        name: branch.name,
        cashbackEnabled,
        cashbackPercentage: Number(cashbackPercentage) || 5,
      });
      if (res?.branch) {
        setBranch(res.branch);
        localStorage.setItem('branch_info', JSON.stringify(res.branch));
      }
      alert('تم تحديث إعدادات ونسبة الكاش باك للمطعم بنجاح! 💰');
    } catch (err: any) {
      alert(err.message || 'فشل حفظ إعدادات الكاش باك');
    } finally {
      setSavingCashback(false);
    }
  };

  // تغيير كلمة مرور مدير المطعم
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPass || !newPass) {
      alert('يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة');
      return;
    }
    if (newPass !== confirmPass) {
      alert('كلمة المرور الجديدة وتأكيدها غير متطابقين');
      return;
    }
    try {
      setChangingPass(true);
      await api.branchChangePassword(currentPass, newPass);
      alert('تم تغيير كلمة المرور بنجاح! يرجى استخدامها في تسجيلات الدخول القادمة.');
      setShowChangePasswordModal(false);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
    } catch (err: any) {
      alert(err.message || 'فشل تغيير كلمة المرور');
    } finally {
      setChangingPass(false);
    }
  };

  // Delete Delivery Zone
  const handleDeleteZone = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه المنطقة؟')) return;
    try {
      await api.deleteBranchDeliveryZone(id);
      setDeliveryZones((prev) => prev.filter((z) => z.id !== id));
    } catch (err: any) {
      alert(err.message || 'فشل حذف المنطقة');
    }
  };

  // If not authenticated, render Restaurant Manager Login View
  if (!token || !branch) {
    return (
      <BranchPortalLoginView
        loginError={loginError}
        loginUsername={loginUsername}
        setLoginUsername={setLoginUsername}
        loginPassword={loginPassword}
        setLoginPassword={setLoginPassword}
        loginLoading={loginLoading}
        onSubmit={handleLoginSubmit}
      />
    );
  }

  // Filtered Orders
  const pendingOrdersCount = orders.filter((o) => o.status === 'PENDING').length;
  const filteredOrders = orders.filter((o) => {
    if (ordersFilter === 'ALL') return true;
    if (ordersFilter === 'PENDING') return o.status === 'PENDING';
    if (ordersFilter === 'PREPARING')
      return o.status === 'ACCEPTED' || o.status === 'PREPARING' || o.status === 'READY';
    if (ordersFilter === 'OUT_FOR_DELIVERY') return o.status === 'OUT_FOR_DELIVERY';
    if (ordersFilter === 'COMPLETED') return o.status === 'COMPLETED';
    if (ordersFilter === 'CANCELLED') return o.status === 'CANCELLED' || o.status === 'REJECTED';
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans" dir="rtl">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
          {/* Restaurant Brand Info */}
          <div className="flex items-center gap-2.5 min-w-0">
            {branch.logoUrl ? (
              <img
                src={getFullImageUrl(branch.logoUrl)}
                alt={branch.name}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-slate-200 shrink-0 shadow-2xs"
              />
            ) : (
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black shrink-0">
                <Store className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs sm:text-base font-black text-slate-900 truncate">
                  {branch.name}
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800">
                  مدير المطعم
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span
                  className={`inline-flex items-center gap-1 ${
                    socketConnected ? 'text-emerald-600 font-bold' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      socketConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
                    }`}
                  />
                  {socketConnected ? 'متصل لحظياً' : 'غير متصل'}
                </span>
                <span>•</span>
                <span
                  className={
                    branch.isOpen !== false
                      ? 'text-emerald-700 font-bold'
                      : 'text-rose-600 font-bold'
                  }
                >
                  {branch.isOpen !== false ? 'المطعم مفتوح' : 'المطعم مغلق'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Header Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() =>
                handleToggleOperationalStatus(branch.isOpen !== false ? 'CLOSED' : 'OPEN')
              }
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                branch.isOpen !== false
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {branch.isOpen !== false ? 'متاح للطلبات' : 'مغلق حالياً'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyStoreLink}
              title="نسخ رابط تطبيق المطعم المباشر"
              className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{copiedLink ? 'تم النسخ!' : 'رابط المتجر'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? 'تفعيل صوت التنبيهات' : 'كتم صوت التنبيهات'}
              className={`p-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isMuted
                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                  : 'bg-purple-50 text-purple-700 border-purple-200'
              }`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج من لوحة المطعم"
              className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-slate-100 py-1">
          {[
            { id: 'OVERVIEW', label: 'لوحة الإدارة', icon: LayoutDashboard },
            {
              id: 'ORDERS',
              label: 'سجل الطلبات',
              icon: ShoppingBag,
              badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
            },
            {
              id: 'DEALS',
              label: 'العروض والتخفيضات',
              icon: Flame,
              badge: flashDeals.filter((d) => d.isActive).length || null,
            },
            { id: 'WHEEL', label: 'عجلة الحظ والجوائز', icon: Award },
            {
              id: 'CUSTOMERS',
              label: 'العملاء والمحظورون',
              icon: Users,
              badge:
                customers.filter((c) => c.isBlocked).length > 0
                  ? `${customers.filter((c) => c.isBlocked).length} محظور`
                  : null,
            },
            {
              id: 'REVIEWS',
              label: 'التقييمات والشكاوى',
              icon: Star,
              badge: supportTickets.filter((t) => t.status === 'OPEN').length || null,
            },
            { id: 'MENU', label: 'المنيو والأصناف', icon: UtensilsCrossed },
            { id: 'MODIFIERS', label: 'أقسام الإضافات', icon: Sliders },
            { id: 'DELIVERY', label: 'التوصيل والكباتن', icon: Truck },
            { id: 'FINANCE', label: 'التقارير والمبيعات', icon: TrendingUp },
            { id: 'WHATSAPP', label: 'الواتساب والتفعيل', icon: MessageSquare },
            { id: 'SETTINGS', label: 'بيانات وإعدادات الفرع', icon: Store },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2.5 px-3 sm:px-4 text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap border-b-2 cursor-pointer ${
                  isActive
                    ? 'border-purple-600 text-purple-700 bg-purple-50/50'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex-1 w-full pb-20 sm:pb-8">
        {activeTab === 'OVERVIEW' && (
          <BranchOverviewTab
            branch={branch}
            stats={stats}
            flashDeals={flashDeals}
            spinWheelEnabled={spinWheelEnabled}
            pendingOrdersCount={pendingOrdersCount}
            orders={orders}
            customers={customers}
            reviews={reviews}
            categories={categories}
            onToggleOperationalStatus={handleToggleOperationalStatus}
            onSelectTab={setActiveTab}
          />
        )}

        {activeTab === 'ORDERS' && (
          <BranchOrdersTab
            orders={orders}
            filteredOrders={filteredOrders}
            ordersFilter={ordersFilter}
            setOrdersFilter={setOrdersFilter}
            pendingOrdersCount={pendingOrdersCount}
            loading={loading}
            onRefresh={loadBranchData}
            onOpenProposeAddon={(order) => {
              setProposingAddonOrder(order);
              setAddonName(order.notes ? order.notes.slice(0, 45) : '');
              setAddonPrice('');
              setAddonNote('');
            }}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onOpenCancelOrder={(order) => setCancellingOrder(order)}
            onOpenAssignDriver={(order) => {
              setAssigningOrder(order);
              setSelectedDriverId(order.driverId || '');
            }}
            onSelectOrderDetails={(order) => setSelectedOrderDetails(order)}
            onOpenEditDeliveryZone={handleOpenEditDeliveryZone}
            onOpenModifyItems={(order) => setModifyingItemsOrder(order)}
          />
        )}

        <React.Suspense fallback={<div className="py-12 text-center text-xs font-bold text-slate-400">جاري تحميل القسم...</div>}>
        {(activeTab === 'MENU' || activeTab === 'MODIFIERS') && (
          <BranchMenuAndModifiersTab
            activeTab={activeTab}
            storeDisplayMode={editStoreDisplayMode}
            categories={categories}
            selectedCategoryFilter={selectedCategoryFilter}
            setSelectedCategoryFilter={setSelectedCategoryFilter}
            onOpenAddCategory={handleOpenAddCategory}
            onOpenEditCategory={handleOpenEditCategory}
            onDeleteCategory={handleDeleteCategory}
            quickUploadingCategoryId={quickUploadingCategoryId}
            onQuickUploadCategoryImage={handleQuickUploadCategoryImage}
            onOpenAddItem={() => {
              setEditingItem(null);
              setItemName('');
              setItemDesc('');
              setItemPrice('');
              setItemImageUrl('');
              setItemCategoryId(categories[0]?.id || '');
              setItemIsDeal(false);
              setItemOriginalPrice('');
              setItemStockQuantity('');
              setItemSizes([]);
              setShowItemModal(true);
            }}
            onToggleItemStock={handleToggleItemStock}
            onOpenEditItem={(item) => {
              setEditingItem(item);
              setItemName(item.name || '');
              setItemDesc(item.description || '');
              setItemPrice(String(item.basePrice ?? ''));
              setItemImageUrl(item.imageUrl || '');
              setItemCategoryId(item.categoryId || '');
              setItemIsDeal(Boolean(item.isDeal));
              setItemOriginalPrice(String(item.originalPrice ?? ''));
              setItemStockQuantity(
                item.stockQuantity !== null && item.stockQuantity !== undefined
                  ? String(item.stockQuantity)
                  : ''
              );
              setItemSizes(item.sizes || []);
              setShowItemModal(true);
            }}
            onRefreshData={loadBranchData}
            modifierGroups={modifierGroups}
            onOpenAddModifierGroup={() => {
              setEditingModifierGroup(null);
              setGroupTitle('');
              setGroupIsRequired(false);
              setGroupMinSelection('0');
              setGroupMaxSelection('1');
              setGroupOptions([{ name: '', price: 0 }]);
              setShowModifierGroupModal(true);
            }}
            onOpenEditModifierGroup={(group) => {
              setEditingModifierGroup(group);
              setGroupTitle(group.title || '');
              setGroupIsRequired(Boolean(group.isRequired));
              setGroupMinSelection(String(group.minSelection ?? 0));
              setGroupMaxSelection(String(group.maxSelection ?? 1));
              setGroupOptions(group.options || []);
              setShowModifierGroupModal(true);
            }}
          />
        )}

        {(activeTab === 'DELIVERY' ||
          activeTab === 'DEALS' ||
          activeTab === 'WHEEL' ||
          activeTab === 'CUSTOMERS' ||
          activeTab === 'REVIEWS' ||
          activeTab === 'SUPPORT') && (
          <BranchMarketingAndCrmTabs
            activeTab={activeTab}
            deliveryZones={deliveryZones}
            drivers={drivers}
            onOpenAddZone={() => setShowAddZoneModal(true)}
            onDeleteZone={handleDeleteZone}
            onOpenAddDriver={() => setShowAddDriverModal(true)}
            flashDeals={flashDeals}
            loadingDeals={loadingDeals}
            onRefreshDeals={loadBranchFlashDeals}
            onOpenAddDeal={handleOpenAddDealModal}
            onToggleDeal={handleToggleDeal}
            onOpenEditDeal={handleOpenEditDealModal}
            onDeleteDeal={handleDeleteDeal}
            spinWheelEnabled={spinWheelEnabled}
            setSpinWheelEnabled={setSpinWheelEnabled}
            spinWheelCouponDays={spinWheelCouponDays}
            setSpinWheelCouponDays={setSpinWheelCouponDays}
            spinWheelPrizes={spinWheelPrizes}
            setSpinWheelPrizes={setSpinWheelPrizes}
            savingWheel={savingWheel}
            onSaveSpinWheel={handleSaveSpinWheel}
            customers={customers}
            loadingCustomers={loadingCustomers}
            customerSearch={customerSearch}
            setCustomerSearch={setCustomerSearch}
            customerFilter={customerFilter}
            setCustomerFilter={setCustomerFilter}
            onRefreshCustomers={loadBranchCustomers}
            onOpenCustomerCrm={handleOpenCustomerCrmModal}
            onUnblockCustomer={handleUnblockCustomer}
            reviews={reviews}
            loadingReviews={loadingReviews}
            reviewsSummary={reviewsSummary}
            supportTickets={supportTickets}
            onRefreshReviewsAndTickets={() => {
              loadBranchReviews();
              loadBranchTickets();
            }}
            onSelectSupportTicket={(ticket) => {
              setSelectedTicket(ticket);
              setTicketReplyText(ticket.branchNotes || '');
            }}
          />
        )}

        {(activeTab === 'SETTINGS' || activeTab === 'FINANCE') && (
          <BranchSettingsAndFinanceTabs
            activeTab={activeTab}
            profileSaveSuccess={profileSaveSuccess}
            onSaveBranchSettings={handleSaveBranchSettings}
            editName={editName}
            setEditName={setEditName}
            editPhone={editPhone}
            setEditPhone={setEditPhone}
            editAddress={editAddress}
            setEditAddress={setEditAddress}
            editSupportPhone={editSupportPhone}
            setEditSupportPhone={setEditSupportPhone}
            editRecommenderEnabled={editRecommenderEnabled}
            setEditRecommenderEnabled={setEditRecommenderEnabled}
            editCuisine={editCuisine}
            setEditCuisine={setEditCuisine}
            editStoreDisplayMode={editStoreDisplayMode}
            setEditStoreDisplayMode={setEditStoreDisplayMode}
            editOpeningTime={editOpeningTime}
            setEditOpeningTime={setEditOpeningTime}
            editClosingTime={editClosingTime}
            setEditClosingTime={setEditClosingTime}
            editWorkingDays={editWorkingDays}
            setEditWorkingDays={setEditWorkingDays}
            editCashEnabled={editCashEnabled}
            setEditCashEnabled={setEditCashEnabled}
            editVodafoneCashEnabled={editVodafoneCashEnabled}
            setEditVodafoneCashEnabled={setEditVodafoneCashEnabled}
            editVodafoneCashNumber={editVodafoneCashNumber}
            setEditVodafoneCashNumber={setEditVodafoneCashNumber}
            editInstapayEnabled={editInstapayEnabled}
            setEditInstapayEnabled={setEditInstapayEnabled}
            editInstapayUsername={editInstapayUsername}
            setEditInstapayUsername={setEditInstapayUsername}
            editPaymentProofMode={editPaymentProofMode}
            setEditPaymentProofMode={setEditPaymentProofMode}
            editReceiptHeader={editReceiptHeader}
            setEditReceiptHeader={setEditReceiptHeader}
            editReceiptFooter={editReceiptFooter}
            setEditReceiptFooter={setEditReceiptFooter}
            cashbackEnabled={cashbackEnabled}
            setCashbackEnabled={setCashbackEnabled}
            cashbackPercentage={cashbackPercentage}
            setCashbackPercentage={setCashbackPercentage}
            savingCashback={savingCashback}
            onSaveCashback={handleSaveCashback}
            onOpenChangePassword={() => setShowChangePasswordModal(true)}
            savingProfile={savingProfile}
            stats={stats}
            loadingStats={loadingStats}
            onRefreshStats={loadBranchStats}
          />
        )}
        {activeTab === 'WHATSAPP' && (
          <BranchWhatsAppTab branchName={branch.name} />
        )}
        </React.Suspense>
      </main>

      {/* Modals Section */}
      <BranchPortalModals
        proposingAddonOrder={proposingAddonOrder}
        setProposingAddonOrder={setProposingAddonOrder}
        addonName={addonName}
        setAddonName={setAddonName}
        addonPrice={addonPrice}
        setAddonPrice={setAddonPrice}
        addonNote={addonNote}
        setAddonNote={setAddonNote}
        submittingAddon={submittingAddon}
        onSendAddonProposal={handleSendAddonProposal}
        cancellingOrder={cancellingOrder}
        setCancellingOrder={setCancellingOrder}
        cancelReason={cancelReason}
        setCancelReason={setCancelReason}
        sendCompensation={sendCompensation}
        setSendCompensation={setSendCompensation}
        compensationPercent={compensationPercent}
        setCompensationPercent={setCompensationPercent}
        orderActionLoading={orderActionLoading}
        onConfirmCancelOrder={handleConfirmCancelOrder}
        assigningOrder={assigningOrder}
        setAssigningOrder={setAssigningOrder}
        drivers={drivers}
        selectedDriverId={selectedDriverId}
        setSelectedDriverId={setSelectedDriverId}
        onConfirmAssignDriver={handleConfirmAssignDriver}
        showItemModal={showItemModal}
        setShowItemModal={setShowItemModal}
        editingItem={editingItem}
        itemName={itemName}
        setItemName={setItemName}
        itemCategoryId={itemCategoryId}
        setItemCategoryId={setItemCategoryId}
        categories={categories}
        itemPrice={itemPrice}
        setItemPrice={setItemPrice}
        itemDesc={itemDesc}
        setItemDesc={setItemDesc}
        itemImageUrl={itemImageUrl}
        setItemImageUrl={setItemImageUrl}
        itemIsDeal={itemIsDeal}
        setItemIsDeal={setItemIsDeal}
        itemOriginalPrice={itemOriginalPrice}
        setItemOriginalPrice={setItemOriginalPrice}
        itemStockQuantity={itemStockQuantity}
        setItemStockQuantity={setItemStockQuantity}
        savingItem={savingItem}
        onSaveItemSubmit={handleSaveItemSubmit}
        storeDisplayMode={editStoreDisplayMode}
        showAddCategoryModal={showAddCategoryModal}
        setShowAddCategoryModal={setShowAddCategoryModal}
        editingCategory={editingCategory}
        newCategoryName={newCategoryName}
        setNewCategoryName={setNewCategoryName}
        newCategoryParentId={newCategoryParentId}
        setNewCategoryParentId={setNewCategoryParentId}
        newCategoryImageUrl={newCategoryImageUrl}
        setNewCategoryImageUrl={setNewCategoryImageUrl}
        uploadingCategoryImage={uploadingCategoryImage}
        onUploadCategoryImage={handleUploadCategoryImage}
        newCategoryIsDeals={newCategoryIsDeals}
        setNewCategoryIsDeals={setNewCategoryIsDeals}
        savingCategory={savingCategory}
        onSaveCategorySubmit={handleSaveCategorySubmit}
        selectedOrderDetails={selectedOrderDetails}
        setSelectedOrderDetails={setSelectedOrderDetails}
        showDealModal={showDealModal}
        setShowDealModal={setShowDealModal}
        editingDeal={editingDeal}
        dealTitle={dealTitle}
        setDealTitle={setDealTitle}
        dealSubtitle={dealSubtitle}
        setDealSubtitle={setDealSubtitle}
        dealOriginalPrice={dealOriginalPrice}
        setDealOriginalPrice={setDealOriginalPrice}
        dealDiscountPrice={dealDiscountPrice}
        setDealDiscountPrice={setDealDiscountPrice}
        dealBadgeText={dealBadgeText}
        setDealBadgeText={setDealBadgeText}
        dealExpiresAt={dealExpiresAt}
        setDealExpiresAt={setDealExpiresAt}
        dealIsUnlimited={dealIsUnlimited}
        setDealIsUnlimited={setDealIsUnlimited}
        dealMaxQuantity={dealMaxQuantity}
        setDealMaxQuantity={setDealMaxQuantity}
        dealImageUrl={dealImageUrl}
        setDealImageUrl={setDealImageUrl}
        savingDeal={savingDeal}
        onSaveDeal={handleSaveDeal}
        selectedCustomerForCrm={selectedCustomerForCrm}
        setSelectedCustomerForCrm={setSelectedCustomerForCrm}
        crmIsBlocked={crmIsBlocked}
        setCrmIsBlocked={setCrmIsBlocked}
        crmNotes={crmNotes}
        setCrmNotes={setCrmNotes}
        savingCrm={savingCrm}
        onSaveCustomerCrm={handleSaveCustomerCrm}
        showChangePasswordModal={showChangePasswordModal}
        setShowChangePasswordModal={setShowChangePasswordModal}
        currentPass={currentPass}
        setCurrentPass={setCurrentPass}
        newPass={newPass}
        setNewPass={setNewPass}
        confirmPass={confirmPass}
        setConfirmPass={setConfirmPass}
        changingPass={changingPass}
        onChangePassword={handleChangePassword}
        deliveryZones={deliveryZones}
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
        onSaveOrderDeliveryZone={handleSaveOrderDeliveryZone}
      />

      <BranchOrderModifyModal
        order={modifyingItemsOrder}
        categories={categories}
        onClose={() => setModifyingItemsOrder(null)}
        onSuccess={(updatedOrder) => {
          if (updatedOrder) {
            setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
            if (selectedOrderDetails?.id === updatedOrder.id) {
              setSelectedOrderDetails(updatedOrder);
            }
          }
          loadBranchData();
        }}
      />
    </div>
  );
};
