import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Phone, 
  User,
  ArrowLeft, 
  Store, 
  ArrowRight, 
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Plus, 
  Power, 
  LogOut,
  Key, 
  CreditCard, 
  Settings, 
  TrendingUp, 
  CheckCircle, 
  CheckCircle2,
  Battery,
  X, 
  Save, 
  RotateCw,
  MapPin,
  Compass,
  Trash2,
  Edit2,
  ShoppingBag,
  Users,
  DollarSign,
  Filter,
  Search,
  Clock,
  Eye,
  EyeOff,
  Check,
  Building,
  Smartphone,
  Info,
  Upload,
  UserX,
  Unlock,
  Image as ImageIcon,
  Tag,
  Timer,
  ChefHat,
  Truck,
  Share2,
  Link as LinkIcon,
  MessageSquare,
  RefreshCw,
  Gift,
  Sparkles,
  Send,
  MoreHorizontal,
  Star,
  ChevronDown,
  Award,
  ThumbsUp,
  Volume2,
  VolumeX,
  Music,
  BellRing,
  Calendar,
  FileSpreadsheet,
  Download,
  Wallet,
  Coins,
  Navigation,
  Utensils,
  Headphones,
  LifeBuoy,
  MessageCircle,
  Flame,
  Zap,
  Copy,
  ExternalLink,
  Crosshair,
  ArrowUpDown,
  Megaphone,
  FileUp
} from 'lucide-react';
import { readWorkbookSheets } from '../utils/menuExcelParser';


import { io } from 'socket.io-client';
import { API_BASE_URL, api, getFullImageUrl } from '../services/api';
import { isRunningInNativeApk, openExternalLink } from '../services/notifications';
import { Logo } from './Logo';
import { cleanAddressText, getDisplayAddress, extractCoordinatesFromAddress, formatAddressWithCoordinates, CAMPUS_LANDMARKS, setStoredRestaurantCoords, type CampusLandmark, extractZoneGeo, cleanZoneName, formatZoneWithGeo, type DirectionalCoverage, formatDistance, isCustomerWithinZoneGeo } from '../services/campusLocations';
import { LocationPickerModal } from './LocationPickerModal';
import { BulkMenuImportModal } from './BulkMenuImportModal';
import { AdminMenuReorderModal } from './AdminMenuReorderModal';
import { AdminTopBarAndTabs } from './admin/AdminTopBarAndTabs';
import { AdminLoginView } from './admin/AdminLoginView';
const AdminBranchesAndZonesTabs = React.lazy(() => import('./admin/AdminBranchesAndZonesTabs').then(m => ({ default: m.AdminBranchesAndZonesTabs })));
const AdminOrdersAndFinanceTabs = React.lazy(() => import('./admin/AdminOrdersAndFinanceTabs').then(m => ({ default: m.AdminOrdersAndFinanceTabs })));
const AdminReviewsAndOperationsTabs = React.lazy(() => import('./admin/AdminReviewsAndOperationsTabs').then(m => ({ default: m.AdminReviewsAndOperationsTabs })));
const AdminCommsTabs = React.lazy(() => import('./admin/AdminCommsTabs').then(m => ({ default: m.AdminCommsTabs })));
const AdminSettingsAndSupportTabs = React.lazy(() => import('./admin/AdminSettingsAndSupportTabs').then(m => ({ default: m.AdminSettingsAndSupportTabs })));
import { AdminMobileNav } from './admin/AdminMobileNav';
const AdminBranchModals = React.lazy(() => import('./admin/AdminBranchModals').then(m => ({ default: m.AdminBranchModals })));
const AdminOrderAndMarketingModals = React.lazy(() => import('./admin/AdminOrderAndMarketingModals').then(m => ({ default: m.AdminOrderAndMarketingModals })));
const AdminSystemAndUtilityModals = React.lazy(() => import('./admin/AdminSystemAndUtilityModals').then(m => ({ default: m.AdminSystemAndUtilityModals })));
const QUICK_ADMIN_CANCEL_REASONS = [
  'المطعم مغلق حالياً',
  'نفاد الكمية في المطعم',
  'العميل طلب إلغاء الطلب',
  'عدم توفر كابتن توصيل متاح',
  'العنوان غير مدعوم أو خارج نطاق التوصيل',
  'تأخر تحضير الطلب في المطعم',
];

const DAYS_OF_WEEK = [
  { key: 'SAT', label: 'السبت' },
  { key: 'SUN', label: 'الأحد' },
  { key: 'MON', label: 'الإثنين' },
  { key: 'TUE', label: 'الثلاثاء' },
  { key: 'WED', label: 'الأربعاء' },
  { key: 'THU', label: 'الخميس' },
  { key: 'FRI', label: 'الجمعة' },
];

export const AdminPage: React.FC = () => {
  const [adminUser, setAdminUser] = useState<any | null>(() => {
    const saved = localStorage.getItem('admin_user') || localStorage.getItem('customer_user');
    const token = localStorage.getItem('admin_token') || localStorage.getItem('customer_token');
    if (saved && token) {
      try {
        const u = JSON.parse(saved);
        if (u.role === 'SUPERADMIN') {
          localStorage.setItem('admin_token', token);
          localStorage.setItem('admin_user', saved);
          return u;
        }
      } catch (e) {}
    }
    return null;
  });

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Active Admin Tab
  const [activeTab, setActiveTab] = useState<'BRANCHES' | 'DELIVERY_ZONES' | 'ORDERS' | 'FINANCE' | 'DRIVERS' | 'REVIEWS' | 'STUDENTS' | 'ANALYTICS' | 'BANNERS' | 'PROMOS' | 'FLASH_DEALS' | 'WHATSAPP' | 'SMS_GATEWAY' | 'SETTINGS' | 'SUPPORT'>('BRANCHES');

  // SMS Gateway States
  const [smsOverview, setSmsOverview] = useState<any | null>(null);
  const [loadingSmsOverview, setLoadingSmsOverview] = useState(false);
  const [testSmsPhone, setTestSmsPhone] = useState('');
  const [testSmsMessage, setTestSmsMessage] = useState('');
  const [sendingTestSms, setSendingTestSms] = useState(false);
  const [testSmsFeedback, setTestSmsFeedback] = useState<{ success: boolean; text: string } | null>(null);
  const [savingChannelMode, setSavingChannelMode] = useState(false);
  const [regeneratingKey, setRegeneratingKey] = useState(false);
  const [copiedKeyToast, setCopiedKeyToast] = useState(false);

  // SMS Bulk Marketing Campaign States
  const [smsSubTab, setSmsSubTab] = useState<'OVERVIEW' | 'MARKETING'>('OVERVIEW');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignMessage, setCampaignMessage] = useState('');
  const [campaignInputMode, setCampaignInputMode] = useState<'EXCEL' | 'PASTE' | 'CUSTOMERS'>('EXCEL');
  const [rawPastedNumbers, setRawPastedNumbers] = useState('');
  const [uploadedExcelName, setUploadedExcelName] = useState<string | null>(null);
  const [excelNumbersList, setExcelNumbersList] = useState<string[]>([]);
  const [registeredCustomersList, setRegisteredCustomersList] = useState<{ phone: string; name: string }[]>([]);
  const [loadingRegisteredCustomers, setLoadingRegisteredCustomers] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignFeedback, setCampaignFeedback] = useState<{ success: boolean; text: string } | null>(null);
  const [cancellingCampaign, setCancellingCampaign] = useState(false);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [loadingSupportTickets, setLoadingSupportTickets] = useState(false);
  const [supportFilter, setSupportFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [updatingTicketId, setUpdatingTicketId] = useState<string | null>(null);
  const [supportWhatsappInput, setSupportWhatsappInput] = useState<string>('01016629986');
  const [savingSupportWhatsapp, setSavingSupportWhatsapp] = useState<boolean>(false);
  const [supportWhatsappSaveSuccess, setSupportWhatsappSaveSuccess] = useState<boolean>(false);
  const [whatsAppStatus, setWhatsAppStatus] = useState<any | null>(null);
  const [loadingWhatsApp, setLoadingWhatsApp] = useState(false);
  const [whatsAppAccounts, setWhatsAppAccounts] = useState<any[]>([]);
  const [showAddWhatsAppModal, setShowAddWhatsAppModal] = useState(false);
  const [editingWhatsAppAccount, setEditingWhatsAppAccount] = useState<any | null>(null);
  const [activeQrAccount, setActiveQrAccount] = useState<any | null>(null);

  // Form states for WhatsApp Account:
  const [waAccName, setWaAccName] = useState('');
  const [waAccSendOtp, setWaAccSendOtp] = useState(false);
  const [waAccSendAdminAlerts, setWaAccSendAdminAlerts] = useState(false);
  const [waAccSendCustomerOrders, setWaAccSendCustomerOrders] = useState(false);
  const [waAccBranchId, setWaAccBranchId] = useState('');
  const [waAccIsDefault, setWaAccIsDefault] = useState(false);
  const [showMobileMoreMenu, setShowMobileMoreMenu] = useState(false);
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const scrollTabs = (direction: 'left' | 'right') => {
    if (!tabsContainerRef.current) return;
    // In RTL, scrollBy direction depends on browser implementation, so we can support both
    const amount = direction === 'left' ? -260 : 260;
    tabsContainerRef.current.scrollBy({ left: amount, behavior: 'smooth' });
  };

  // System Settings & Loyalty states
  const [loyaltySettings, setLoyaltySettings] = useState<{
    enabled: boolean;
    pointsPerPound: number;
    pointsRedemptionRate: number;
    minPointsToRedeem: number;
    welcomePoints: number;
  }>({
    enabled: true,
    pointsPerPound: 1,
    pointsRedemptionRate: 0.05,
    minPointsToRedeem: 50,
    welcomePoints: 0,
  });
  const [loadingLoyaltySettings, setLoadingLoyaltySettings] = useState(false);
  const [savingLoyaltySettings, setSavingLoyaltySettings] = useState(false);
  const [loyaltySaveSuccess, setLoyaltySaveSuccess] = useState(false);

  // Customer First-Time Signup Verification Settings (Platform-wide)
  const [verificationSettings, setVerificationSettings] = useState<{ requireVerificationOnSignup: boolean }>({
    requireVerificationOnSignup: true,
  });
  const [loadingVerificationSettings, setLoadingVerificationSettings] = useState(false);
  const [savingVerificationSettings, setSavingVerificationSettings] = useState(false);
  const [verificationSaveSuccess, setVerificationSaveSuccess] = useState<string | null>(null);

  // Contact Channels Settings (Landing page "Join as Partner" section)
  const [contactSettings, setContactSettings] = useState<{
    whatsappEnabled: boolean;
    whatsappPhone: string;
    whatsappMessage: string;
    facebookEnabled: boolean;
    facebookUrl: string;
    phoneEnabled: boolean;
    phoneNumber: string;
  }>({
    whatsappEnabled: true,
    whatsappPhone: '201000000000',
    whatsappMessage: 'مرحباً، أود تسجيل مطعمي والانضمام كشريك في منصة UniFood.',
    facebookEnabled: true,
    facebookUrl: 'https://facebook.com',
    phoneEnabled: true,
    phoneNumber: '+201000000000',
  });
  const [loadingContactSettings, setLoadingContactSettings] = useState(false);
  const [savingContactSettings, setSavingContactSettings] = useState(false);
  const [contactSaveSuccess, setContactSaveSuccess] = useState(false);

  // SuperAdmin Change Password states
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(null);
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Notification Sound Customization Settings
  const [soundSettings, setSoundSettings] = useState<{
    enabled: boolean;
    soundUrl: string;
    soundName: string;
    volume: number;
  }>({
    enabled: true,
    soundUrl: '',
    soundName: 'النغمة الافتراضية للنظام (Synthetic Chime)',
    volume: 1.0,
  });
  const [loadingSoundSettings, setLoadingSoundSettings] = useState(false);
  const [savingSoundSettings, setSavingSoundSettings] = useState(false);
  const [soundSaveSuccess, setSoundSaveSuccess] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioUploadError, setAudioUploadError] = useState<string | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  // WhatsApp Alert Settings states
  const [whatsAppAlertSettings, setWhatsAppAlertSettings] = useState<{
    cancellationAlertPhones: string;
    cancellationAlertEnabled: boolean;
    unacceptedAlertPhones: string;
    unacceptedAlertEnabled: boolean;
    unacceptedDelayMinutes: number;
    driverUnacceptedAlertEnabled: boolean;
    driverUnacceptedDelayMinutes: number;
    dailyReportPhones: string;
    dailyReportEnabled: boolean;
  }>({
    cancellationAlertPhones: '',
    cancellationAlertEnabled: true,
    unacceptedAlertPhones: '',
    unacceptedAlertEnabled: true,
    unacceptedDelayMinutes: 5,
    driverUnacceptedAlertEnabled: true,
    driverUnacceptedDelayMinutes: 3,
    dailyReportPhones: '',
    dailyReportEnabled: true,
  });
  const [loadingWhatsAppAlerts, setLoadingWhatsAppAlerts] = useState(false);
  const [savingWhatsAppAlerts, setSavingWhatsAppAlerts] = useState(false);
  const [whatsAppAlertsSaveSuccess, setWhatsAppAlertsSaveSuccess] = useState(false);
  const [testingShiftReport, setTestingShiftReport] = useState(false);
  const [shiftReportTestMsg, setShiftReportTestMsg] = useState<string | null>(null);

  // Factory Reset states (حالة الصفر)
  const [showFactoryResetModal, setShowFactoryResetModal] = useState(false);
  const [factoryResetPassword, setFactoryResetPassword] = useState('');
  const [factoryResetLoading, setFactoryResetLoading] = useState(false);
  const [factoryResetError, setFactoryResetError] = useState<string | null>(null);
  const [factoryResetSuccess, setFactoryResetSuccess] = useState<string | null>(null);




  // Data states
  const [branches, setBranches] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsStats, setReviewsStats] = useState<any>({
    totalReviews: 0,
    withTextCount: 0,
    averageRating: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewBranchFilter, setReviewBranchFilter] = useState('ALL');
  const [reviewRatingFilter, setReviewRatingFilter] = useState('ALL');
  const [reviewOnlyWithText, setReviewOnlyWithText] = useState(false);
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');
  const [expandedReviewOrderId, setExpandedReviewOrderId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  // Banners & Promos Form Modals
  const [showAddBannerModal, setShowAddBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<any | null>(null);
  const [showAddPromoModal, setShowAddPromoModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState<any | null>(null);

  // Flash Deals State
  const [flashDealsList, setFlashDealsList] = useState<any[]>([]);
  const [showAddFlashDealModal, setShowAddFlashDealModal] = useState(false);
  const [editingFlashDeal, setEditingFlashDeal] = useState<any | null>(null);
  const [dealTitle, setDealTitle] = useState('');
  const [dealSubtitle, setDealSubtitle] = useState('');
  const [dealType, setDealType] = useState<'COMBO' | 'PROMO' | 'CUSTOM'>('COMBO');
  const [dealBranchId, setDealBranchId] = useState('');
  const [dealMenuItemId, setDealMenuItemId] = useState('');
  const [dealOriginalPrice, setDealOriginalPrice] = useState('');
  const [dealDiscountPrice, setDealDiscountPrice] = useState('');
  const [dealPromoCode, setDealPromoCode] = useState('');
  const [dealBadge, setDealBadge] = useState('عرض البريك 🔥');
  const [dealImageUrl, setDealImageUrl] = useState('');
  const [dealMaxQuantity, setDealMaxQuantity] = useState('30');
  const [dealExpiresAt, setDealExpiresAt] = useState('');
  const [dealIsActive, setDealIsActive] = useState(true);
  const [dealIsUnlimited, setDealIsUnlimited] = useState(false);
  const [dealMaxPerUser, setDealMaxPerUser] = useState('');
  const [dealIsRecurring, setDealIsRecurring] = useState(false);
  const [dealRecurringDays, setDealRecurringDays] = useState('ALL');
  const [dealDailyStartTime, setDealDailyStartTime] = useState('11:00');
  const [dealDailyEndTime, setDealDailyEndTime] = useState('17:00');
  const [dealBranchItems, setDealBranchItems] = useState<any[]>([]);
  const [uploadingDealImage, setUploadingDealImage] = useState(false);

  // New Banner Form
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('');
  const [newBannerBadge, setNewBannerBadge] = useState('عرض خاص ⚡');
  const [newBannerImageUrl, setNewBannerImageUrl] = useState('');
  const [newBannerLink, setNewBannerLink] = useState('');
  const [uploadingBannerImage, setUploadingBannerImage] = useState(false);

  // Edit Banner Form
  const [editBannerTitle, setEditBannerTitle] = useState('');
  const [editBannerSubtitle, setEditBannerSubtitle] = useState('');
  const [editBannerBadge, setEditBannerBadge] = useState('');
  const [editBannerImageUrl, setEditBannerImageUrl] = useState('');
  const [editBannerLink, setEditBannerLink] = useState('');
  const [editBannerActive, setEditBannerActive] = useState(true);
  const [uploadingEditBannerImage, setUploadingEditBannerImage] = useState(false);

  // New Promo Form
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [newPromoValue, setNewPromoValue] = useState('15');
  const [newPromoMinOrder, setNewPromoMinOrder] = useState('50');
  const [newPromoMaxUses, setNewPromoMaxUses] = useState('');
  const [newPromoOncePerUser, setNewPromoOncePerUser] = useState(false);
  const [newPromoAutoApply, setNewPromoAutoApply] = useState(false);
  const [newPromoShowInDeals, setNewPromoShowInDeals] = useState(true);
  const [newPromoUserMode, setNewPromoUserMode] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [newPromoAssignedUserId, setNewPromoAssignedUserId] = useState('');
  const [newPromoAssignedPhone, setNewPromoAssignedPhone] = useState('');
  const [newPromoAssignedName, setNewPromoAssignedName] = useState('');
  const [newPromoUserSearch, setNewPromoUserSearch] = useState('');
  const [newPromoScope, setNewPromoScope] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [newPromoBranchIds, setNewPromoBranchIds] = useState<string[]>([]);

  // Edit Promo Form
  const [editPromoCode, setEditPromoCode] = useState('');
  const [editPromoType, setEditPromoType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [editPromoValue, setEditPromoValue] = useState('15');
  const [editPromoMinOrder, setEditPromoMinOrder] = useState('50');
  const [editPromoMaxUses, setEditPromoMaxUses] = useState('');
  const [editPromoOncePerUser, setEditPromoOncePerUser] = useState(false);
  const [editPromoAutoApply, setEditPromoAutoApply] = useState(false);
  const [editPromoShowInDeals, setEditPromoShowInDeals] = useState(true);
  const [editPromoUserMode, setEditPromoUserMode] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [editPromoAssignedUserId, setEditPromoAssignedUserId] = useState('');
  const [editPromoAssignedPhone, setEditPromoAssignedPhone] = useState('');
  const [editPromoAssignedName, setEditPromoAssignedName] = useState('');
  const [editPromoUserSearch, setEditPromoUserSearch] = useState('');
  const [editPromoActive, setEditPromoActive] = useState(true);
  const [editPromoScope, setEditPromoScope] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [editPromoBranchIds, setEditPromoBranchIds] = useState<string[]>([]);

  // Filters & Search
  const [branchSearch, setBranchSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderBranchFilter, setOrderBranchFilter] = useState('ALL');
  const [studentSearch, setStudentSearch] = useState('');

  // Delivery Drivers Management States
  const [drivers, setDrivers] = useState<any[]>([]);
  const [driversLoading, setDriversLoading] = useState(false);
  const [driverSearch, setDriverSearch] = useState('');
  const [driverScopeFilter, setDriverScopeFilter] = useState<'ALL' | 'GENERAL' | 'SPECIFIC' | 'INACTIVE'>('ALL');
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any | null>(null);

  // Driver Form States
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverUsername, setDriverUsername] = useState('');
  const [driverPassword, setDriverPassword] = useState('');
  const [driverIsAllBranches, setDriverIsAllBranches] = useState(true);
  const [driverSelectedBranchIds, setDriverSelectedBranchIds] = useState<string[]>([]);
  const [driverIsActive, setDriverIsActive] = useState(true);
  const [savingDriver, setSavingDriver] = useState(false);
  const [driverFormError, setDriverFormError] = useState<string | null>(null);
  const [togglingDriverId, setTogglingDriverId] = useState<string | null>(null);
  const [deletingDriverId, setDeletingDriverId] = useState<string | null>(null);

  // Modals
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<any | null>(null);
  const [editingPaymentBranch, setEditingPaymentBranch] = useState<any | null>(null);
  const [editingCredentialsBranch, setEditingCredentialsBranch] = useState<any | null>(null);
  const [viewingBlockedBranch, setViewingBlockedBranch] = useState<any | null>(null);
  const [branchBlockedList, setBranchBlockedList] = useState<any[]>([]);
  const [loadingBranchBlocked, setLoadingBranchBlocked] = useState(false);
  const [unblockingBranchUserId, setUnblockingBranchUserId] = useState<string | null>(null);
  const [bulkImportBranch, setBulkImportBranch] = useState<any | null>(null);
  const [reorderMenuBranch, setReorderMenuBranch] = useState<any | null>(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<any | null>(null);
  const [adminCancellingOrder, setAdminCancellingOrder] = useState<any | null>(null);
  const [adminCancelReason, setAdminCancelReason] = useState<string>('');
  const [adminConfirmDialog, setAdminConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Finance & Shifts Accounting States
  const [financeBranchFilter, setFinanceBranchFilter] = useState<string>('ALL');
  const [financeShiftMode, setFinanceShiftMode] = useState<'SHIFT' | 'CUSTOM'>('SHIFT');
  const [financeShiftDate, setFinanceShiftDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [financeStartDate, setFinanceStartDate] = useState<string>(() => {
    const today = new Date();
    const dStr = today.toISOString().split('T')[0];
    return `${dStr}T00:00`;
  });
  const [financeEndDate, setFinanceEndDate] = useState<string>(() => {
    const today = new Date();
    const dStr = today.toISOString().split('T')[0];
    return `${dStr}T23:59`;
  });
  const [financeReportData, setFinanceReportData] = useState<any | null>(null);
  const [financeLoading, setFinanceLoading] = useState<boolean>(false);
  const [financeError, setFinanceError] = useState<string | null>(null);
  const [financeSubTab, setFinanceSubTab] = useState<'OVERVIEW' | 'SHIFTS' | 'DRIVERS' | 'ORDERS'>('OVERVIEW');
  const [selectedDriverOrdersModal, setSelectedDriverOrdersModal] = useState<any | null>(null);

  const [editingStudentWallet, setEditingStudentWallet] = useState<any | null>(null);
  const [editStudentBalance, setEditStudentBalance] = useState('0');
  const [editStudentPoints, setEditStudentPoints] = useState('0');
  const [editStudentNotes, setEditStudentNotes] = useState('');
  const [editStudentBlocked, setEditStudentBlocked] = useState(false);
  const [editStudentPassword, setEditStudentPassword] = useState('');
  const [savingStudentWallet, setSavingStudentWallet] = useState(false);

  // Custom Dark Branch Selector Modals (مظهر داكن مخصص يمنع النوافذ البيضاء الافتراضية للنظام)
  const [showOrderBranchSelectModal, setShowOrderBranchSelectModal] = useState(false);
  const [showFinanceBranchSelectModal, setShowFinanceBranchSelectModal] = useState(false);
  const [financeShowExactHours, setFinanceShowExactHours] = useState(false);

  const [showAdminExitDialog, setShowAdminExitDialog] = useState(false);

  // قفل تمرير الشاشة الخلفية تلقائياً عند فتح أي نافذة منبثقة في لوحة الإدارة (Scroll Lock)
  const isAnyAdminModalOpen = Boolean(
    showAddBranchModal ||
    editingBranch ||
    editingPaymentBranch ||
    editingCredentialsBranch ||
    editingStudentWallet ||
    selectedDriverOrdersModal ||
    showMobileMoreMenu ||
    showOrderBranchSelectModal ||
    showFinanceBranchSelectModal ||
    selectedOrderDetails ||
    adminCancellingOrder ||
    adminConfirmDialog ||
    showFactoryResetModal ||
    showAddBannerModal ||
    editingBanner ||
    showAddPromoModal ||
    editingPromo ||
    showAddFlashDealModal ||
    showAddDriverModal ||
    editingDriver ||
    reorderMenuBranch ||
    showAdminExitDialog
  );

  useEffect(() => {
    // Clear any previous documentElement lock to ensure smooth scrolling
    if (document.documentElement.style.overflow) {
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    }

    if (isAnyAdminModalOpen) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }

    return () => {
      document.body.classList.remove('modal-open');
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    };
  }, [isAnyAdminModalOpen]);

  // إدارة زر الرجوع في الهاتف للوحة الإدارة (Android Back Button Handling)
  const isHandlingAdminPopstateRef = useRef(false);
  const adminHistoryDepthRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.history.replaceState({ uniFoodAdminRoot: true }, '');
      window.history.pushState({ uniFoodAdminStep: 1 }, '');
      adminHistoryDepthRef.current = 1;
    } catch (_e) {}
  }, []);

  const adminNavCount = [
    activeTab !== 'BRANCHES',
    Boolean(showAdminExitDialog),
    Boolean(selectedOrderDetails),
    Boolean(selectedDriverOrdersModal),
    Boolean(showAddBranchModal),
    Boolean(editingBranch),
    Boolean(editingPaymentBranch),
    Boolean(editingCredentialsBranch),
    Boolean(editingStudentWallet),
    Boolean(showOrderBranchSelectModal),
    Boolean(showFinanceBranchSelectModal),
    Boolean(showMobileMoreMenu),
    Boolean(adminCancellingOrder),
    Boolean(adminConfirmDialog),
    Boolean(showFactoryResetModal),
    Boolean(showAddBannerModal),
    Boolean(editingBanner),
    Boolean(showAddPromoModal),
    Boolean(editingPromo),
    Boolean(showAddFlashDealModal),
    Boolean(showAddWhatsAppModal),
    Boolean(activeQrAccount),
    Boolean(showAddDriverModal),
    Boolean(editingDriver)
  ].filter(Boolean).length;

  const prevAdminNavCountRef = useRef(0);

  useEffect(() => {
    if (isHandlingAdminPopstateRef.current) return;
    if (adminNavCount > prevAdminNavCountRef.current) {
      try {
        window.history.pushState({ uniFoodAdminStep: adminHistoryDepthRef.current + 1 }, '');
        adminHistoryDepthRef.current += 1;
      } catch (_e) {}
    }
    prevAdminNavCountRef.current = adminNavCount;
  }, [adminNavCount]);

  useEffect(() => {
    const handleAdminPopState = () => {
      isHandlingAdminPopstateRef.current = true;
      adminHistoryDepthRef.current = Math.max(0, adminHistoryDepthRef.current - 1);

      // أولاً: إذا كانت نافذة تأكيد الخروج مفتوحة
      if (showAdminExitDialog) {
        setShowAdminExitDialog(false);
      }
      // ثانياً: إغلاق النوافذ المنبثقة
      else if (selectedOrderDetails) setSelectedOrderDetails(null);
      else if (selectedDriverOrdersModal) setSelectedDriverOrdersModal(null);
      else if (showOrderBranchSelectModal) setShowOrderBranchSelectModal(false);
      else if (showFinanceBranchSelectModal) setShowFinanceBranchSelectModal(false);
      else if (showMobileMoreMenu) setShowMobileMoreMenu(false);
      else if (editingPaymentBranch) setEditingPaymentBranch(null);
      else if (editingCredentialsBranch) setEditingCredentialsBranch(null);
      else if (editingStudentWallet) setEditingStudentWallet(null);
      else if (editingBranch) setEditingBranch(null);
      else if (showAddBranchModal) setShowAddBranchModal(false);
      else if (adminCancellingOrder) setAdminCancellingOrder(null);
      else if (adminConfirmDialog) setAdminConfirmDialog(null);
      else if (showFactoryResetModal) setShowFactoryResetModal(false);
      else if (editingBanner) setEditingBanner(null);
      else if (showAddBannerModal) setShowAddBannerModal(false);
      else if (editingPromo) setEditingPromo(null);
      else if (showAddPromoModal) setShowAddPromoModal(false);
      else if (showAddFlashDealModal) setShowAddFlashDealModal(false);
      else if (showAddWhatsAppModal) setShowAddWhatsAppModal(false);
      else if (activeQrAccount) setActiveQrAccount(null);
      else if (editingDriver) setEditingDriver(null);
      else if (showAddDriverModal) setShowAddDriverModal(false);
      // ثالثاً: إذا كان في تبويب غير الفروع -> الرجوع لتبويب الفروع الرئيسي
      else if (activeTab !== 'BRANCHES') {
        setActiveTab('BRANCHES');
      }
      // رابعاً: في الشاشة الرئيسية للإدارة -> إظهار تأكيد الخروج
      else {
        try {
          window.history.pushState({ uniFoodAdminStep: 1 }, '');
          adminHistoryDepthRef.current = 1;
        } catch (_e) {}
        setShowAdminExitDialog(true);
      }

      setTimeout(() => {
        isHandlingAdminPopstateRef.current = false;
        prevAdminNavCountRef.current = [
          activeTab !== 'BRANCHES',
          Boolean(showAdminExitDialog),
          Boolean(selectedOrderDetails),
          Boolean(selectedDriverOrdersModal),
          Boolean(showAddBranchModal),
          Boolean(editingBranch),
          Boolean(editingPaymentBranch),
          Boolean(editingCredentialsBranch),
          Boolean(editingStudentWallet),
          Boolean(showOrderBranchSelectModal),
          Boolean(showFinanceBranchSelectModal),
          Boolean(showMobileMoreMenu),
          Boolean(adminCancellingOrder),
          Boolean(adminConfirmDialog),
          Boolean(showFactoryResetModal),
          Boolean(showAddBannerModal),
          Boolean(editingBanner),
          Boolean(showAddPromoModal),
          Boolean(editingPromo),
          Boolean(showAddFlashDealModal),
          Boolean(showAddWhatsAppModal),
          Boolean(activeQrAccount),
          Boolean(showAddDriverModal),
          Boolean(editingDriver)
        ].filter(Boolean).length;
      }, 50);
    };

    window.addEventListener('popstate', handleAdminPopState);
    return () => window.removeEventListener('popstate', handleAdminPopState);
  }, [
    showAdminExitDialog,
    selectedOrderDetails,
    selectedDriverOrdersModal,
    showOrderBranchSelectModal,
    showFinanceBranchSelectModal,
    showMobileMoreMenu,
    editingPaymentBranch,
    editingCredentialsBranch,
    editingStudentWallet,
    editingBranch,
    showAddBranchModal,
    adminCancellingOrder,
    adminConfirmDialog,
    showFactoryResetModal,
    editingBanner,
    showAddBannerModal,
    editingPromo,
    showAddPromoModal,
    showAddFlashDealModal,
    showAddWhatsAppModal,
    activeQrAccount,
    editingDriver,
    showAddDriverModal,
    activeTab
  ]);

  // Add Branch Form
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newLat, setNewLat] = useState<number | null>(30.0262);
  const [newLng, setNewLng] = useState<number | null>(31.2088);
  const [detectingNewGps, setDetectingNewGps] = useState(false);
  const [locationPickerTarget, setLocationPickerTarget] = useState<'NEW_BRANCH' | 'EDIT_BRANCH' | 'BRANCH_ZONE' | 'GLOBAL_ZONE' | null>(null);
  const [newLogoUrl, setNewLogoUrl] = useState('');
  const [uploadingNewLogo, setUploadingNewLogo] = useState(false);
  const [newDeliveryFee, setNewDeliveryFee] = useState('10');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newManagerUsername, setNewManagerUsername] = useState('');
  const [newManagerPassword, setNewManagerPassword] = useState('');
  const [newSettingsPassword, setNewSettingsPassword] = useState('');
  const [newVerificationMode, setNewVerificationMode] = useState<'INHERIT' | 'ENABLED' | 'DISABLED'>('INHERIT');
  const [newStoreDisplayMode, setNewStoreDisplayMode] = useState<'RESTAURANT' | 'MARKET'>('RESTAURANT');
  const [newRecommenderEnabled, setNewRecommenderEnabled] = useState(true);
  const [newSupportPhone, setNewSupportPhone] = useState('');
  const [newSubscriptionPlan, setNewSubscriptionPlan] = useState('MONTHLY');
  const [newSubscriptionPrice, setNewSubscriptionPrice] = useState('');
  const [newCommissionRate, setNewCommissionRate] = useState('0');
  const [newSubscriptionExpiresAt, setNewSubscriptionExpiresAt] = useState('');
  const [newSubscriptionAutoSuspend, setNewSubscriptionAutoSuspend] = useState(true);
  const [newSubscriptionNotes, setNewSubscriptionNotes] = useState('');

  // Edit Branch Form
  const [editName, setEditName] = useState('');
  const [editPosUsername, setEditPosUsername] = useState('');
  const [editPosPassword, setEditPosPassword] = useState('');
  const [editManagerUsername, setEditManagerUsername] = useState('');
  const [editManagerPassword, setEditManagerPassword] = useState('');
  const [editSettingsPassword, setEditSettingsPassword] = useState('');
  const [editVerificationMode, setEditVerificationMode] = useState<'INHERIT' | 'ENABLED' | 'DISABLED'>('INHERIT');
  const [editStoreDisplayMode, setEditStoreDisplayMode] = useState<'RESTAURANT' | 'MARKET'>('RESTAURANT');
  const [editRecommenderEnabled, setEditRecommenderEnabled] = useState(true);
  const [editSupportPhone, setEditSupportPhone] = useState('');
  const [editSubscriptionPlan, setEditSubscriptionPlan] = useState('FREE');
  const [editSubscriptionPrice, setEditSubscriptionPrice] = useState('');
  const [editCommissionRate, setEditCommissionRate] = useState('0');
  const [editSubscriptionExpiresAt, setEditSubscriptionExpiresAt] = useState('');
  const [editSubscriptionAutoSuspend, setEditSubscriptionAutoSuspend] = useState(true);
  const [editSubscriptionNotes, setEditSubscriptionNotes] = useState('');
  const [editCashbackEnabled, setEditCashbackEnabled] = useState(false);
  const [editCashbackPercentage, setEditCashbackPercentage] = useState('5');
  const [editSlug, setEditSlug] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editLat, setEditLat] = useState<number | null>(30.0262);
  const [editLng, setEditLng] = useState<number | null>(31.2088);
  const [detectingEditGps, setDetectingEditGps] = useState(false);
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [uploadingEditLogo, setUploadingEditLogo] = useState(false);
  const [editDeliveryFee, setEditDeliveryFee] = useState('10');
  const [editDeliveryRadiusKm, setEditDeliveryRadiusKm] = useState('10');
  const [editDeliveryType, setEditDeliveryType] = useState<'FIXED' | 'ZONES'>('FIXED');
  const [editDeliveryZones, setEditDeliveryZones] = useState<any[]>([]);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('10');
  const [newZoneLat, setNewZoneLat] = useState<string>('');
  const [newZoneLng, setNewZoneLng] = useState<string>('');
  const [newZoneRadius, setNewZoneRadius] = useState<string>('1500');
  const [newZoneDirections, setNewZoneDirections] = useState<DirectionalCoverage | null>(null);
  const [newZoneIsDirectional, setNewZoneIsDirectional] = useState<boolean>(false);
  const [showZoneGeoSettings, setShowZoneGeoSettings] = useState<boolean>(false);
  const [zoneGpsLoading, setZoneGpsLoading] = useState<boolean>(false);
  const [editingZoneIndex, setEditingZoneIndex] = useState<number | null>(null);
  const [isZonesDropdownOpen, setIsZonesDropdownOpen] = useState<boolean>(true);
  const [zoneSearchFilter, setZoneSearchFilter] = useState<string>('');

  // Central Delivery Zones Tab State
  const [globalZoneName, setGlobalZoneName] = useState<string>('');
  const [globalZoneLat, setGlobalZoneLat] = useState<string>('');
  const [globalZoneLng, setGlobalZoneLng] = useState<string>('');
  const [globalZoneRadius, setGlobalZoneRadius] = useState<string>('1500');
  const [globalZoneDirections, setGlobalZoneDirections] = useState<DirectionalCoverage | null>(null);
  const [globalZoneIsDirectional, setGlobalZoneIsDirectional] = useState<boolean>(false);
  const [showGlobalZoneGeo, setShowGlobalZoneGeo] = useState<boolean>(false);
  const [globalZoneTargetType, setGlobalZoneTargetType] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [selectedBranchIdsForZone, setSelectedBranchIdsForZone] = useState<string[]>([]);
  const [globalDefaultFee, setGlobalDefaultFee] = useState<string>('15');
  const [branchCustomFees, setBranchCustomFees] = useState<Record<string, string>>({});
  const [savingGlobalZone, setSavingGlobalZone] = useState<boolean>(false);
  const [globalZoneSuccessMsg, setGlobalZoneSuccessMsg] = useState<string | null>(null);
  const [editingGlobalZoneKey, setEditingGlobalZoneKey] = useState<string | null>(null);
  const [globalZoneSearch, setGlobalZoneSearch] = useState<string>('');
  const [expandedMasterZoneKey, setExpandedMasterZoneKey] = useState<string | null>(null);
  const [globalZoneGpsLoading, setGlobalZoneGpsLoading] = useState<boolean>(false);

  const handleCaptureGlobalZoneGps = () => {
    if (!navigator.geolocation) {
      alert('خدمة الـ GPS غير مدعومة في متصفحك.');
      return;
    }
    setGlobalZoneGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGlobalZoneGpsLoading(false);
        setGlobalZoneLat(pos.coords.latitude.toFixed(6));
        setGlobalZoneLng(pos.coords.longitude.toFixed(6));
        setShowGlobalZoneGeo(true);
      },
      () => {
        setGlobalZoneGpsLoading(false);
        alert('تعذر التقاط الـ GPS: تأكد من تفعيل صلاحية الموقع في جهازك.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCaptureZoneGps = () => {
    if (!navigator.geolocation) {
      alert('خدمة الـ GPS غير مدعومة في متصفحك.');
      return;
    }
    setZoneGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setZoneGpsLoading(false);
        setNewZoneLat(pos.coords.latitude.toFixed(6));
        setNewZoneLng(pos.coords.longitude.toFixed(6));
      },
      () => {
        setZoneGpsLoading(false);
        alert('تعذر التقاط الـ GPS: تأكد من تفعيل صلاحية الموقع في جهازك.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };
  const [editAllowDelivery, setEditAllowDelivery] = useState(true);
  const [editAllowPickup, setEditAllowPickup] = useState(true);
  const [editOpeningTime, setEditOpeningTime] = useState('08:00');
  const [editClosingTime, setEditClosingTime] = useState('22:00');
  const [editWorkingDays, setEditWorkingDays] = useState('SUN,MON,TUE,WED,THU,FRI,SAT');
  const [editOperationalStatus, setEditOperationalStatus] = useState('OPEN');

  // Payment Form
  const [cashEnabled, setCashEnabled] = useState(true);
  const [vodafoneCashEnabled, setVodafoneCashEnabled] = useState(false);
  const [vodafoneCashNumber, setVodafoneCashNumber] = useState('');
  const [instapayEnabled, setInstapayEnabled] = useState(false);
  const [instapayHandle, setInstapayHandle] = useState('');
  const [cardEnabled, setCardEnabled] = useState(false);
  const [requirePaymentProof, setRequirePaymentProof] = useState(true);
  const [paymentProofMode, setPaymentProofMode] = useState<'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER'>('BEFORE_ORDER');

  // Credentials Form
  const [credUsername, setCredUsername] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [credPosUsername, setCredPosUsername] = useState('');
  const [credPosPassword, setCredPosPassword] = useState('');
  const [credManagerUsername, setCredManagerUsername] = useState('');
  const [credManagerPassword, setCredManagerPassword] = useState('');
  const [credSettingsPassword, setCredSettingsPassword] = useState('');

  const getAdminHeaders = () => {
    const currentToken = localStorage.getItem('admin_token') || localStorage.getItem('customer_token') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (currentToken) {
      headers['Authorization'] = `Bearer ${currentToken}`;
    }
    return headers;
  };

  // Fetch all dashboard data
  const fetchDashboardData = async () => {
    const currentToken = localStorage.getItem('admin_token') || localStorage.getItem('customer_token');
    if (!currentToken && !adminUser) return;
    try {
      setLoading(true);
      const [statsRes, branchesRes, ordersRes, studentsRes, bannersRes, promosRes, flashDealsRes, reviewsRes, driversRes, supportRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/stats`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/branches`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/orders?limit=100`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/users`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/banners`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/promo-codes`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/flash-deals`, { headers: getAdminHeaders() }).catch(() => null),
        fetch(`${API_BASE_URL}/admin/reviews`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/drivers`, { headers: getAdminHeaders() }),
        fetch(`${API_BASE_URL}/admin/support-tickets`, { headers: getAdminHeaders() }).catch(() => null),
      ]);

      if (statsRes.status === 401 || branchesRes.status === 401) {
        handleLogout();
        setLoginError('انتهت صلاحية جلسة الدخول، يرجى تسجيل الدخول مجدداً للمتابعة');
        return;
      }

      if (statsRes.ok) setStats(await statsRes.json());
      if (branchesRes.ok) setBranches(await branchesRes.json());
      if (ordersRes.ok) setOrders(await ordersRes.json());
      if (studentsRes.ok) setStudents(await studentsRes.json());
      if (bannersRes.ok) setBanners(await bannersRes.json());
      if (promosRes.ok) setPromos(await promosRes.json());
      if (flashDealsRes && flashDealsRes.ok) setFlashDealsList(await flashDealsRes.json());
      if (reviewsRes && reviewsRes.ok) {
        const revData = await reviewsRes.json();
        setReviews(revData.reviews || []);
        if (revData.stats) setReviewsStats(revData.stats);
      }
      if (driversRes && driversRes.ok) {
        setDrivers(await driversRes.json());
      }
      if (supportRes && supportRes.ok) {
        const supData = await supportRes.json();
        setSupportTickets(supData.tickets || []);
      }
    } catch (err) {
      console.error('Fetch dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupportTickets = async () => {
    try {
      setLoadingSupportTickets(true);
      const [res, settingsRes] = await Promise.all([
        api.getAdminSupportTickets().catch(() => null),
        api.getAdminSupportSettings().catch(() => null),
      ]);
      if (res && res.tickets) {
        setSupportTickets(res.tickets);
      }
      if (settingsRes && settingsRes.whatsappPhone) {
        setSupportWhatsappInput(settingsRes.whatsappPhone);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSupportTickets(false);
    }
  };

  const handleSaveSupportWhatsapp = async () => {
    if (!supportWhatsappInput.trim()) {
      alert('يرجى إدخال رقم هاتف الواتساب');
      return;
    }
    try {
      setSavingSupportWhatsapp(true);
      setSupportWhatsappSaveSuccess(false);
      await api.updateAdminSupportSettings(supportWhatsappInput.trim());
      setSupportWhatsappSaveSuccess(true);
      setTimeout(() => setSupportWhatsappSaveSuccess(false), 3500);
    } catch (e: any) {
      alert(e.message || 'فشل حفظ رقم الواتساب');
    } finally {
      setSavingSupportWhatsapp(false);
    }
  };

  const handleUpdateTicketStatus = async (ticketId: string, newStatus: string) => {
    try {
      setUpdatingTicketId(ticketId);
      const res = await api.updateAdminSupportTicket(ticketId, { status: newStatus });
      if (res && res.ticket) {
        setSupportTickets(prev => prev.map(t => t.id === ticketId ? res.ticket : t));
      }
    } catch (e: any) {
      alert(e.message || 'فشل تحديث حالة التذكرة');
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا البلاغ؟')) return;
    try {
      await api.deleteAdminSupportTicket(ticketId);
      setSupportTickets(prev => prev.filter(t => t.id !== ticketId));
    } catch (e: any) {
      alert(e.message || 'فشل حذف التذكرة');
    }
  };

  const fetchDriversData = async () => {
    try {
      setDriversLoading(true);
      const data = await api.getAdminDrivers();
      setDrivers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Fetch drivers error:', err);
    } finally {
      setDriversLoading(false);
    }
  };

  const handleOpenAddDriver = () => {
    setEditingDriver(null);
    setDriverName('');
    setDriverPhone('');
    setDriverUsername('');
    setDriverPassword('');
    setDriverIsAllBranches(true);
    setDriverSelectedBranchIds(branches.map(b => b.id));
    setDriverIsActive(true);
    setDriverFormError(null);
    setShowAddDriverModal(true);
  };

  const handleOpenEditDriver = (driver: any) => {
    setEditingDriver(driver);
    setDriverName(driver.name || '');
    setDriverPhone(driver.phone || '');
    setDriverUsername(driver.username || '');
    setDriverPassword('');
    setDriverIsAllBranches(Boolean(driver.isAllBranches));
    const currentBranchIds = Array.isArray(driver.branchIds) && driver.branchIds.length > 0
      ? driver.branchIds
      : (driver.primaryBranch?.id ? [driver.primaryBranch.id] : branches.map(b => b.id));
    setDriverSelectedBranchIds(currentBranchIds);
    setDriverIsActive(Boolean(driver.isActive));
    setDriverFormError(null);
    setShowAddDriverModal(true);
  };

  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setDriverFormError(null);

    if (!driverName.trim() || !driverPhone.trim() || !driverUsername.trim()) {
      setDriverFormError('يرجى كتابة الاسم ورقم الهاتف واسم المستخدم');
      return;
    }

    if (!editingDriver && !driverPassword.trim()) {
      setDriverFormError('يرجى تحديد كلمة مرور لكابتن التوصيل الجديد');
      return;
    }

    if (!driverIsAllBranches && driverSelectedBranchIds.length === 0) {
      setDriverFormError('يرجى اختيار مطعم أو فرع واحد على الأقل، أو تحديد "جميع المطاعم"');
      return;
    }

    try {
      setSavingDriver(true);
      if (editingDriver) {
        await api.updateAdminDriver(editingDriver.id, {
          name: driverName.trim(),
          phone: driverPhone.trim(),
          username: driverUsername.trim(),
          password: driverPassword.trim() || undefined,
          isAllBranches: driverIsAllBranches,
          branchIds: driverIsAllBranches ? [] : driverSelectedBranchIds,
          isActive: driverIsActive,
        });
      } else {
        await api.createAdminDriver({
          name: driverName.trim(),
          phone: driverPhone.trim(),
          username: driverUsername.trim(),
          password: driverPassword.trim(),
          isAllBranches: driverIsAllBranches,
          branchIds: driverIsAllBranches ? [] : driverSelectedBranchIds,
          primaryBranchId: driverSelectedBranchIds[0] || (branches[0]?.id),
        });
      }

      setShowAddDriverModal(false);
      setEditingDriver(null);
      await fetchDriversData();
    } catch (err: any) {
      setDriverFormError(err.message || 'حدث خطأ أثناء حفظ بيانات الطيار');
    } finally {
      setSavingDriver(false);
    }
  };

  const handleToggleDriverActive = async (driverId: string) => {
    try {
      setTogglingDriverId(driverId);
      const res = await api.toggleAdminDriverActive(driverId);
      setDrivers(prev => prev.map(d => d.id === driverId ? { ...d, isActive: res.isActive } : d));
    } catch (err: any) {
      alert(err.message || 'فشل تغيير حالة الطيار');
    } finally {
      setTogglingDriverId(null);
    }
  };

  const handleDeleteDriver = (driverId: string, driverName: string) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف كابتن التوصيل',
      message: `هل أنت متأكد من رغبتك في حذف كابتن التوصيل (${driverName})؟ سيتم إلغاء حسابه نهائياً من النظام.`,
      confirmText: 'نعم، حذف الكابتن',
      cancelText: 'تراجع',
      isDanger: true,
      onConfirm: async () => {
        try {
          setDeletingDriverId(driverId);
          await api.deleteAdminDriver(driverId);
          setDrivers(prev => prev.filter(d => d.id !== driverId));
        } catch (err: any) {
          alert(err.message || 'فشل حذف كابتن التوصيل');
        } finally {
          setDeletingDriverId(null);
        }
      },
    });
  };

  const fetchReviewsData = async () => {
    try {
      setReviewsLoading(true);
      const data = await api.getAdminReviews({
        branchId: reviewBranchFilter,
        rating: reviewRatingFilter,
        hasText: reviewOnlyWithText,
      });
      setReviews(data.reviews || []);
      if (data.stats) setReviewsStats(data.stats);
    } catch (err) {
      console.error('Fetch reviews error:', err);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleDeleteReview = (orderId: string) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف تقييم العميل',
      message: 'هل أنت متأكد من حذف هذا التقييم؟ سيتم إزالة النجوم والتعليق من سجل الطلب نهائياً.',
      confirmText: 'نعم، حذف التقييم',
      cancelText: 'تراجع',
      isDanger: true,
      onConfirm: async () => {
        try {
          setDeletingReviewId(orderId);
          await api.deleteAdminReview(orderId);
          setReviews(prev => prev.filter(r => r.id !== orderId));
          setReviewsStats((prev: any) => ({
            ...prev,
            totalReviews: Math.max(0, (prev.totalReviews || 1) - 1),
          }));
        } catch (err: any) {
          alert(err.message || 'فشل حذف التقييم');
        } finally {
          setDeletingReviewId(null);
        }
      },
    });
  };

  const fetchWhatsAppStatus = async () => {
    try {
      setLoadingWhatsApp(true);
      const data = await api.getWhatsAppStatus();
      setWhatsAppStatus(data);
    } catch (err: any) {
      console.warn('WhatsApp status error:', err);
    } finally {
      setLoadingWhatsApp(false);
    }
  };

  const fetchWhatsAppAccounts = async () => {
    try {
      const data = await api.getWhatsAppAccounts();
      if (Array.isArray(data)) {
        setWhatsAppAccounts(data);
        if (activeQrAccount) {
          const updated = data.find((a: any) => a.id === activeQrAccount.id);
          if (updated) setActiveQrAccount(updated);
        }
      }
    } catch (err: any) {
      console.warn('WhatsApp accounts fetch error:', err);
    }
  };

  const handleOpenAddWhatsAppAccount = () => {
    setEditingWhatsAppAccount(null);
    setWaAccName('');
    setWaAccSendOtp(false);
    setWaAccSendAdminAlerts(false);
    setWaAccSendCustomerOrders(true);
    setWaAccBranchId('');
    setWaAccIsDefault(whatsAppAccounts.length === 0);
    setShowAddWhatsAppModal(true);
  };

  const handleOpenEditWhatsAppAccount = (acc: any) => {
    setEditingWhatsAppAccount(acc);
    setWaAccName(acc.name || '');
    setWaAccSendOtp(Boolean(acc.sendOtp));
    setWaAccSendAdminAlerts(Boolean(acc.sendAdminAlerts));
    setWaAccSendCustomerOrders(Boolean(acc.sendCustomerOrders));
    setWaAccBranchId(acc.branchId || '');
    setWaAccIsDefault(Boolean(acc.isDefault));
    setShowAddWhatsAppModal(true);
  };

  const handleSaveWhatsAppAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waAccName.trim()) {
      alert('يرجى كتابة اسم تعريفي لحساب الواتساب');
      return;
    }
    try {
      setLoadingWhatsApp(true);
      const payload = {
        name: waAccName.trim(),
        sendOtp: waAccSendOtp,
        sendAdminAlerts: waAccSendAdminAlerts,
        sendCustomerOrders: waAccSendCustomerOrders,
        branchId: waAccBranchId || null,
        isDefault: waAccIsDefault,
      };

      if (editingWhatsAppAccount) {
        await api.updateWhatsAppAccount(editingWhatsAppAccount.id, payload);
      } else {
        const res = await api.createWhatsAppAccount(payload);
        if (res.account) {
          setActiveQrAccount(res.account);
        }
      }
      setShowAddWhatsAppModal(false);
      await fetchWhatsAppAccounts();
    } catch (err: any) {
      alert(err.message || 'فشل حفظ حساب الواتساب');
    } finally {
      setLoadingWhatsApp(false);
    }
  };

  const handleDisconnectWhatsAppAccount = (acc: any) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'فصل جلسة الواتساب',
      message: `هل أنت متأكد من رغبتك في فصل حساب الواتساب (${acc.name})؟ سيتوقف الرقم عن إرسال الرسائل حتى يتم مسح رمز QR جديد.`,
      confirmText: 'نعم، افصل الجلسة',
      cancelText: 'إلغاء',
      isDanger: true,
      onConfirm: async () => {
        try {
          setLoadingWhatsApp(true);
          await api.disconnectWhatsAppAccount(acc.id);
          setTimeout(fetchWhatsAppAccounts, 1500);
        } catch (err: any) {
          alert(err.message || 'فشل فصل الحساب');
        } finally {
          setLoadingWhatsApp(false);
        }
      }
    });
  };

  const handleDeleteWhatsAppAccount = (acc: any) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف حساب الواتساب',
      message: `هل أنت متأكد من رغبتك في حذف حساب (${acc.name}) نهائياً؟ ستتوقف أي رسائل كانت مخصصة له.`,
      confirmText: 'نعم، احذف الحساب',
      cancelText: 'إلغاء',
      isDanger: true,
      onConfirm: async () => {
        try {
          setLoadingWhatsApp(true);
          await api.deleteWhatsAppAccount(acc.id);
          if (activeQrAccount?.id === acc.id) setActiveQrAccount(null);
          await fetchWhatsAppAccounts();
        } catch (err: any) {
          alert(err.message || 'فشل حذف الحساب');
        } finally {
          setLoadingWhatsApp(false);
        }
      }
    });
  };

  const handleRefreshWhatsAppQr = async (accId: string) => {
    try {
      await api.refreshWhatsAppAccountQr(accId);
      setTimeout(fetchWhatsAppAccounts, 1000);
    } catch (err: any) {
      alert(err.message || 'فشل تحديث رمز QR');
    }
  };

  const handleDisconnectWhatsApp = () => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'فصل جلسة الواتساب',
      message: 'هل أنت متأكد من رغبتك في فصل جلسة الواتساب الحالية؟ سيتوقف إرسال الرسائل حتى تقوم بمسح رمز QR جديد للربط.',
      confirmText: 'نعم، فصل الجلسة',
      cancelText: 'إبقاء الجلسة',
      isDanger: true,
      onConfirm: async () => {
        try {
          setLoadingWhatsApp(true);
          await api.disconnectWhatsApp();
          setTimeout(fetchWhatsAppStatus, 1500);
        } catch (err: any) {
          alert(err.message || 'فشل فصل الجلسة');
        } finally {
          setLoadingWhatsApp(false);
        }
      },
    });
  };

  const fetchWhatsAppAlertSettings = async () => {
    try {
      setLoadingWhatsAppAlerts(true);
      const data = await api.getWhatsAppAlertSettings();
      if (data) {
        setWhatsAppAlertSettings(prev => ({
          ...prev,
          ...data,
          driverUnacceptedAlertEnabled: data.driverUnacceptedAlertEnabled !== undefined ? data.driverUnacceptedAlertEnabled : true,
          driverUnacceptedDelayMinutes: data.driverUnacceptedDelayMinutes !== undefined ? data.driverUnacceptedDelayMinutes : 3,
        }));
      }
    } catch (err: any) {
      console.error('فشل جلب إعدادات تنبيهات الواتساب:', err);
    } finally {
      setLoadingWhatsAppAlerts(false);
    }
  };

  const handleSaveWhatsAppAlertSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingWhatsAppAlerts(true);
      setWhatsAppAlertsSaveSuccess(false);
      const res = await api.updateWhatsAppAlertSettings(whatsAppAlertSettings);
      if (res?.settings) {
        setWhatsAppAlertSettings(prev => ({
          ...prev,
          ...res.settings,
        }));
      }
      setWhatsAppAlertsSaveSuccess(true);
      setTimeout(() => setWhatsAppAlertsSaveSuccess(false), 3500);
    } catch (err: any) {
      alert(err.message || 'فشل حفظ إعدادات تنبيهات وأرقام الواتساب');
    } finally {
      setSavingWhatsAppAlerts(false);
    }
  };

  const handleTestSendShiftReport = async (branchId: string = 'ALL') => {
    try {
      let targetPhone = whatsAppAlertSettings.dailyReportPhones?.trim();
      if (!targetPhone) {
        setShiftReportTestMsg('⚠️ يرجى إدخال رقم هاتف الواتساب في الحقل المخصص أعلاه أولاً');
        setTimeout(() => setShiftReportTestMsg(null), 5000);
        return;
      }

      setTestingShiftReport(true);
      setShiftReportTestMsg(null);

      // تمرير رقم الهاتف مباشرة حتى يعمل الإرسال فوراً دون اشتراط حفظ الإعدادات مسبقاً
      const res = await api.sendShiftReportNow(branchId, targetPhone);
      setShiftReportTestMsg(res.message || 'تم إرسال التقرير المالي للشيفت بنجاح عبر الواتساب ✅');
      setTimeout(() => setShiftReportTestMsg(null), 8000);
    } catch (err: any) {
      alert(err.message || 'فشل إرسال التقرير المالي للشيفت');
    } finally {
      setTestingShiftReport(false);
    }
  };

  const handleExecuteFactoryReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFactoryResetError(null);
    setFactoryResetSuccess(null);

    if (!factoryResetPassword) {
      setFactoryResetError('يرجى إدخال كلمة مرور الإدارة لتأكيد التصفير');
      return;
    }

    try {
      setFactoryResetLoading(true);
      const res = await api.factoryReset(factoryResetPassword);
      setFactoryResetSuccess(res.message || 'تم تصفير المشروع بنجاح وإعادته إلى حالة الصفر ✅');
      setFactoryResetPassword('');
      // تحديث بيانات الداشبورد فوراً لعكس حالة الصفر
      fetchDashboardData();
      setTimeout(() => {
        setShowFactoryResetModal(false);
        setFactoryResetSuccess(null);
      }, 4000);
    } catch (err: any) {
      setFactoryResetError(err.message || 'فشل تنفيذ عملية تصفير المشروع');
    } finally {
      setFactoryResetLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'WHATSAPP') {
      fetchWhatsAppStatus();
      fetchWhatsAppAccounts();
      fetchWhatsAppAlertSettings();
      const interval = setInterval(() => {
        fetchWhatsAppAccounts();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  const fetchSmsGatewayOverview = async () => {
    try {
      setLoadingSmsOverview(true);
      const res = await api.getSmsGatewayOverview();
      if (res?.success) {
        setSmsOverview(res);
      }
    } catch (err: any) {
      console.warn('Could not load SMS gateway overview:', err);
    } finally {
      setLoadingSmsOverview(false);
    }
  };

  const handleSaveChannelMode = async (mode: string) => {
    try {
      setSavingChannelMode(true);
      const res = await api.updateSmsGatewaySettings(mode);
      if (res?.success) {
        setSmsOverview((prev: any) => prev ? { ...prev, channelMode: mode } : prev);
      }
    } catch (err: any) {
      alert(err.message || 'فشل تحديث قناة التفعيل');
    } finally {
      setSavingChannelMode(false);
    }
  };

  const handleRegenerateDeviceKey = async () => {
    if (!confirm('هل أنت متأكد من تجديد مفتاح الجهاز السري؟ ستحتاج لتحديث المفتاح في تطبيق الهاتف.')) return;
    try {
      setRegeneratingKey(true);
      const res = await api.regenerateSmsGatewayKey(smsOverview?.device?.id);
      if (res?.device) {
        setSmsOverview((prev: any) => prev ? { ...prev, device: res.device } : prev);
        alert('تم تجديد مفتاح الهاتف بنجاح!');
      }
    } catch (err: any) {
      alert(err.message || 'فشل تجديد المفتاح');
    } finally {
      setRegeneratingKey(false);
    }
  };

  const handleSendAdminTestSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testSmsPhone.trim()) {
      alert('يرجى إدخال رقم الهاتف لإرسال الرسالة التجريبية');
      return;
    }
    try {
      setSendingTestSms(true);
      setTestSmsFeedback(null);
      const res = await api.sendTestSms(testSmsPhone.trim(), testSmsMessage.trim() || undefined);
      setTestSmsFeedback({
        success: true,
        text: res.message || 'تم إدراج الرسالة وبثها لهاتفك المتصل بنجاح! 📱',
      });
      fetchSmsGatewayOverview();
    } catch (err: any) {
      setTestSmsFeedback({
        success: false,
        text: err.message || 'فشل إرسال الرسالة التجريبية',
      });
    } finally {
      setSendingTestSms(false);
    }
  };

  const handleCopyDeviceKey = () => {
    if (!smsOverview?.device?.deviceKey) return;
    navigator.clipboard.writeText(smsOverview.device.deviceKey);
    setCopiedKeyToast(true);
    setTimeout(() => setCopiedKeyToast(false), 2500);
  };

  // Extract Egyptian phones helper
  const extractEgyptianPhones = (items: string[]): string[] => {
    const set = new Set<string>();
    for (const item of items) {
      if (!item) continue;
      const matches = String(item).match(/(?:(?:\+|00)?20|0)?(1[0125][0-9]{8})/g);
      if (matches) {
        for (const m of matches) {
          const digits = m.replace(/[^0-9]/g, '');
          let clean = digits;
          if (digits.startsWith('201') && digits.length === 12) clean = '0' + digits.substring(2);
          else if (digits.startsWith('00201') && digits.length === 14) clean = '0' + digits.substring(4);
          else if (digits.startsWith('1') && digits.length === 10) clean = '0' + digits;

          if (/^01[0125][0-9]{8}$/.test(clean)) {
            set.add(clean);
          }
        }
      }
    }
    return Array.from(set);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadedExcelName(file.name);
      const buffer = await file.arrayBuffer();
      const sheets = await readWorkbookSheets(buffer, file.name);

      const allTextValues: string[] = [];
      for (const rows of sheets) {
        for (const row of rows) {
          if (Array.isArray(row)) {
            for (const cell of row) {
              if (cell !== null && cell !== undefined) {
                allTextValues.push(String(cell));
              }
            }
          }
        }
      }

      const extracted = extractEgyptianPhones(allTextValues);
      setExcelNumbersList(extracted);
      if (extracted.length === 0) {
        alert('لم يتم العثور على أي أرقام هواتف مصرية صالحة (010, 011, 012, 015) داخل ملف الإكسل.');
      }
    } catch (err: any) {
      alert('فشل قراءة ملف الإكسل: ' + (err.message || 'تأكد من سلامة تنسيق الملف'));
    } finally {
      e.target.value = '';
    }
  };

  const pastedValidNumbers = React.useMemo(() => {
    if (!rawPastedNumbers.trim()) return [];
    return extractEgyptianPhones([rawPastedNumbers]);
  }, [rawPastedNumbers]);

  const handleFetchRegisteredCustomers = async () => {
    try {
      setLoadingRegisteredCustomers(true);
      const res = await api.getRegisteredCustomerPhones();
      if (res?.customers) {
        setRegisteredCustomersList(res.customers);
      }
    } catch (err: any) {
      alert(err.message || 'فشل استيراد أرقام العملاء');
    } finally {
      setLoadingRegisteredCustomers(false);
    }
  };

  const activeTargetNumbers = React.useMemo(() => {
    if (campaignInputMode === 'EXCEL') return excelNumbersList;
    if (campaignInputMode === 'PASTE') return pastedValidNumbers;
    if (campaignInputMode === 'CUSTOMERS') return registeredCustomersList.map(c => c.phone);
    return [];
  }, [campaignInputMode, excelNumbersList, pastedValidNumbers, registeredCustomersList]);

  const smsCharCount = campaignMessage.length;
  const smsPartsPerMsg = smsCharCount === 0 ? 0 : smsCharCount <= 70 ? 1 : Math.ceil(smsCharCount / 67);
  const totalSmsQuota = activeTargetNumbers.length * smsPartsPerMsg;

  const handleLaunchCampaign = async () => {
    if (activeTargetNumbers.length === 0) {
      alert('الرجاء تحديد أو رفع أرقام الهواتف المستهدفة أولاً');
      return;
    }
    if (!campaignMessage.trim()) {
      alert('الرجاء كتابة نص الرسالة التسويقية');
      return;
    }

    if (!confirm(`هل أنت متأكد من إطلاق الحملة التسويقية؟\n\n- عدد الأرقام المستهدفة: ${activeTargetNumbers.length} رقم\n- عدد أجزاء الرسالة: ${smsPartsPerMsg} SMS لكل رقم\n- إجمالي الرسائل: ${totalSmsQuota} رسالة SMS من شريحة هاتفك`)) {
      return;
    }

    try {
      setSendingCampaign(true);
      setCampaignFeedback(null);
      const res = await api.sendSmsMarketingCampaign(
        activeTargetNumbers,
        campaignMessage.trim(),
        campaignTitle.trim() || undefined
      );

      setCampaignFeedback({
        success: true,
        text: res.message || `تم إدراج ${activeTargetNumbers.length} رسالة بنجاح في طابور الإرسال!`,
      });
      fetchSmsGatewayOverview();
    } catch (err: any) {
      setCampaignFeedback({
        success: false,
        text: err.message || 'فشل إطلاق الحملة التسويقية',
      });
    } finally {
      setSendingCampaign(false);
    }
  };

  const handleCancelPendingMarketing = async () => {
    if (!confirm('هل أنت متأكد من إلغاء كافة الرسائل التسويقية المعلقة في طابور الإرسال؟')) return;
    try {
      setCancellingCampaign(true);
      const res = await api.cancelPendingMarketingSms();
      alert(res.message || 'تم إلغاء الرسائل المعلقة بنجاح');
      fetchSmsGatewayOverview();
    } catch (err: any) {
      alert(err.message || 'فشل إلغاء الرسائل');
    } finally {
      setCancellingCampaign(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'SMS_GATEWAY') {
      fetchSmsGatewayOverview();
      const interval = setInterval(() => {
        fetchSmsGatewayOverview();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'REVIEWS') {
      fetchReviewsData();
    }
    if (activeTab === 'DRIVERS') {
      fetchDriversData();
    }
    if (activeTab === 'FINANCE') {
      fetchFinanceReport();
    }
  }, [activeTab]);

  // Finance & Shifts Handlers
  const fetchFinanceReport = async () => {
    try {
      setFinanceLoading(true);
      setFinanceError(null);

      let sDate = financeStartDate;
      let eDate = financeEndDate;
      if (!financeShowExactHours) {
        const sOnly = financeStartDate.split('T')[0];
        const eOnly = financeEndDate.split('T')[0];
        sDate = `${sOnly}T00:00:00`;
        eDate = `${eOnly}T23:59:59`;
      }

      const data = await api.getFinanceReport({
        branchId: financeBranchFilter,
        shiftMode: 'CUSTOM',
        startDate: sDate,
        endDate: eDate,
      });
      setFinanceReportData(data);
    } catch (err: any) {
      console.error('Fetch finance report error:', err);
      setFinanceError(err.message || 'فشل جلب التقرير المالي وحسابات الشيفتات');
    } finally {
      setFinanceLoading(false);
    }
  };

  // Helper to generate direct server download URL for Mobile and Desktop
  const getBackendExportUrl = (exportType: 'shifts' | 'drivers' | 'orders') => {
    const token = localStorage.getItem('admin_token') || '';
    let sDate = financeStartDate;
    let eDate = financeEndDate;
    if (!financeShowExactHours) {
      const sOnly = financeStartDate.split('T')[0];
      const eOnly = financeEndDate.split('T')[0];
      sDate = `${sOnly}T00:00:00`;
      eDate = `${eOnly}T23:59:59`;
    }
    const params = new URLSearchParams({
      type: exportType,
      branchId: financeBranchFilter || 'ALL',
      shiftMode: 'CUSTOM',
      startDate: sDate,
      endDate: eDate,
      token,
    });
    return `${API_BASE_URL}/admin/finance/export-excel?${params.toString()}`;
  };

  // Helper to trigger Excel CSV download with UTF-8 BOM for perfect Arabic display on Desktop & Mobile
  const downloadCsv = async (filename: string, rows: (string | number)[][], exportType?: 'shifts' | 'drivers' | 'orders') => {
    try {
      const csvContent = rows
        .map(row =>
          row
            .map(val => {
              const str = String(val ?? '').replace(/"/g, '""');
              return `"${str}"`;
            })
            .join(',')
        )
        .join('\r\n');

      const bom = '\uFEFF';
      const fullContent = bom + csvContent;
      const fullFilename = `${filename}.csv`;

      // 1. Android Native APK Bridge: Save directly to Android Downloads directory with system notification
      if (typeof (window as any).AndroidBridge !== 'undefined' && typeof (window as any).AndroidBridge.downloadFile === 'function') {
        (window as any).AndroidBridge.downloadFile(fullFilename, fullContent, 'text/csv');
        alert(`تم تنزيل التقرير (${fullFilename}) وحفظه بنجاح في مجلد التنزيلات (Downloads) بجهازك! 📁`);
        return;
      }

      const isMobile = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

      // 2. Direct Server Export URL for Mobile Browsers / WebViews
      if (exportType && isMobile) {
        const serverDownloadUrl = getBackendExportUrl(exportType);
        if (typeof (window as any).AndroidBridge !== 'undefined' && typeof (window as any).AndroidBridge.openExternalUrl === 'function') {
          (window as any).AndroidBridge.openExternalUrl(serverDownloadUrl);
          return;
        }
        window.location.href = serverDownloadUrl;
        return;
      }

      // 3. Web Share API fallback on mobile devices
      if (isMobile && typeof navigator !== 'undefined' && (navigator as any).share) {
        try {
          const file = new File([fullContent], fullFilename, { type: 'text/csv;charset=utf-8' });
          if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) {
            await (navigator as any).share({
              files: [file],
              title: filename,
            });
            return;
          }
        } catch (shareErr: any) {
          if (shareErr.name === 'AbortError') return; // User simply closed share sheet
          console.warn('Navigator share error, falling back to blob/direct download:', shareErr);
        }
      }

      // 4. Direct Blob Download (Standard on Desktop Chrome/Firefox/Edge)
      const blob = new Blob([fullContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fullFilename);
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        try {
          if (document.body.contains(link)) {
            document.body.removeChild(link);
          }
          URL.revokeObjectURL(url);
        } catch (_) {}
      }, 10000);
    } catch (err: any) {
      console.error('Download CSV error:', err);
      alert('تعذر تحميل الملف: ' + (err.message || err));
    }
  };

  // 1. Export Shifts & Branch Sales
  const exportShiftsToExcel = () => {
    if (!financeReportData?.branchBreakdown) return;
    const rows: (string | number)[][] = [
      ['تقرير مبيعات وشيفتات فروع UniFood'],
      ['الفترة من', financeReportData.timeframe?.start ? new Date(financeReportData.timeframe.start).toLocaleString('ar-EG') : '', 'إلى', financeReportData.timeframe?.end ? new Date(financeReportData.timeframe.end).toLocaleString('ar-EG') : ''],
      ['نظام الفلترة', financeReportData.timeframe?.shiftMode === 'SHIFT' ? 'شيفت يومي للفرع' : 'فترة مخصصة بالوقت'],
      [],
      [
        'اسم المطعم / الفرع',
        'وقت الفتح',
        'وقت الإغلاق',
        'إجمالي المبيعات (ج.م)',
        'صافي مبيعات الوجبات (ج.م)',
        'رسوم التوصيل (ج.م)',
        'المحصل كاش (ج.م)',
        'المحصل إلكتروني / محافظ (ج.م)',
        'الطلبات المكتملة',
        'الطلبات الملغاة',
        'إجمالي الطلبات'
      ]
    ];

    financeReportData.branchBreakdown.forEach((b: any) => {
      rows.push([
        b.branchName,
        b.openingTime || '08:00',
        b.closingTime || '22:00',
        Number(b.grossSales || 0).toFixed(2),
        Number(b.foodNet || 0).toFixed(2),
        Number(b.deliveryFees || 0).toFixed(2),
        Number(b.cashSales || 0).toFixed(2),
        Number(b.electronicSales || 0).toFixed(2),
        b.completedCount || 0,
        b.rejectedCount || 0,
        b.totalOrders || 0
      ]);
    });

    // Add totals row
    rows.push([]);
    rows.push([
      'الإجمالي الكلي لكافة الفروع',
      '-',
      '-',
      Number(financeReportData.summary?.totalGrossSales || 0).toFixed(2),
      Number(financeReportData.summary?.totalFoodNet || 0).toFixed(2),
      Number(financeReportData.summary?.totalDeliveryFees || 0).toFixed(2),
      Number(financeReportData.paymentBreakdown?.CASH?.total || 0).toFixed(2),
      Number((financeReportData.summary?.totalGrossSales || 0) - (financeReportData.paymentBreakdown?.CASH?.total || 0)).toFixed(2),
      financeReportData.summary?.completedOrdersCount || 0,
      financeReportData.summary?.rejectedOrdersCount || 0,
      financeReportData.summary?.totalOrdersCount || 0
    ]);

    const dateTag = new Date().toISOString().split('T')[0];
    downloadCsv(`تقرير_شيفتات_ومبيعات_الفروع_${dateTag}`, rows, 'shifts');
  };

  // 2. Export Delivery Drivers Settlements
  const exportDriversToExcel = () => {
    if (!financeReportData?.driversBreakdown) return;
    const rows: (string | number)[][] = [
      ['كشف حسابات وتصفية كباتن التوصيل (الطيارين) - UniFood'],
      ['الفترة من', financeReportData.timeframe?.start ? new Date(financeReportData.timeframe.start).toLocaleString('ar-EG') : '', 'إلى', financeReportData.timeframe?.end ? new Date(financeReportData.timeframe.end).toLocaleString('ar-EG') : ''],
      [],
      [
        'اسم كابتن التوصيل',
        'رقم الهاتف',
        'اسم المستخدم',
        'عدد الطلبات المسلمة بنجاح',
        'إجمالي مبالغ الطلبات (ج.م)',
        'الكاش المحصل في يد الطيار (ج.م)',
        'مبالغ الدفع الإلكتروني (ج.م)',
        'إجمالي رسوم التوصيل المستحقة للطيار (أجرة التوصيل)',
        'صافي الحساب (الكاش المطلوب تسليمه للإدارة)'
      ]
    ];

    financeReportData.driversBreakdown.forEach((d: any) => {
      rows.push([
        d.driverName,
        d.driverPhone,
        d.driverUsername,
        d.deliveredOrdersCount,
        Number(d.totalOrdersValue || 0).toFixed(2),
        Number(d.cashCollectedInHand || 0).toFixed(2),
        Number(d.electronicOrdersValue || 0).toFixed(2),
        Number(d.totalDeliveryFeesEarned || 0).toFixed(2),
        Number(d.netCashToDeliver || 0).toFixed(2)
      ]);
    });

    const dateTag = new Date().toISOString().split('T')[0];
    downloadCsv(`كشف_حساب_الطيارين_والتوصيل_${dateTag}`, rows, 'drivers');
  };

  // 3. Export All Orders Detail
  const exportAllOrdersToExcel = () => {
    if (!financeReportData?.orders) return;
    const rows: (string | number)[][] = [
      ['سجل كافة طلبات الفترة - UniFood'],
      ['الفترة من', financeReportData.timeframe?.start ? new Date(financeReportData.timeframe.start).toLocaleString('ar-EG') : '', 'إلى', financeReportData.timeframe?.end ? new Date(financeReportData.timeframe.end).toLocaleString('ar-EG') : ''],
      [],
      [
        'رقم الطلب',
        'المطعم / الفرع',
        'اسم العميل',
        'رقم الهاتف',
        'مكان ومبنى التسليم',
        'طريقة الدفع',
        'قيمة الوجبات (ج.م)',
        'رسوم التوصيل (ج.م)',
        'الخصم (ج.م)',
        'الإجمالي الكلي (ج.م)',
        'حالة الطلب',
        'كابتن التوصيل',
        'وقت إنشاء الطلب',
        'وقت التسليم'
      ]
    ];

    financeReportData.orders.forEach((o: any) => {
      const pmMap: any = {
        CASH: 'كاش',
        VODAFONE_CASH: 'فودافون كاش',
        INSTAPAY: 'إنستاباي',
        CARD: 'فيزا'
      };
      const stMap: any = {
        COMPLETED: 'مكتمل',
        REJECTED: 'ملغي/مرفوض',
        PENDING: 'جديد بانتظار الموافقة',
        ACCEPTED: 'مقبول',
        PREPARING: 'قيد التجهيز',
        READY: 'جاهز للاستلام'
      };

      rows.push([
        `#${o.orderNumber}`,
        o.branchName,
        o.customerName,
        o.customerPhone,
        o.addressText || o.deliveryZoneName || '',
        pmMap[o.paymentMethod] || o.paymentMethod,
        Number(o.subtotal || 0).toFixed(2),
        Number(o.deliveryFee || 0).toFixed(2),
        Number(o.discount || 0).toFixed(2),
        Number(o.total || 0).toFixed(2),
        stMap[o.status] || o.status,
        o.driverName || 'غير مسند',
        new Date(o.createdAt).toLocaleString('ar-EG'),
        o.completedAt ? new Date(o.completedAt).toLocaleString('ar-EG') : '-'
      ]);
    });

    const dateTag = new Date().toISOString().split('T')[0];
    downloadCsv(`سجل_طلبات_الفترة_${dateTag}`, rows, 'orders');
  };


  // System Settings & Loyalty Handlers
  const fetchVerificationSettings = async () => {
    try {
      setLoadingVerificationSettings(true);
      const data = await api.getVerificationSettings();
      if (data && typeof data.requireVerificationOnSignup === 'boolean') {
        setVerificationSettings({ requireVerificationOnSignup: data.requireVerificationOnSignup });
      }
    } catch (err: any) {
      console.error('فشل جلب إعدادات تفعيل الحسابات:', err);
    } finally {
      setLoadingVerificationSettings(false);
    }
  };

  const handleToggleGlobalVerification = async (nextValue: boolean) => {
    try {
      setSavingVerificationSettings(true);
      setVerificationSaveSuccess(null);
      const res = await api.updateVerificationSettings(nextValue);
      setVerificationSettings({
        requireVerificationOnSignup: res?.settings?.requireVerificationOnSignup ?? nextValue,
      });
      setVerificationSaveSuccess(
        res?.message ||
          (nextValue
            ? 'تم تفعيل طلب التحقق بالواتساب للعملاء الجدد على المنصة ✅'
            : 'تم إيقاف طلب التحقق للعملاء الجدد على المنصة ⚡')
      );
      setTimeout(() => setVerificationSaveSuccess(null), 4000);
    } catch (err: any) {
      alert(err.message || 'فشل تحديث إعدادات تفعيل الحسابات');
    } finally {
      setSavingVerificationSettings(false);
    }
  };

  const fetchLoyaltySettings = async () => {
    try {
      setLoadingLoyaltySettings(true);
      const data = await api.getLoyaltySettings();
      const loaded = data?.settings || data;
      if (loaded && typeof loaded.pointsRedemptionRate !== 'undefined') {
        setLoyaltySettings({
          enabled: Boolean(loaded.enabled),
          pointsPerPound: Number(loaded.pointsPerPound) || 0,
          pointsRedemptionRate: Number(loaded.pointsRedemptionRate) || 0,
          minPointsToRedeem: Number(loaded.minPointsToRedeem) || 0,
          welcomePoints: Number(loaded.welcomePoints) || 0,
        });
      }
    } catch (err: any) {
      console.error('فشل جلب إعدادات النقاط:', err);
    } finally {
      setLoadingLoyaltySettings(false);
    }
  };

  const handleSaveLoyaltySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingLoyaltySettings(true);
      setLoyaltySaveSuccess(false);
      const cleaned = {
        enabled: Boolean(loyaltySettings.enabled),
        pointsRedemptionRate: Math.max(0, Number(loyaltySettings.pointsRedemptionRate) || 0),
        pointsPerPound: Math.max(0, Number(loyaltySettings.pointsPerPound) || 0),
        minPointsToRedeem: Math.max(0, parseInt(String(loyaltySettings.minPointsToRedeem), 10) || 0),
        welcomePoints: Math.max(0, parseInt(String(loyaltySettings.welcomePoints), 10) || 0),
      };
      const res = await api.updateLoyaltySettings(cleaned);
      if (res?.settings) {
        setLoyaltySettings(res.settings);
      }
      setLoyaltySaveSuccess(true);
      setTimeout(() => setLoyaltySaveSuccess(false), 3500);
    } catch (err: any) {
      alert(err.message || 'فشل حفظ إعدادات نظام النقاط');
    } finally {
      setSavingLoyaltySettings(false);
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeError(null);
    setPasswordChangeSuccess(null);

    if (!currentAdminPassword) {
      setPasswordChangeError('يرجى إدخال كلمة المرور الحالية');
      return;
    }
    if (newAdminPassword.length < 6) {
      setPasswordChangeError('كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف أو أرقام');
      return;
    }
    if (newAdminPassword !== confirmAdminPassword) {
      setPasswordChangeError('كلمة المرور الجديدة وتأكيدها غير متطابقين');
      return;
    }

    try {
      setPasswordChangeLoading(true);
      const res = await api.changeAdminPassword(currentAdminPassword, newAdminPassword);
      setPasswordChangeSuccess(res.message || 'تم تحديث كلمة مرور الإدارة بنجاح');
      setCurrentAdminPassword('');
      setNewAdminPassword('');
      setConfirmAdminPassword('');
      setTimeout(() => setPasswordChangeSuccess(null), 4000);
    } catch (err: any) {
      setPasswordChangeError(err.message || 'فشل تغيير كلمة المرور');
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  const fetchSoundSettings = async () => {
    try {
      setLoadingSoundSettings(true);
      const data = await api.getAdminSoundSettings();
      if (data) {
        setSoundSettings({
          enabled: data.enabled ?? true,
          soundUrl: data.soundUrl || '',
          soundName: data.soundName || 'النغمة الافتراضية للنظام',
          volume: data.volume ?? 1.0,
        });
      }
    } catch (err) {
      console.error('Fetch sound settings error:', err);
    } finally {
      setLoadingSoundSettings(false);
    }
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingAudio(true);
      setAudioUploadError(null);
      const res = await api.uploadAudio(file);
      if (res.fileUrl) {
        setSoundSettings(prev => ({
          ...prev,
          soundUrl: res.fileUrl,
          soundName: file.name,
        }));
      }
    } catch (err: any) {
      setAudioUploadError(err.message || 'فشل رفع الملف الصوتي');
    } finally {
      setUploadingAudio(false);
      e.target.value = '';
    }
  };

  const handlePlaySoundPreview = () => {
    try {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
        audioPreviewRef.current = null;
        setIsPlayingPreview(false);
        return;
      }

      if (soundSettings.soundUrl) {
        const fullUrl = soundSettings.soundUrl.startsWith('http')
          ? soundSettings.soundUrl
          : `${API_BASE_URL.replace('/api', '')}${soundSettings.soundUrl.startsWith('/') ? '' : '/'}${soundSettings.soundUrl}`;
        const audio = new Audio(fullUrl);
        audio.volume = soundSettings.volume;
        audioPreviewRef.current = audio;
        setIsPlayingPreview(true);
        audio.play().catch(() => setIsPlayingPreview(false));
        audio.onended = () => {
          setIsPlayingPreview(false);
          audioPreviewRef.current = null;
        };
      } else {
        // نغمة تخليقية افتراضية للاستماع
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.35);
        gain.gain.setValueAtTime(0.8 * soundSettings.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(now + 0.35);
      }
    } catch (_e) {
      setIsPlayingPreview(false);
    }
  };

  const handleSaveSoundSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSoundSettings(true);
      await api.updateAdminSoundSettings(soundSettings);
      setSoundSaveSuccess(true);
      setTimeout(() => setSoundSaveSuccess(false), 3500);
    } catch (err: any) {
      alert(err.message || 'فشل حفظ إعدادات الصوت');
    } finally {
      setSavingSoundSettings(false);
    }
  };

  const handleResetSoundSettings = () => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'استعادة النغمة الافتراضية',
      message: 'هل أنت متأكد من رغبتك في استعادة نغمة النظام الصوتية الافتراضية؟',
      confirmText: 'استعادة الافتراضية',
      cancelText: 'إلغاء',
      isDanger: false,
      onConfirm: async () => {
        try {
          setSavingSoundSettings(true);
          const res = await api.resetAdminSoundSettings();
          if (res.settings) {
            setSoundSettings(res.settings);
          }
          setSoundSaveSuccess(true);
          setTimeout(() => setSoundSaveSuccess(false), 3500);
        } catch (err: any) {
          alert(err.message || 'فشل استعادة النغمة الافتراضية');
        } finally {
          setSavingSoundSettings(false);
        }
      },
    });
  };

  // Contact Channels Settings Handlers
  const fetchContactChannelsSettings = async () => {
    try {
      setLoadingContactSettings(true);
      const data = await api.getAdminContactChannels();
      if (data) {
        setContactSettings({
          whatsappEnabled: data.whatsappEnabled ?? true,
          whatsappPhone: data.whatsappPhone || '201000000000',
          whatsappMessage: data.whatsappMessage || 'مرحباً، أود تسجيل مطعمي والانضمام كشريك في منصة UniFood.',
          facebookEnabled: data.facebookEnabled ?? true,
          facebookUrl: data.facebookUrl || 'https://facebook.com',
          phoneEnabled: data.phoneEnabled ?? true,
          phoneNumber: data.phoneNumber || '+201000000000',
        });
      }
    } catch (err) {
      console.error('Fetch contact channels settings error:', err);
    } finally {
      setLoadingContactSettings(false);
    }
  };

  const handleSaveContactChannels = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingContactSettings(true);
      await api.updateAdminContactChannels(contactSettings);
      setContactSaveSuccess(true);
      setTimeout(() => setContactSaveSuccess(false), 3500);
    } catch (err: any) {
      alert(err.message || 'فشل حفظ إعدادات قنوات التواصل');
    } finally {
      setSavingContactSettings(false);
    }
  };

  // GPS Location Handlers for Add / Edit Branch
  const handleDetectGpsForNewBranch = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      alert('خاصية تحديد الموقع غير مدعومة على هذا الجهاز.');
      return;
    }
    setDetectingNewGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingNewGps(false);
        setNewLat(Number(pos.coords.latitude.toFixed(6)));
        setNewLng(Number(pos.coords.longitude.toFixed(6)));
      },
      (_err) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setDetectingNewGps(false);
            setNewLat(Number(pos.coords.latitude.toFixed(6)));
            setNewLng(Number(pos.coords.longitude.toFixed(6)));
          },
          (_err2) => {
            setDetectingNewGps(false);
            alert('تعذر قراءة GPS الجهاز. يُرجى التأكد من تشغيل صلاحيات الموقع بالهاتف أو إدخال الإحداثيات يدوياً.');
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleDetectGpsForEditBranch = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      alert('خاصية تحديد الموقع غير مدعومة على هذا الجهاز.');
      return;
    }
    setDetectingEditGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingEditGps(false);
        setEditLat(Number(pos.coords.latitude.toFixed(6)));
        setEditLng(Number(pos.coords.longitude.toFixed(6)));
      },
      (_err) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setDetectingEditGps(false);
            setEditLat(Number(pos.coords.latitude.toFixed(6)));
            setEditLng(Number(pos.coords.longitude.toFixed(6)));
          },
          (_err2) => {
            setDetectingEditGps(false);
            alert('تعذر قراءة GPS الجهاز. يُرجى التأكد من تشغيل صلاحيات الموقع بالهاتف أو إدخال الإحداثيات يدوياً.');
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    if (activeTab === 'SETTINGS') {
      fetchVerificationSettings();
      fetchLoyaltySettings();
      fetchSoundSettings();
      fetchContactChannelsSettings();
    } else if (activeTab === 'WHATSAPP' || activeTab === 'BRANCHES') {
      fetchVerificationSettings();
    }
  }, [activeTab]);


  // Banner Handlers
  const handleUploadBannerImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingBannerImage(true);
      const res = await api.uploadImage(file);
      if (res.url) {
        setNewBannerImageUrl(res.url);
      }
    } catch (err: any) {
      alert(err.message || 'فشل رفع صورة الإعلان');
    } finally {
      setUploadingBannerImage(false);
    }
  };

  const handleUploadEditBannerImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingEditBannerImage(true);
      const res = await api.uploadImage(file);
      if (res.url) {
        setEditBannerImageUrl(res.url);
      }
    } catch (err: any) {
      alert(err.message || 'فشل رفع صورة الإعلان');
    } finally {
      setUploadingEditBannerImage(false);
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBannerTitle.trim()) return;
    try {
      const res = await api.createAdminBanner({
        title: newBannerTitle.trim(),
        subtitle: newBannerSubtitle.trim() || undefined,
        badgeText: newBannerBadge.trim() || undefined,
        imageUrl: newBannerImageUrl.trim() || undefined,
        linkUrl: newBannerLink.trim() || undefined,
      });
      if (res.banner) {
        setBanners([res.banner, ...banners]);
        setShowAddBannerModal(false);
        setNewBannerTitle('');
        setNewBannerSubtitle('');
        setNewBannerImageUrl('');
        setNewBannerLink('');
      }
    } catch (err: any) {
      alert(err.message || 'فشل إضافة البانر');
    }
  };

  const handleOpenEditBanner = (banner: any) => {
    setEditingBanner(banner);
    setEditBannerTitle(banner.title || '');
    setEditBannerSubtitle(banner.subtitle || '');
    setEditBannerBadge(banner.badgeText || '');
    setEditBannerImageUrl(banner.imageUrl || '');
    setEditBannerLink(banner.linkUrl || '');
    setEditBannerActive(banner.isActive !== false);
  };

  const handleSaveEditBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner || !editBannerTitle.trim()) return;
    try {
      const res = await api.updateAdminBanner(editingBanner.id, {
        title: editBannerTitle.trim(),
        subtitle: editBannerSubtitle.trim(),
        badgeText: editBannerBadge.trim(),
        imageUrl: editBannerImageUrl.trim(),
        linkUrl: editBannerLink.trim(),
        isActive: editBannerActive,
      });
      if (res.banner) {
        setBanners(banners.map(b => b.id === editingBanner.id ? res.banner : b));
        setEditingBanner(null);
      }
    } catch (err: any) {
      alert(err.message || 'فشل حفظ تعديلات البانر');
    }
  };

  const handleToggleBanner = async (bannerId: string, currentStatus: boolean) => {
    try {
      await api.updateAdminBanner(bannerId, { isActive: !currentStatus });
      setBanners(banners.map(b => b.id === bannerId ? { ...b, isActive: !currentStatus } : b));
    } catch (err: any) {
      alert(err.message || 'فشل تعديل حالة البانر');
    }
  };

  const handleDeleteBanner = (bannerId: string) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف الإعلان',
      message: 'هل أنت متأكد من حذف هذا الإعلان نهائياً؟',
      confirmText: 'نعم، حذف الإعلان',
      cancelText: 'تراجع',
      isDanger: true,
      onConfirm: async () => {
        try {
          await api.deleteAdminBanner(bannerId);
          setBanners(banners.filter(b => b.id !== bannerId));
        } catch (err: any) {
          alert(err.message || 'فشل حذف البانر');
        }
      },
    });
  };

  // Promo Code Handlers
  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newPromoCode.trim().toUpperCase();
    if (!cleanCode || cleanCode === 'NULL' || cleanCode === 'UNDEFINED') {
      alert('يرجى إدخال كود خصم صالح');
      return;
    }
    if (newPromoUserMode === 'SPECIFIC' && !newPromoAssignedUserId && !newPromoAssignedPhone.trim()) {
      alert('يرجى اختيار العميل المخصص له الكوبون أو كتابة رقم هاتفه');
      return;
    }
    try {
      const res = await api.createAdminPromoCode({
        code: cleanCode,
        discountType: newPromoType,
        value: parseFloat(newPromoValue) || 10,
        minOrder: parseFloat(newPromoMinOrder) || 0,
        maxUses: newPromoMaxUses.trim() ? parseInt(newPromoMaxUses) : null,
        oncePerUser: newPromoOncePerUser,
        autoApply: newPromoAutoApply,
        showInDeals: newPromoShowInDeals,
        assignedUserId: newPromoUserMode === 'SPECIFIC' ? (newPromoAssignedUserId || null) : null,
        assignedUserPhone: newPromoUserMode === 'SPECIFIC' ? (newPromoAssignedPhone.trim() || null) : null,
        assignedUserName: newPromoUserMode === 'SPECIFIC' ? (newPromoAssignedName.trim() || null) : null,
        applicableBranchIds: newPromoScope === 'SPECIFIC' && newPromoBranchIds.length > 0 ? newPromoBranchIds : null,
      });
      if (res.promoCode) {
        setPromos([res.promoCode, ...promos]);
        setShowAddPromoModal(false);
        setNewPromoCode('');
        setNewPromoValue('15');
        setNewPromoMinOrder('50');
        setNewPromoMaxUses('');
        setNewPromoOncePerUser(false);
        setNewPromoAutoApply(false);
        setNewPromoShowInDeals(true);
        setNewPromoUserMode('ALL');
        setNewPromoAssignedUserId('');
        setNewPromoAssignedPhone('');
        setNewPromoAssignedName('');
        setNewPromoUserSearch('');
        setNewPromoScope('ALL');
        setNewPromoBranchIds([]);
      }
    } catch (err: any) {
      alert(err.message || 'فشل إنشاء كود الخصم');
    }
  };

  const handleOpenEditPromo = (promo: any) => {
    setEditingPromo(promo);
    setEditPromoCode(promo.code || '');
    setEditPromoType(promo.discountType === 'PERCENT' || promo.discountType === 'PERCENTAGE' ? 'PERCENT' : 'FIXED');
    setEditPromoValue(String(promo.value ?? 15));
    setEditPromoMinOrder(String(promo.minOrder ?? 0));
    setEditPromoMaxUses(promo.maxUses ? String(promo.maxUses) : '');
    setEditPromoOncePerUser(Boolean(promo.oncePerUser));
    setEditPromoAutoApply(Boolean(promo.autoApply));
    const hasBoundUser = Boolean(promo.assignedUserId || promo.assignedUserPhone);
    setEditPromoShowInDeals(promo.showInDeals !== undefined ? Boolean(promo.showInDeals) : !hasBoundUser);
    setEditPromoUserMode(hasBoundUser ? 'SPECIFIC' : 'ALL');
    setEditPromoAssignedUserId(promo.assignedUserId || '');
    setEditPromoAssignedPhone(promo.assignedUserPhone || '');
    const matchedStudent = promo.assignedUserId ? students.find((s: any) => s.id === promo.assignedUserId) : null;
    setEditPromoAssignedName(promo.assignedUserName || matchedStudent?.name || '');
    setEditPromoUserSearch('');
    setEditPromoActive(promo.isActive !== false);

    let parsedBranchIds: string[] = [];
    if (promo.applicableBranchIds) {
      try {
        const parsed = JSON.parse(promo.applicableBranchIds);
        if (Array.isArray(parsed)) parsedBranchIds = parsed;
      } catch {
        parsedBranchIds = promo.applicableBranchIds.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
    }
    if (parsedBranchIds.length > 0) {
      setEditPromoScope('SPECIFIC');
      setEditPromoBranchIds(parsedBranchIds);
    } else {
      setEditPromoScope('ALL');
      setEditPromoBranchIds([]);
    }
  };

  const handleSaveEditPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = editPromoCode.trim().toUpperCase();
    if (!editingPromo || !cleanCode || cleanCode === 'NULL' || cleanCode === 'UNDEFINED') return;
    if (editPromoUserMode === 'SPECIFIC' && !editPromoAssignedUserId && !editPromoAssignedPhone.trim()) {
      alert('يرجى اختيار العميل المخصص له الكوبون أو كتابة رقم هاتفه');
      return;
    }
    try {
      const res = await api.updateAdminPromoCode(editingPromo.id, {
        code: cleanCode,
        discountType: editPromoType,
        value: parseFloat(editPromoValue) || 10,
        minOrder: parseFloat(editPromoMinOrder) || 0,
        maxUses: editPromoMaxUses.trim() ? parseInt(editPromoMaxUses) : null,
        oncePerUser: editPromoOncePerUser,
        autoApply: editPromoAutoApply,
        showInDeals: editPromoShowInDeals,
        assignedUserId: editPromoUserMode === 'SPECIFIC' ? (editPromoAssignedUserId || null) : null,
        assignedUserPhone: editPromoUserMode === 'SPECIFIC' ? (editPromoAssignedPhone.trim() || null) : null,
        assignedUserName: editPromoUserMode === 'SPECIFIC' ? (editPromoAssignedName.trim() || null) : null,
        isActive: editPromoActive,
        applicableBranchIds: editPromoScope === 'SPECIFIC' ? editPromoBranchIds : null,
      });
      if (res.promoCode) {
        setPromos(promos.map(p => p.id === editingPromo.id ? res.promoCode : p));
        setEditingPromo(null);
      }
    } catch (err: any) {
      alert(err.message || 'فشل تحديث بيانات الكوبون');
    }
  };

  const handleTogglePromoStatus = async (promoId: string, currentStatus: boolean) => {
    try {
      const res = await api.updateAdminPromoCode(promoId, { isActive: !currentStatus });
      if (res.promoCode) {
        setPromos(promos.map(p => p.id === promoId ? res.promoCode : p));
      }
    } catch (err: any) {
      alert(err.message || 'فشل تغيير حالة الكوبون');
    }
  };

  const handleDeletePromo = (promoId: string) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف كوبون الخصم',
      message: 'هل أنت متأكد من حذف هذا الكوبون بشكل نهائي؟',
      confirmText: 'نعم، احذف',
      cancelText: 'إلغاء',
      isDanger: true,
      onConfirm: async () => {
        try {
          await api.deleteAdminPromoCode(promoId);
          setPromos(promos.filter(p => p.id !== promoId));
        } catch (err: any) {
          alert(err.message || 'فشل حذف الكوبون');
        }
      }
    });
  };

  // Flash Deals Handlers
  const fetchFlashDeals = async () => {
    try {
      const data = await api.getAdminFlashDeals();
      setFlashDealsList(Array.isArray(data) ? data : []);
    } catch (_e) {}
  };

  const loadBranchItemsForDeal = async (bId: string) => {
    if (!bId) {
      setDealBranchItems([]);
      return;
    }
    try {
      const data = await api.getBranchMenu(bId);
      const items: any[] = [];
      if (Array.isArray(data?.categories)) {
        for (const cat of data.categories) {
          for (const item of (cat.items || [])) {
            const rawPrice = item.originalBasePrice ?? item.basePrice ?? item.price ?? item.sizes?.[0]?.price ?? 0;
            items.push({
              ...item,
              price: rawPrice,
              basePrice: rawPrice,
            });
          }
        }
      }
      setDealBranchItems(items);
    } catch {
      setDealBranchItems([]);
    }
  };

  const handleOpenAddFlashDeal = () => {
    setEditingFlashDeal(null);
    setDealTitle('');
    setDealSubtitle('');
    setDealType('COMBO');
    const firstBranchId = branches[0]?.id || '';
    setDealBranchId(firstBranchId);
    setDealMenuItemId('');
    setDealOriginalPrice('');
    setDealDiscountPrice('');
    setDealPromoCode('');
    setDealBadge('عرض البريك 🔥');
    setDealImageUrl('');
    setDealMaxQuantity('30');
    setDealIsUnlimited(false);
    setDealMaxPerUser('');
    setDealIsRecurring(false);
    setDealRecurringDays('ALL');
    setDealDailyStartTime('11:00');
    setDealDailyEndTime('17:00');
    // Default 30 days from now (عرض يدوم شهراً كاملاً حتى لا ينتهي ويختفي العرض بالخطأ)
    const exp = new Date(Date.now() + 30 * 24 * 3600 * 1000);
    const tzOffset = exp.getTimezoneOffset() * 60000;
    setDealExpiresAt(new Date(exp.getTime() - tzOffset).toISOString().slice(0, 16));
    setDealIsActive(true);
    setShowAddFlashDealModal(true);

    if (firstBranchId) {
      loadBranchItemsForDeal(firstBranchId);
    }
  };

  const handleOpenEditFlashDeal = (deal: any) => {
    setEditingFlashDeal(deal);
    setDealTitle(deal.title || '');
    setDealSubtitle(deal.subtitle || '');
    setDealType(deal.dealType || 'COMBO');
    setDealBranchId(deal.branchId || '');
    setDealMenuItemId(deal.menuItemId || '');
    setDealOriginalPrice(deal.originalPrice ? String(deal.originalPrice) : '');
    setDealDiscountPrice(deal.discountPrice ? String(deal.discountPrice) : '');
    setDealPromoCode(deal.promoCode || '');
    setDealBadge(deal.badgeText || 'عرض البريك 🔥');
    setDealImageUrl(deal.imageUrl || '');
    setDealMaxQuantity(deal.maxQuantity ? String(deal.maxQuantity) : '30');
    setDealIsUnlimited(Boolean(deal.isUnlimited || deal.maxQuantity == null));
    setDealMaxPerUser(deal.maxPerUser ? String(deal.maxPerUser) : '');
    setDealIsRecurring(Boolean(deal.isRecurring));
    setDealRecurringDays(deal.recurringDays || 'ALL');
    setDealDailyStartTime(deal.dailyStartTime || '11:00');
    setDealDailyEndTime(deal.dailyEndTime || '17:00');
    
    if (deal.expiresAt) {
      const exp = new Date(deal.expiresAt);
      const tzOffset = exp.getTimezoneOffset() * 60000;
      setDealExpiresAt(new Date(exp.getTime() - tzOffset).toISOString().slice(0, 16));
    } else {
      const exp = new Date(Date.now() + 3 * 3600 * 1000);
      const tzOffset = exp.getTimezoneOffset() * 60000;
      setDealExpiresAt(new Date(exp.getTime() - tzOffset).toISOString().slice(0, 16));
    }

    setDealIsActive(deal.isActive !== false);
    setShowAddFlashDealModal(true);

    if (deal.branchId) {
      loadBranchItemsForDeal(deal.branchId);
    }
  };

  const handleUploadDealImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingDealImage(true);
      const res = await api.uploadImage(file);
      if (res.url) {
        setDealImageUrl(res.url);
      }
    } catch (err: any) {
      alert(err.message || 'فشل رفع صورة العرض');
    } finally {
      setUploadingDealImage(false);
    }
  };

  const handleSaveFlashDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealTitle.trim()) {
      alert('يرجى كتابة عنوان العرض أولاً');
      return;
    }
    if (!dealExpiresAt) {
      alert('يرجى تحديد موعد وتاريخ انتهاء العرض');
      return;
    }

    const cleanPromo = dealPromoCode ? dealPromoCode.trim().toUpperCase() : null;
    const finalDealType = cleanPromo ? dealType : (dealType === 'PROMO' ? 'COMBO' : dealType);

    const payload = {
      title: dealTitle.trim(),
      subtitle: dealSubtitle.trim() || null,
      dealType: finalDealType,
      branchId: dealBranchId || null,
      menuItemId: dealMenuItemId || null,
      originalPrice: dealOriginalPrice ? parseFloat(dealOriginalPrice) : null,
      discountPrice: dealDiscountPrice ? parseFloat(dealDiscountPrice) : null,
      promoCode: cleanPromo,
      badgeText: dealBadge.trim() || 'عرض البريك 🔥',
      imageUrl: dealImageUrl.trim() || null,
      maxQuantity: dealIsUnlimited ? null : (dealMaxQuantity ? parseInt(dealMaxQuantity) : null),
      isUnlimited: dealIsUnlimited,
      maxPerUser: dealMaxPerUser ? parseInt(dealMaxPerUser) : null,
      isRecurring: dealIsRecurring,
      recurringDays: dealRecurringDays,
      dailyStartTime: dealDailyStartTime,
      dailyEndTime: dealDailyEndTime,
      expiresAt: dealExpiresAt ? new Date(dealExpiresAt).toISOString() : new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
      isActive: dealIsActive,
    };

    try {
      if (editingFlashDeal) {
        const res = await api.updateAdminFlashDeal(editingFlashDeal.id, payload);
        if (res.deal) {
          setFlashDealsList(prev => prev.map(d => d.id === editingFlashDeal.id ? res.deal : d));
        }
      } else {
        const res = await api.createAdminFlashDeal(payload);
        if (res.deal) {
          setFlashDealsList(prev => [res.deal, ...prev]);
        }
      }
      setShowAddFlashDealModal(false);
      setEditingFlashDeal(null);
    } catch (err: any) {
      alert(err.message || 'فشل حفظ عرض الفلاش');
    }
  };

  const handleDeleteFlashDeal = (id: string) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف عرض الفلاش',
      message: 'هل أنت متأكد من حذف هذا العرض الموقوت بشكل نهائي؟',
      confirmText: 'نعم، احذف العرض',
      cancelText: 'إلغاء',
      isDanger: true,
      onConfirm: async () => {
        try {
          await api.deleteAdminFlashDeal(id);
          setFlashDealsList(prev => prev.filter(d => d.id !== id));
        } catch (err: any) {
          alert(err.message || 'فشل حذف عرض الفلاش');
        }
      }
    });
  };

  const handleToggleFlashDeal = async (id: string) => {
    try {
      const res = await api.toggleAdminFlashDeal(id);
      setFlashDealsList(prev => prev.map(d => d.id === id ? { ...d, isActive: res.isActive } : d));
    } catch (err: any) {
      alert(err.message || 'فشل تغيير حالة العرض');
    }
  };

  // Student Wallet, Loyalty Points, Notes & Account Block Handlers
  const handleOpenStudentWallet = (student: any) => {
    setEditingStudentWallet(student);
    setEditStudentBalance(String(student.walletBalance ?? 0));
    setEditStudentPoints(String(student.loyaltyPoints ?? 0));
    setEditStudentNotes(student.restaurantNotes || '');
    setEditStudentBlocked(Boolean(student.isBlocked));
    setEditStudentPassword('');
  };

  const handleSaveStudentWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudentWallet) return;
    try {
      setSavingStudentWallet(true);

      if (editStudentPassword.trim()) {
        await api.adminResetUserPassword(editingStudentWallet.id, editStudentPassword.trim());
      }

      const res = await api.updateAdminUserWallet(editingStudentWallet.id, {
        walletBalance: Math.max(0, parseFloat(editStudentBalance) || 0),
        loyaltyPoints: Math.max(0, parseInt(editStudentPoints) || 0),
        restaurantNotes: editStudentNotes.trim(),
        isBlocked: editStudentBlocked,
      });
      if (res.user) {
        setStudents(students.map(s => s.id === editingStudentWallet.id ? { ...s, ...res.user } : s));
        setEditingStudentWallet(null);
      }
    } catch (err: any) {
      alert(err.message || 'فشل تحديث بيانات العميل');
    } finally {
      setSavingStudentWallet(false);
    }
  };

  useEffect(() => {
    if (adminUser) {
      fetchDashboardData();
    }
  }, [adminUser]);

  // Real-time support tickets updates via Socket.IO
  useEffect(() => {
    if (!adminUser) return;
    const socketHost = API_BASE_URL.replace('/api', '');
    const token = localStorage.getItem('admin_token') || localStorage.getItem('customer_token') || '';
    const socket = io(socketHost, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    });

    const onTicketCreated = (newTicket: any) => {
      setSupportTickets((prev) => [newTicket, ...prev.filter((t) => t.id !== newTicket.id)]);
    };

    const onTicketUpdated = (updatedTicket: any) => {
      setSupportTickets((prev) =>
        prev.map((t) => (t.id === updatedTicket.id ? { ...t, ...updatedTicket } : t))
      );
    };

    const onTicketDeleted = (data: { id: string }) => {
      setSupportTickets((prev) => prev.filter((t) => t.id !== data.id));
    };

    socket.on('support_ticket_created', onTicketCreated);
    socket.on('support_ticket_updated', onTicketUpdated);
    socket.on('support_ticket_deleted', onTicketDeleted);

    return () => {
      socket.off('support_ticket_created', onTicketCreated);
      socket.off('support_ticket_updated', onTicketUpdated);
      socket.off('support_ticket_deleted', onTicketDeleted);
      socket.disconnect();
    };
  }, [adminUser]);

  useEffect(() => {
    const handleFlashDealsUpdate = () => {
      fetchFlashDeals();
    };
    window.addEventListener('flash_deals_updated', handleFlashDealsUpdate);
    return () => {
      window.removeEventListener('flash_deals_updated', handleFlashDealsUpdate);
    };
  }, []);

  // Auth Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username: phone.trim(),
          phone: phone.trim(), 
          password: password.trim() 
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تسجيل الدخول');

      if (data.user?.role === 'BRANCH_MANAGER') {
        localStorage.setItem('branch_token', data.token);
        localStorage.setItem('branch_info', JSON.stringify(data.branch || data.user));
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin_user', JSON.stringify(data.user));
        window.location.href = '/manager';
        return;
      }

      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_user', JSON.stringify(data.user));
      localStorage.setItem('customer_token', data.token);
      localStorage.setItem('customer_user', JSON.stringify(data.user));
      setAdminUser(data.user);
    } catch (err: any) {
      setLoginError(err.message || 'بيانات دخول الأدمن غير صحيحة');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_user');
    setAdminUser(null);
  };

  const handleReturnToStudentStore = () => {
    window.location.href = '/';
  };

  // Branch Operations
  const handleToggleStatus = async (branchId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/branches/${branchId}/status`, {
        method: 'PUT',
        headers: getAdminHeaders(),
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      if (!res.ok) throw new Error('فشل تحديث الحالة');
      setBranches(branches.map(b => b.id === branchId ? { ...b, isActive: !currentStatus } : b));
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'خطأ في تحديث حالة الفرع');
    }
  };

  const handleUploadNewLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingNewLogo(true);
      const res = await api.uploadImage(file);
      const targetUrl = res.fileUrl || res.url;
      if (targetUrl) setNewLogoUrl(targetUrl);
    } catch (err: any) {
      alert(err.message || 'فشل رفع لوجو الفرع');
    } finally {
      setUploadingNewLogo(false);
    }
  };

  const handleUploadEditLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingEditLogo(true);
      const res = await api.uploadImage(file);
      const targetUrl = res.fileUrl || res.url;
      if (targetUrl) setEditLogoUrl(targetUrl);
    } catch (err: any) {
      alert(err.message || 'فشل رفع لوجو الفرع');
    } finally {
      setUploadingEditLogo(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    try {
      const formattedAddress = (newLat && newLng)
        ? formatAddressWithCoordinates(newAddress, newLat, newLng)
        : (newAddress.trim() || undefined);

      const res = await fetch(`${API_BASE_URL}/admin/branches`, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          name: newName.trim(),
          slug: newSlug.trim() || undefined,
          phone: newPhone.trim() || undefined,
          logoUrl: newLogoUrl.trim() || undefined,
          address: formattedAddress,
          latitude: newLat ?? undefined,
          longitude: newLng ?? undefined,
          deliveryRadiusKm: 10,
          deliveryFee: parseFloat(newDeliveryFee) || 10,
          username: newUsername.trim() || undefined,
          password: newPassword.trim() || undefined,
          posUsername: newUsername.trim() || undefined,
          posPassword: newPassword.trim() || undefined,
          managerUsername: newManagerUsername.trim() || undefined,
          managerPassword: newManagerPassword.trim() || undefined,
          settingsPassword: newSettingsPassword.trim() || undefined,
          requireCustomerVerification:
            newVerificationMode === 'ENABLED'
              ? true
              : newVerificationMode === 'DISABLED'
              ? false
              : null,
          storeDisplayMode: newStoreDisplayMode,
          recommenderEnabled: newRecommenderEnabled,
          supportPhone: newSupportPhone.trim() || null,
          subscriptionPlan: newSubscriptionPlan,
          subscriptionPrice: newSubscriptionPrice !== '' ? parseFloat(newSubscriptionPrice) || 0 : 0,
          commissionRate: newCommissionRate !== '' ? parseFloat(newCommissionRate) || 0 : 0,
          subscriptionExpiresAt: newSubscriptionExpiresAt.trim() || null,
          subscriptionAutoSuspend: newSubscriptionAutoSuspend,
          subscriptionNotes: newSubscriptionNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل إضافة الفرع');

      setNewName('');
      setNewSlug('');
      setNewPhone('');
      setNewAddress('');
      setNewLat(30.0262);
      setNewLng(31.2088);
      setNewLogoUrl('');
      setNewUsername('');
      setNewPassword('');
      setNewManagerUsername('');
      setNewManagerPassword('');
      setNewSettingsPassword('');
      setNewVerificationMode('INHERIT');
      setNewStoreDisplayMode('RESTAURANT');
      setNewRecommenderEnabled(true);
      setNewSupportPhone('');
      setNewSubscriptionPlan('MONTHLY');
      setNewSubscriptionPrice('');
      setNewCommissionRate('0');
      setNewSubscriptionExpiresAt('');
      setNewSubscriptionAutoSuspend(true);
      setNewSubscriptionNotes('');
      setShowAddBranchModal(false);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء إضافة الفرع');
    }
  };

  // Aggregated delivery zones across all branches for Central Management
  const aggregatedZones = React.useMemo(() => {
    const zoneMap = new Map<string, {
      cleanName: string;
      sampleFullName: string;
      lat: number | null;
      lng: number | null;
      radiusMeters: number | null;
      directions?: DirectionalCoverage | null;
      isDirectional?: boolean;
      branches: {
        branchId: string;
        branchName: string;
        branchLogo?: string | null;
        fee: number;
      }[];
    }>();

    branches.forEach((b: any) => {
      if (Array.isArray(b.deliveryZones)) {
        b.deliveryZones.forEach((z: any) => {
          const geo = extractZoneGeo(z.name);
          const key = geo.cleanName.trim().toLowerCase();
          if (!key) return;
          if (!zoneMap.has(key)) {
            zoneMap.set(key, {
              cleanName: geo.cleanName.trim(),
              sampleFullName: z.name,
              lat: geo.lat ?? null,
              lng: geo.lng ?? null,
              radiusMeters: geo.radiusMeters ?? null,
              directions: geo.directions ?? null,
              isDirectional: Boolean(geo.isDirectional),
              branches: []
            });
          }
          const entry = zoneMap.get(key)!;
          if (!entry.lat && geo.lat) {
            entry.lat = geo.lat ?? null;
            entry.lng = geo.lng ?? null;
            entry.radiusMeters = geo.radiusMeters ?? null;
            entry.directions = geo.directions ?? null;
            entry.isDirectional = Boolean(geo.isDirectional);
            entry.sampleFullName = z.name;
          }
          entry.branches.push({
            branchId: b.id,
            branchName: b.name,
            branchLogo: b.logoUrl,
            fee: z.fee
          });
        });
      }
    });

    return Array.from(zoneMap.values());
  }, [branches]);

  const handleSaveGlobalZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalZoneName.trim()) {
      alert('يرجى كتابة اسم المنطقة أولاً.');
      return;
    }

    const targetBranches = globalZoneTargetType === 'ALL'
      ? branches
      : branches.filter((b: any) => selectedBranchIdsForZone.includes(b.id));

    if (targetBranches.length === 0) {
      alert('يرجى تحديد مطعم واحد على الأقل لربطه بهذه المنطقة.');
      return;
    }

    setSavingGlobalZone(true);
    setGlobalZoneSuccessMsg(null);

    const lat = parseFloat(globalZoneLat);
    const lng = parseFloat(globalZoneLng);
    const radius = parseFloat(globalZoneRadius) || 1500;
    const formattedZoneName = formatZoneWithGeo(
      globalZoneName.trim(),
      !isNaN(lat) ? lat : null,
      !isNaN(lng) ? lng : null,
      radius,
      globalZoneIsDirectional ? globalZoneDirections : null
    );
    const cleanCurrentName = cleanZoneName(globalZoneName.trim()).toLowerCase();

    try {
      let updatedCount = 0;
      for (const branch of targetBranches) {
        const branchFee = parseFloat(branchCustomFees[branch.id] ?? globalDefaultFee) || 15;
        const currentZones: any[] = Array.isArray(branch.deliveryZones) ? [...branch.deliveryZones] : [];
        
        // Remove prior version if updating or matching clean name
        const filteredZones = currentZones.filter(z => {
          const zClean = cleanZoneName(z.name).toLowerCase();
          if (editingGlobalZoneKey && zClean === editingGlobalZoneKey.toLowerCase()) return false;
          if (zClean === cleanCurrentName) return false;
          return true;
        });

        filteredZones.push({
          name: formattedZoneName,
          fee: branchFee
        });

        const res = await fetch(`${API_BASE_URL}/admin/branches/${branch.id}`, {
          method: 'PUT',
          headers: getAdminHeaders(),
          body: JSON.stringify({
            name: branch.name,
            deliveryType: 'ZONES',
            deliveryZones: filteredZones
          })
        });
        if (res.ok) {
          updatedCount++;
        }
      }

      setSavingGlobalZone(false);
      setGlobalZoneSuccessMsg(`تم تطبيق وحفظ منطقة "${globalZoneName.trim()}" بنجاح على ${updatedCount} مطعم!`);
      setTimeout(() => setGlobalZoneSuccessMsg(null), 5000);

      // Reset form
      setGlobalZoneName('');
      setGlobalZoneLat('');
      setGlobalZoneLng('');
      setGlobalZoneRadius('1500');
      setGlobalZoneDirections(null);
      setGlobalZoneIsDirectional(false);
      setShowGlobalZoneGeo(false);
      setEditingGlobalZoneKey(null);
      setSelectedBranchIdsForZone([]);
      setBranchCustomFees({});

      // Refresh dashboard data
      fetchDashboardData();
    } catch (err: any) {
      setSavingGlobalZone(false);
      alert('حدث خطأ أثناء حفظ المنطقة وتطبيقها: ' + (err.message || 'خطأ غير معروف'));
    }
  };

  const handleDeleteGlobalZone = (zoneCleanName: string) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف منطقة التوصيل من كافة المطاعم',
      message: `هل أنت متأكد من رغبتك في حذف منطقة "${zoneCleanName}" من جميع المطاعم المرتبطة بها؟`,
      confirmText: 'نعم، حذف المنطقة',
      cancelText: 'تراجع',
      isDanger: true,
      onConfirm: async () => {
        try {
          const cleanTarget = zoneCleanName.trim().toLowerCase();
          const affectedBranches = branches.filter((b: any) => 
            Array.isArray(b.deliveryZones) && 
            b.deliveryZones.some((z: any) => cleanZoneName(z.name).trim().toLowerCase() === cleanTarget)
          );

          for (const branch of affectedBranches) {
            const updatedZones = branch.deliveryZones.filter(
              (z: any) => cleanZoneName(z.name).trim().toLowerCase() !== cleanTarget
            );
            await fetch(`${API_BASE_URL}/admin/branches/${branch.id}`, {
              method: 'PUT',
              headers: getAdminHeaders(),
              body: JSON.stringify({
                name: branch.name,
                deliveryZones: updatedZones,
                deliveryType: updatedZones.length === 0 ? 'FIXED' : branch.deliveryType
              })
            });
          }

          if (editingGlobalZoneKey?.toLowerCase() === cleanTarget) {
            setEditingGlobalZoneKey(null);
            setGlobalZoneName('');
          }

          fetchDashboardData();
        } catch (err: any) {
          alert('تعذر حذف المنطقة: ' + err.message);
        }
      }
    });
  };

  const handleEditGlobalZone = (masterZone: any) => {
    setEditingGlobalZoneKey(masterZone.cleanName);
    setGlobalZoneName(masterZone.cleanName);
    setGlobalZoneLat(masterZone.lat !== null && masterZone.lat !== undefined ? String(masterZone.lat) : '');
    setGlobalZoneLng(masterZone.lng !== null && masterZone.lng !== undefined ? String(masterZone.lng) : '');
    setGlobalZoneRadius(masterZone.radiusMeters ? String(masterZone.radiusMeters) : '1500');
    setGlobalZoneDirections(masterZone.directions || null);
    setGlobalZoneIsDirectional(Boolean(masterZone.isDirectional));
    setShowGlobalZoneGeo(Boolean(masterZone.lat && masterZone.lng));
    
    const linkedBranchIds = masterZone.branches.map((b: any) => b.branchId);
    if (linkedBranchIds.length === branches.length && branches.length > 0) {
      setGlobalZoneTargetType('ALL');
    } else {
      setGlobalZoneTargetType('SPECIFIC');
    }
    setSelectedBranchIdsForZone(linkedBranchIds);

    const customFees: Record<string, string> = {};
    masterZone.branches.forEach((b: any) => {
      customFees[b.branchId] = String(b.fee);
    });
    setBranchCustomFees(customFees);

    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleOpenEditBranch = (branch: any) => {
    setEditingBranch(branch);
    setEditName(branch.name || '');
    setEditSlug(branch.slug || '');
    setEditPhone(branch.phone || '');
    const coords = extractCoordinatesFromAddress(branch.address);
    setEditLat(coords ? coords.lat : 30.0262);
    setEditLng(coords ? coords.lng : 31.2088);
    setEditAddress(cleanAddressText(branch.address || ''));
    setEditLogoUrl(branch.logoUrl || '');
    setEditDeliveryFee(String(branch.deliveryFee ?? 10));
    setEditDeliveryRadiusKm(branch.deliveryRadiusKm !== undefined && branch.deliveryRadiusKm !== null ? String(branch.deliveryRadiusKm) : '10');
    setEditDeliveryType(branch.deliveryType || 'FIXED');
    setEditDeliveryZones(Array.isArray(branch.deliveryZones) ? branch.deliveryZones : []);
    setEditingZoneIndex(null);
    setNewZoneName('');
    setNewZoneFee('10');
    setNewZoneLat('');
    setNewZoneLng('');
    setNewZoneRadius('1500');
    setNewZoneDirections(null);
    setNewZoneIsDirectional(false);
    setShowZoneGeoSettings(false);
    setIsZonesDropdownOpen(true);
    setEditAllowDelivery(branch.allowDelivery ?? true);
    setEditAllowPickup(branch.allowPickup ?? true);
    setEditOpeningTime(branch.openingTime || '08:00');
    setEditClosingTime(branch.closingTime || '22:00');
    setEditWorkingDays(branch.workingDays || 'SUN,MON,TUE,WED,THU,FRI,SAT');
    setEditOperationalStatus(branch.operationalStatus || 'OPEN');
    const staffUser = branch.users?.find((u: any) => u.role === 'STAFF') || branch.users?.find((u: any) => u.role !== 'MANAGER');
    const managerUser = branch.users?.find((u: any) => u.role === 'MANAGER');
    setEditPosUsername(staffUser?.username || '');
    setEditPosPassword('');
    setEditManagerUsername(managerUser?.username || '');
    setEditManagerPassword('');
    setEditSettingsPassword(branch.settingsPassword || '');
    setEditVerificationMode(
      branch.requireCustomerVerification === true
        ? 'ENABLED'
        : branch.requireCustomerVerification === false
        ? 'DISABLED'
        : 'INHERIT'
    );
    setEditStoreDisplayMode(branch.storeDisplayMode === 'MARKET' ? 'MARKET' : 'RESTAURANT');
    setEditRecommenderEnabled(branch.recommenderEnabled !== false);
    setEditSupportPhone(branch.supportPhone || '');
    setEditSubscriptionPlan(branch.subscriptionPlan || 'FREE');
    setEditSubscriptionPrice(
      branch.subscriptionPrice !== undefined && branch.subscriptionPrice !== null
        ? String(branch.subscriptionPrice)
        : ''
    );
    setEditCommissionRate(
      branch.commissionRate !== undefined && branch.commissionRate !== null
        ? String(branch.commissionRate)
        : '0'
    );
    setEditSubscriptionExpiresAt(
      branch.subscriptionExpiresAt
        ? new Date(branch.subscriptionExpiresAt).toISOString().slice(0, 10)
        : ''
    );
    setEditSubscriptionAutoSuspend(branch.subscriptionAutoSuspend !== false);
    setEditSubscriptionNotes(branch.subscriptionNotes || '');
    setEditCashbackEnabled(branch.cashbackEnabled ?? false);
    setEditCashbackPercentage(String(branch.cashbackPercentage ?? 5));
  };

  const handleSaveEditBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch || !editName.trim()) return;

    try {
      const formattedAddress = (editLat && editLng)
        ? formatAddressWithCoordinates(editAddress, editLat, editLng)
        : (editAddress.trim() || null);

      const res = await fetch(`${API_BASE_URL}/admin/branches/${editingBranch.id}`, {
        method: 'PUT',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          name: editName.trim(),
          slug: editSlug.trim() || null,
          phone: editPhone.trim() || null,
          address: formattedAddress,
          logoUrl: editLogoUrl.trim() || null,
          deliveryFee: parseFloat(editDeliveryFee) || 10,
          deliveryRadiusKm: parseFloat(editDeliveryRadiusKm) || 10,
          deliveryType: editDeliveryType,
          deliveryZones: editDeliveryZones,
          latitude: editLat,
          longitude: editLng,
          allowDelivery: editAllowDelivery,
          allowPickup: editAllowPickup,
          openingTime: editOpeningTime.trim() || '08:00',
          closingTime: editClosingTime.trim() || '22:00',
          workingDays: editWorkingDays.trim() || 'SUN,MON,TUE,WED,THU,FRI,SAT',
          posUsername: editPosUsername.trim() || undefined,
          posPassword: editPosPassword.trim() || undefined,
          managerUsername: editManagerUsername.trim() || undefined,
          managerPassword: editManagerPassword.trim() || undefined,
          settingsPassword: editSettingsPassword.trim() || null,
          requireCustomerVerification:
            editVerificationMode === 'ENABLED'
              ? true
              : editVerificationMode === 'DISABLED'
              ? false
              : null,
          storeDisplayMode: editStoreDisplayMode,
          recommenderEnabled: editRecommenderEnabled,
          supportPhone: editSupportPhone.trim() || null,
          subscriptionPlan: editSubscriptionPlan,
          subscriptionPrice: editSubscriptionPrice !== '' ? parseFloat(editSubscriptionPrice) || 0 : 0,
          commissionRate: editCommissionRate !== '' ? parseFloat(editCommissionRate) || 0 : 0,
          subscriptionExpiresAt: editSubscriptionExpiresAt.trim() || null,
          subscriptionAutoSuspend: editSubscriptionAutoSuspend,
          subscriptionNotes: editSubscriptionNotes.trim() || null,
          operationalStatus: editOperationalStatus,
          cashbackEnabled: editCashbackEnabled,
          cashbackPercentage: parseFloat(editCashbackPercentage) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تحديث بيانات الفرع');
      setEditingBranch(null);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'خطأ في تحديث بيانات الفرع');
    }
  };

  const handleDeleteBranch = (branch: any) => {
    setAdminConfirmDialog({
      isOpen: true,
      title: 'حذف الفرع نهائياً',
      message: `هل أنت متأكد تماماً من رغبتك في حذف فرع "${branch.name}"؟\nسيتم مسح كافة أصنافه وإعداداته نهائياً من المنظومة.`,
      confirmText: 'نعم، حذف الفرع بالكامل',
      cancelText: 'تراجع',
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/admin/branches/${branch.id}`, {
            method: 'DELETE',
            headers: getAdminHeaders(),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'فشل حذف الفرع');
          fetchDashboardData();
        } catch (err: any) {
          alert(err.message || 'خطأ في حذف الفرع');
        }
      },
    });
  };

  const handleOpenPaymentSettings = (branch: any) => {
    setEditingPaymentBranch(branch);
    const p = branch.paymentConfig;
    setCashEnabled(p?.cashEnabled ?? true);
    setVodafoneCashEnabled(p?.vodafoneCashEnabled ?? false);
    setVodafoneCashNumber(p?.vodafoneCashNumber ?? '');
    setInstapayEnabled(p?.instapayEnabled ?? false);
    setInstapayHandle(p?.instapayHandle ?? '');
    setCardEnabled(p?.cardEnabled ?? false);
    const resolvedMode =
      p?.paymentProofMode === 'AFTER_ORDER' ||
      p?.paymentProofMode === 'WITH_DRIVER' ||
      p?.paymentProofMode === 'BEFORE_ORDER'
        ? p.paymentProofMode
        : p?.requirePaymentProof === false
        ? 'WITH_DRIVER'
        : 'BEFORE_ORDER';
    setPaymentProofMode(resolvedMode);
    setRequirePaymentProof(resolvedMode === 'BEFORE_ORDER');
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPaymentBranch) return;

    if (vodafoneCashEnabled && !vodafoneCashNumber.trim()) {
      alert('يرجى كتابة رقم فودافون كاش أو إلغاء تفعيلها');
      return;
    }

    if (instapayEnabled && !instapayHandle.trim()) {
      alert('يرجى كتابة معرف إنستاباي أو إلغاء تفعيلها');
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/admin/branches/${editingPaymentBranch.id}/payment-methods`, {
        method: 'PUT',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          cashEnabled: true, // إجباري دائم
          vodafoneCashEnabled,
          vodafoneCashNumber: vodafoneCashNumber.trim() || null,
          instapayEnabled,
          instapayHandle: instapayHandle.trim() || null,
          cardEnabled,
          requirePaymentProof: paymentProofMode === 'BEFORE_ORDER',
          paymentProofMode,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || data?.message || 'فشل حفظ طرق الدفع');
      setEditingPaymentBranch(null);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.message || 'خطأ في حفظ إعدادات الدفع');
    }
  };

  const handleOpenCredentials = (branch: any) => {
    setEditingCredentialsBranch(branch);
    const staffUser = branch.users?.find((u: any) => u.role === 'STAFF') || branch.users?.[0];
    const managerUser = branch.users?.find((u: any) => u.role === 'MANAGER');
    setCredPosUsername(staffUser?.username || branch.slug || '');
    setCredPosPassword('');
    setCredManagerUsername(managerUser?.username || (branch.slug ? `${branch.slug}_manager` : ''));
    setCredManagerPassword('');
    setCredSettingsPassword(branch.settingsPassword || '');
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCredentialsBranch) return;

    try {
      const res = await fetch(`${API_BASE_URL}/admin/branches/${editingCredentialsBranch.id}/credentials`, {
        method: 'POST',
        headers: getAdminHeaders(),
        body: JSON.stringify({
          posUsername: credPosUsername.trim() || undefined,
          posPassword: credPosPassword.trim() || undefined,
          managerUsername: credManagerUsername.trim() || undefined,
          managerPassword: credManagerPassword.trim() || undefined,
          settingsPassword: credSettingsPassword.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تعيين بيانات الدخول');

      setEditingCredentialsBranch(null);
      fetchDashboardData();
      alert('تم تحديث حسابات الفرع (الكاشير واستقبال الطلبات / مدير المطعم) بنجاح');
    } catch (err: any) {
      alert(err.message || 'خطأ أثناء تحديث بيانات الدخول');
    }
  };

  const handleOpenBlockedCustomers = async (branch: any) => {
    setViewingBlockedBranch(branch);
    try {
      setLoadingBranchBlocked(true);
      const res = await fetch(`${API_BASE_URL}/admin/branches/${branch.id}/blocked-customers`, {
        headers: getAdminHeaders(),
      });
      const data = await res.json();
      setBranchBlockedList(data?.blockedCustomers || []);
    } catch (err: any) {
      alert(err.message || 'فشل جلب قائمة المحظورين للفرع');
    } finally {
      setLoadingBranchBlocked(false);
    }
  };

  const handleAdminUnblockCustomer = async (userId: string, userName: string) => {
    if (!viewingBlockedBranch) return;
    if (!window.confirm(`هل أنت متأكد من فك الحظر عن العميل "${userName}" لمطعم "${viewingBlockedBranch.name}"؟`)) return;

    try {
      setUnblockingBranchUserId(userId);
      const res = await fetch(`${API_BASE_URL}/admin/branches/${viewingBlockedBranch.id}/customers/${userId}/unblock`, {
        method: 'POST',
        headers: getAdminHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل إلغاء الحظر');
      alert(`تم إلغاء الحظر عن العميل "${userName}" بنجاح!`);
      setBranchBlockedList(prev => prev.filter(c => c.userId !== userId));
    } catch (err: any) {
      alert(err.message || 'خطأ أثناء فك الحظر');
    } finally {
      setUnblockingBranchUserId(null);
    }
  };

  const handleAdminUpdateOrderStatus = async (orderId: string, newStatus: string, reason?: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: getAdminHeaders(),
        body: JSON.stringify({ status: newStatus, reason }),
      });
      if (!res.ok) throw new Error('فشل تحديث حالة الطلب');
      fetchDashboardData();
      if (selectedOrderDetails && selectedOrderDetails.id === orderId) {
        setSelectedOrderDetails({ ...selectedOrderDetails, status: newStatus });
      }
    } catch (err: any) {
      alert(err.message || 'خطأ في تحديث الطلب');
    }
  };

  // Filtered lists
  const filteredBranches = branches.filter(b => 
    b.name.toLowerCase().includes(branchSearch.toLowerCase()) ||
    (b.address && b.address.toLowerCase().includes(branchSearch.toLowerCase()))
  );

  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
    const matchesBranch = orderBranchFilter === 'ALL' || o.branchId === orderBranchFilter;
    return matchesStatus && matchesBranch;
  });

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.phone.includes(studentSearch)
  );

  const filteredReviews = reviews.filter((r) => {
    if (reviewBranchFilter !== 'ALL' && r.branchId !== reviewBranchFilter) return false;
    if (reviewRatingFilter === '5' && r.rating !== 5) return false;
    if (reviewRatingFilter === '4' && r.rating !== 4) return false;
    if (reviewRatingFilter === '3' && r.rating !== 3) return false;
    if (reviewRatingFilter === '2' && r.rating !== 2) return false;
    if (reviewRatingFilter === '1' && r.rating !== 1) return false;
    if (reviewRatingFilter === 'LOW' && (r.rating || 0) > 3) return false;
    if (reviewOnlyWithText && (!r.review || !r.review.trim())) return false;
    if (reviewSearchQuery.trim()) {
      const q = reviewSearchQuery.trim().toLowerCase();
      const matchName = (r.customerName || r.user?.name || '').toLowerCase().includes(q);
      const matchPhone = (r.customerPhone || r.user?.phone || '').includes(q);
      const matchOrderNum = String(r.orderNumber || '').includes(q);
      const matchReview = (r.review || '').toLowerCase().includes(q);
      const matchBranch = (r.branch?.name || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchOrderNum && !matchReview && !matchBranch) return false;
    }
    return true;
  });

  const filteredDrivers = drivers.filter(d => {
    const matchesSearch =
      (d.name || '').toLowerCase().includes(driverSearch.toLowerCase()) ||
      (d.phone || '').includes(driverSearch) ||
      (d.username || '').toLowerCase().includes(driverSearch.toLowerCase());
    if (!matchesSearch) return false;

    if (driverScopeFilter === 'GENERAL') return d.isAllBranches;
    if (driverScopeFilter === 'SPECIFIC') return !d.isAllBranches;
    if (driverScopeFilter === 'INACTIVE') return !d.isActive;
    return true;
  });

  // If not logged in, show Full-Screen Admin Login
  if (!adminUser) {
    return (
      <AdminLoginView
        loginError={loginError}
        handleLogin={handleLogin}
        phone={phone}
        setPhone={setPhone}
        password={password}
        setPassword={setPassword}
        loginLoading={loginLoading}
        handleReturnToStudentStore={handleReturnToStudentStore}
      />
    );
  }

  // Logged-in Full-Screen Admin Dashboard
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-purple-600 selection:text-white">
      {/* 1. Top Enterprise Header Bar */}
      <header className="bg-white backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-3 sm:px-8 py-2 sm:py-2.5 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
          {/* Identity */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Logo size="sm" />
            <div className="hidden md:block h-6 w-px bg-slate-100 shrink-0"></div>
            <div className="hidden md:flex items-center gap-2 min-w-0">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap shrink-0">
                لوحة الإدارة المركزية
              </span>
              <span className="text-xs text-slate-500 truncate">
                مرحباً، <span className="font-bold text-slate-900">{adminUser.name}</span>
              </span>
            </div>
          </div>

          {/* Action Tools & Close/Return */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={fetchDashboardData}
              disabled={loading}
              className="h-8 sm:h-9 flex items-center gap-1.5 px-2.5 sm:px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all border border-slate-200 whitespace-nowrap shrink-0"
              title="تحديث البيانات"
            >
              <RotateCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin text-purple-400' : ''}`} />
              <span className="hidden sm:inline">تحديث</span>
            </button>

            {/* زر العودة المباشر لتطبيق العملاء */}
            <button
              onClick={handleReturnToStudentStore}
              className="h-8 sm:h-9 flex items-center gap-1.5 px-3 sm:px-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-600/30 transition-all active:scale-95 whitespace-nowrap shrink-0"
              title="إغلاق والرجوع لتطبيق العملاء"
            >
              <Store className="w-4 h-4 text-white shrink-0" />
              <span className="hidden sm:inline">تطبيق العملاء</span>
            </button>

            <button
              onClick={handleLogout}
              className="w-8 sm:w-9 h-8 sm:h-9 flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200 hover:border-rose-200 shrink-0"
              title="تسجيل الخروج"
            >
              <Power className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 pb-24 sm:pb-8">
        
        <AdminTopBarAndTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          stats={stats}
          students={students}
          scrollTabs={scrollTabs}
          tabsContainerRef={tabsContainerRef}
          branches={branches}
          aggregatedZones={aggregatedZones}
          orders={orders}
          drivers={drivers}
          reviews={reviews}
          banners={banners}
          promos={promos}
          flashDealsList={flashDealsList}
          whatsAppStatus={whatsAppStatus}
          smsOverview={smsOverview}
          supportTickets={supportTickets}
        />


        <React.Suspense fallback={<div className="py-12 text-center text-xs font-bold text-slate-400">جاري تحميل القسم...</div>}>
        <AdminBranchesAndZonesTabs
          activeTab={activeTab}
          branchSearch={branchSearch}
          verificationSettings={verificationSettings}
          setBranchSearch={setBranchSearch}
          setBulkImportBranch={setBulkImportBranch}
          filteredBranches={filteredBranches}
          branches={branches}
          setShowAddBranchModal={setShowAddBranchModal}
          fetchDashboardData={fetchDashboardData}
          getDisplayAddress={getDisplayAddress}
          handleToggleStatus={handleToggleStatus}
          handleDeleteBranch={handleDeleteBranch}
          handleOpenEditBranch={handleOpenEditBranch}
          handleOpenPaymentSettings={handleOpenPaymentSettings}
          handleOpenCredentials={handleOpenCredentials}
          setReorderMenuBranch={setReorderMenuBranch}
          handleOpenBlockedCustomers={handleOpenBlockedCustomers}
          globalZoneSuccessMsg={globalZoneSuccessMsg}
          editingGlobalZoneKey={editingGlobalZoneKey}
          setEditingGlobalZoneKey={setEditingGlobalZoneKey}
          setGlobalZoneName={setGlobalZoneName}
          setGlobalZoneLat={setGlobalZoneLat}
          setGlobalZoneLng={setGlobalZoneLng}
          setSelectedBranchIdsForZone={setSelectedBranchIdsForZone}
          setBranchCustomFees={setBranchCustomFees}
          handleSaveGlobalZone={handleSaveGlobalZone}
          globalZoneName={globalZoneName}
          setLocationPickerTarget={setLocationPickerTarget}
          globalZoneIsDirectional={globalZoneIsDirectional}
          globalZoneDirections={globalZoneDirections}
          handleCaptureGlobalZoneGps={handleCaptureGlobalZoneGps}
          globalZoneGpsLoading={globalZoneGpsLoading}
          globalZoneLat={globalZoneLat}
          globalZoneLng={globalZoneLng}
          globalZoneRadius={globalZoneRadius}
          setGlobalZoneRadius={setGlobalZoneRadius}
          globalZoneTargetType={globalZoneTargetType}
          setGlobalZoneTargetType={setGlobalZoneTargetType}
          selectedBranchIdsForZone={selectedBranchIdsForZone}
          globalDefaultFee={globalDefaultFee}
          setGlobalDefaultFee={setGlobalDefaultFee}
          branchCustomFees={branchCustomFees}
          savingGlobalZone={savingGlobalZone}
          aggregatedZones={aggregatedZones}
          globalZoneSearch={globalZoneSearch}
          setGlobalZoneSearch={setGlobalZoneSearch}
          expandedMasterZoneKey={expandedMasterZoneKey}
          setExpandedMasterZoneKey={setExpandedMasterZoneKey}
          handleEditGlobalZone={handleEditGlobalZone}
          handleDeleteGlobalZone={handleDeleteGlobalZone}
        />

        <AdminOrdersAndFinanceTabs
          activeTab={activeTab}
          orderStatusFilter={orderStatusFilter}
          setOrderStatusFilter={setOrderStatusFilter}
          setShowOrderBranchSelectModal={setShowOrderBranchSelectModal}
          orderBranchFilter={orderBranchFilter}
          branches={branches}
          filteredOrders={filteredOrders}
          setAdminCancellingOrder={setAdminCancellingOrder}
          setAdminCancelReason={setAdminCancelReason}
          handleAdminUpdateOrderStatus={handleAdminUpdateOrderStatus}
          setSelectedOrderDetails={setSelectedOrderDetails}
          fetchFinanceReport={fetchFinanceReport}
          financeLoading={financeLoading}
          exportShiftsToExcel={exportShiftsToExcel}
          financeReportData={financeReportData}
          exportDriversToExcel={exportDriversToExcel}
          exportAllOrdersToExcel={exportAllOrdersToExcel}
          setShowFinanceBranchSelectModal={setShowFinanceBranchSelectModal}
          financeBranchFilter={financeBranchFilter}
          setFinanceStartDate={setFinanceStartDate}
          setFinanceEndDate={setFinanceEndDate}
          financeShowExactHours={financeShowExactHours}
          setFinanceShowExactHours={setFinanceShowExactHours}
          financeStartDate={financeStartDate}
          financeEndDate={financeEndDate}
          financeError={financeError}
          financeSubTab={financeSubTab}
          setFinanceSubTab={setFinanceSubTab}
          setFinanceBranchFilter={setFinanceBranchFilter}
          setFinanceShiftMode={setFinanceShiftMode}
          setSelectedDriverOrdersModal={setSelectedDriverOrdersModal}
        />

        <AdminReviewsAndOperationsTabs
          activeTab={activeTab}
          reviews={reviews}
          reviewsLoading={reviewsLoading}
          fetchReviewsData={fetchReviewsData}
          reviewsStats={reviewsStats}
          reviewRatingFilter={reviewRatingFilter}
          setReviewRatingFilter={setReviewRatingFilter}
          reviewSearchQuery={reviewSearchQuery}
          setReviewSearchQuery={setReviewSearchQuery}
          reviewBranchFilter={reviewBranchFilter}
          setReviewBranchFilter={setReviewBranchFilter}
          branches={branches}
          reviewOnlyWithText={reviewOnlyWithText}
          setReviewOnlyWithText={setReviewOnlyWithText}
          filteredReviews={filteredReviews}
          expandedReviewOrderId={expandedReviewOrderId}
          setExpandedReviewOrderId={setExpandedReviewOrderId}
          setSelectedOrderDetails={setSelectedOrderDetails}
          handleOpenStudentWallet={handleOpenStudentWallet}
          deletingReviewId={deletingReviewId}
          handleDeleteReview={handleDeleteReview}
          drivers={drivers}
          driverSearch={driverSearch}
          setDriverSearch={setDriverSearch}
          driverScopeFilter={driverScopeFilter}
          setDriverScopeFilter={setDriverScopeFilter}
          handleOpenAddDriver={handleOpenAddDriver}
          driversLoading={driversLoading}
          filteredDrivers={filteredDrivers}
          togglingDriverId={togglingDriverId}
          handleToggleDriverActive={handleToggleDriverActive}
          handleOpenEditDriver={handleOpenEditDriver}
          deletingDriverId={deletingDriverId}
          handleDeleteDriver={handleDeleteDriver}
          studentSearch={studentSearch}
          setStudentSearch={setStudentSearch}
          filteredStudents={filteredStudents}
          handleTestSendShiftReport={handleTestSendShiftReport}
          testingShiftReport={testingShiftReport}
          shiftReportTestMsg={shiftReportTestMsg}
          stats={stats}
          setShowAddBannerModal={setShowAddBannerModal}
          banners={banners}
          handleToggleBanner={handleToggleBanner}
          handleOpenEditBanner={handleOpenEditBanner}
          handleDeleteBanner={handleDeleteBanner}
          setShowAddPromoModal={setShowAddPromoModal}
          promos={promos}
          students={students}
          handleTogglePromoStatus={handleTogglePromoStatus}
          handleOpenEditPromo={handleOpenEditPromo}
          handleDeletePromo={handleDeletePromo}
          fetchFlashDeals={fetchFlashDeals}
          handleOpenAddFlashDeal={handleOpenAddFlashDeal}
          flashDealsList={flashDealsList}
          handleToggleFlashDeal={handleToggleFlashDeal}
          handleOpenEditFlashDeal={handleOpenEditFlashDeal}
          handleDeleteFlashDeal={handleDeleteFlashDeal}
        />

        <AdminCommsTabs
          activeTab={activeTab}
          fetchWhatsAppAccounts={fetchWhatsAppAccounts}
          loadingWhatsApp={loadingWhatsApp}
          handleOpenAddWhatsAppAccount={handleOpenAddWhatsAppAccount}
          whatsAppAccounts={whatsAppAccounts}
          setActiveQrAccount={setActiveQrAccount}
          handleOpenEditWhatsAppAccount={handleOpenEditWhatsAppAccount}
          handleDisconnectWhatsAppAccount={handleDisconnectWhatsAppAccount}
          handleDeleteWhatsAppAccount={handleDeleteWhatsAppAccount}
          handleSaveWhatsAppAlertSettings={handleSaveWhatsAppAlertSettings}
          whatsAppAlertSettings={whatsAppAlertSettings}
          setWhatsAppAlertSettings={setWhatsAppAlertSettings}
          handleTestSendShiftReport={handleTestSendShiftReport}
          testingShiftReport={testingShiftReport}
          shiftReportTestMsg={shiftReportTestMsg}
          whatsAppAlertsSaveSuccess={whatsAppAlertsSaveSuccess}
          savingWhatsAppAlerts={savingWhatsAppAlerts}
          loadingWhatsAppAlerts={loadingWhatsAppAlerts}
          smsOverview={smsOverview}
          fetchSmsGatewayOverview={fetchSmsGatewayOverview}
          loadingSmsOverview={loadingSmsOverview}
          smsSubTab={smsSubTab}
          setSmsSubTab={setSmsSubTab}
          handleRegenerateDeviceKey={handleRegenerateDeviceKey}
          regeneratingKey={regeneratingKey}
          handleCopyDeviceKey={handleCopyDeviceKey}
          copiedKeyToast={copiedKeyToast}
          handleSaveChannelMode={handleSaveChannelMode}
          testSmsFeedback={testSmsFeedback}
          handleSendAdminTestSms={handleSendAdminTestSms}
          testSmsPhone={testSmsPhone}
          setTestSmsPhone={setTestSmsPhone}
          testSmsMessage={testSmsMessage}
          setTestSmsMessage={setTestSmsMessage}
          sendingTestSms={sendingTestSms}
          campaignFeedback={campaignFeedback}
          setCampaignFeedback={setCampaignFeedback}
          campaignInputMode={campaignInputMode}
          setCampaignInputMode={setCampaignInputMode}
          registeredCustomersList={registeredCustomersList}
          handleFetchRegisteredCustomers={handleFetchRegisteredCustomers}
          handleExcelUpload={handleExcelUpload}
          uploadedExcelName={uploadedExcelName}
          excelNumbersList={excelNumbersList}
          setUploadedExcelName={setUploadedExcelName}
          setExcelNumbersList={setExcelNumbersList}
          pastedValidNumbers={pastedValidNumbers}
          rawPastedNumbers={rawPastedNumbers}
          setRawPastedNumbers={setRawPastedNumbers}
          loadingRegisteredCustomers={loadingRegisteredCustomers}
          activeTargetNumbers={activeTargetNumbers}
          campaignTitle={campaignTitle}
          setCampaignTitle={setCampaignTitle}
          smsCharCount={smsCharCount}
          smsPartsPerMsg={smsPartsPerMsg}
          campaignMessage={campaignMessage}
          setCampaignMessage={setCampaignMessage}
          totalSmsQuota={totalSmsQuota}
          handleLaunchCampaign={handleLaunchCampaign}
          sendingCampaign={sendingCampaign}
          handleCancelPendingMarketing={handleCancelPendingMarketing}
          cancellingCampaign={cancellingCampaign}
          verificationSettings={verificationSettings}
          savingVerificationSettings={savingVerificationSettings}
          verificationSaveSuccess={verificationSaveSuccess}
          handleToggleGlobalVerification={handleToggleGlobalVerification}
        />

        <AdminSettingsAndSupportTabs
          activeTab={activeTab}
          verificationSettings={verificationSettings}
          loadingVerificationSettings={loadingVerificationSettings}
          savingVerificationSettings={savingVerificationSettings}
          verificationSaveSuccess={verificationSaveSuccess}
          handleToggleGlobalVerification={handleToggleGlobalVerification}
          loyaltySettings={loyaltySettings}
          setLoyaltySettings={setLoyaltySettings}
          handleSaveLoyaltySettings={handleSaveLoyaltySettings}
          loyaltySaveSuccess={loyaltySaveSuccess}
          savingLoyaltySettings={savingLoyaltySettings}
          loadingLoyaltySettings={loadingLoyaltySettings}
          handleChangeAdminPassword={handleChangeAdminPassword}
          showCurrentPassword={showCurrentPassword}
          setShowCurrentPassword={setShowCurrentPassword}
          currentAdminPassword={currentAdminPassword}
          setCurrentAdminPassword={setCurrentAdminPassword}
          showNewPassword={showNewPassword}
          setShowNewPassword={setShowNewPassword}
          newAdminPassword={newAdminPassword}
          setNewAdminPassword={setNewAdminPassword}
          showConfirmPassword={showConfirmPassword}
          setShowConfirmPassword={setShowConfirmPassword}
          confirmAdminPassword={confirmAdminPassword}
          setConfirmAdminPassword={setConfirmAdminPassword}
          passwordChangeError={passwordChangeError}
          passwordChangeSuccess={passwordChangeSuccess}
          passwordChangeLoading={passwordChangeLoading}
          soundSettings={soundSettings}
          setSoundSettings={setSoundSettings}
          handleSaveSoundSettings={handleSaveSoundSettings}
          handlePlaySoundPreview={handlePlaySoundPreview}
          isPlayingPreview={isPlayingPreview}
          handleResetSoundSettings={handleResetSoundSettings}
          handleAudioFileUpload={handleAudioFileUpload}
          uploadingAudio={uploadingAudio}
          audioUploadError={audioUploadError}
          soundSaveSuccess={soundSaveSuccess}
          savingSoundSettings={savingSoundSettings}
          loadingSoundSettings={loadingSoundSettings}
          contactSettings={contactSettings}
          setContactSettings={setContactSettings}
          handleSaveContactChannels={handleSaveContactChannels}
          contactSaveSuccess={contactSaveSuccess}
          savingContactSettings={savingContactSettings}
          loadingContactSettings={loadingContactSettings}
          setFactoryResetPassword={setFactoryResetPassword}
          setFactoryResetError={setFactoryResetError}
          setFactoryResetSuccess={setFactoryResetSuccess}
          setShowFactoryResetModal={setShowFactoryResetModal}
          supportTickets={supportTickets}
          supportFilter={supportFilter}
          setSupportFilter={setSupportFilter}
          fetchSupportTickets={fetchSupportTickets}
          loadingSupportTickets={loadingSupportTickets}
          supportWhatsappInput={supportWhatsappInput}
          setSupportWhatsappInput={setSupportWhatsappInput}
          handleSaveSupportWhatsapp={handleSaveSupportWhatsapp}
          savingSupportWhatsapp={savingSupportWhatsapp}
          supportWhatsappSaveSuccess={supportWhatsappSaveSuccess}
          updatingTicketId={updatingTicketId}
          handleUpdateTicketStatus={handleUpdateTicketStatus}
          handleDeleteTicket={handleDeleteTicket}
        />
        </React.Suspense>
      </main>

      <AdminMobileNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        smsOverview={smsOverview}
        supportTickets={supportTickets}
        whatsAppStatus={whatsAppStatus}
        showMobileMoreMenu={showMobileMoreMenu}
        setShowMobileMoreMenu={setShowMobileMoreMenu}
        branches={branches}
        students={students}
        banners={banners}
        promos={promos}
        reviews={reviews}
        stats={stats}
        loading={loading}
        flashDealsList={flashDealsList}
        drivers={drivers}
        fetchDashboardData={fetchDashboardData}
        handleLogout={handleLogout}
        handleReturnToStudentStore={handleReturnToStudentStore}
        aggregatedZones={aggregatedZones}
      />

      {/* 8. MODALS SECTION */}
      <React.Suspense fallback={null}>
      <AdminBranchModals
        phone={phone}
        password={password}
        branches={branches}
        showAddBranchModal={showAddBranchModal}
        setShowAddBranchModal={setShowAddBranchModal}
        editingBranch={editingBranch}
        setEditingBranch={setEditingBranch}
        editingPaymentBranch={editingPaymentBranch}
        setEditingPaymentBranch={setEditingPaymentBranch}
        editingCredentialsBranch={editingCredentialsBranch}
        setEditingCredentialsBranch={setEditingCredentialsBranch}
        viewingBlockedBranch={viewingBlockedBranch}
        setViewingBlockedBranch={setViewingBlockedBranch}
        branchBlockedList={branchBlockedList}
        loadingBranchBlocked={loadingBranchBlocked}
        unblockingBranchUserId={unblockingBranchUserId}
        bulkImportBranch={bulkImportBranch}
        setBulkImportBranch={setBulkImportBranch}
        reorderMenuBranch={reorderMenuBranch}
        setReorderMenuBranch={setReorderMenuBranch}
        newName={newName}
        setNewName={setNewName}
        newSlug={newSlug}
        setNewSlug={setNewSlug}
        newPhone={newPhone}
        setNewPhone={setNewPhone}
        newAddress={newAddress}
        setNewAddress={setNewAddress}
        newLat={newLat}
        setNewLat={setNewLat}
        newLng={newLng}
        setNewLng={setNewLng}
        detectingNewGps={detectingNewGps}
        setLocationPickerTarget={setLocationPickerTarget}
        newLogoUrl={newLogoUrl}
        uploadingNewLogo={uploadingNewLogo}
        newDeliveryFee={newDeliveryFee}
        setNewDeliveryFee={setNewDeliveryFee}
        newUsername={newUsername}
        setNewUsername={setNewUsername}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        newManagerUsername={newManagerUsername}
        setNewManagerUsername={setNewManagerUsername}
        newManagerPassword={newManagerPassword}
        setNewManagerPassword={setNewManagerPassword}
        newSettingsPassword={newSettingsPassword}
        setNewSettingsPassword={setNewSettingsPassword}
        newVerificationMode={newVerificationMode}
        setNewVerificationMode={setNewVerificationMode}
        newStoreDisplayMode={newStoreDisplayMode}
        setNewStoreDisplayMode={setNewStoreDisplayMode}
        newRecommenderEnabled={newRecommenderEnabled}
        setNewRecommenderEnabled={setNewRecommenderEnabled}
        newSupportPhone={newSupportPhone}
        setNewSupportPhone={setNewSupportPhone}
        newSubscriptionPlan={newSubscriptionPlan}
        setNewSubscriptionPlan={setNewSubscriptionPlan}
        newSubscriptionPrice={newSubscriptionPrice}
        setNewSubscriptionPrice={setNewSubscriptionPrice}
        newCommissionRate={newCommissionRate}
        setNewCommissionRate={setNewCommissionRate}
        newSubscriptionExpiresAt={newSubscriptionExpiresAt}
        setNewSubscriptionExpiresAt={setNewSubscriptionExpiresAt}
        newSubscriptionAutoSuspend={newSubscriptionAutoSuspend}
        setNewSubscriptionAutoSuspend={setNewSubscriptionAutoSuspend}
        newSubscriptionNotes={newSubscriptionNotes}
        setNewSubscriptionNotes={setNewSubscriptionNotes}
        editName={editName}
        setEditName={setEditName}
        editPosUsername={editPosUsername}
        setEditPosUsername={setEditPosUsername}
        editPosPassword={editPosPassword}
        setEditPosPassword={setEditPosPassword}
        editManagerUsername={editManagerUsername}
        setEditManagerUsername={setEditManagerUsername}
        editManagerPassword={editManagerPassword}
        setEditManagerPassword={setEditManagerPassword}
        editSettingsPassword={editSettingsPassword}
        editVerificationMode={editVerificationMode}
        setEditVerificationMode={setEditVerificationMode}
        editStoreDisplayMode={editStoreDisplayMode}
        setEditStoreDisplayMode={setEditStoreDisplayMode}
        editRecommenderEnabled={editRecommenderEnabled}
        setEditRecommenderEnabled={setEditRecommenderEnabled}
        editSupportPhone={editSupportPhone}
        setEditSupportPhone={setEditSupportPhone}
        editSubscriptionPlan={editSubscriptionPlan}
        setEditSubscriptionPlan={setEditSubscriptionPlan}
        editSubscriptionPrice={editSubscriptionPrice}
        setEditSubscriptionPrice={setEditSubscriptionPrice}
        editCommissionRate={editCommissionRate}
        setEditCommissionRate={setEditCommissionRate}
        editSubscriptionExpiresAt={editSubscriptionExpiresAt}
        setEditSubscriptionExpiresAt={setEditSubscriptionExpiresAt}
        editSubscriptionAutoSuspend={editSubscriptionAutoSuspend}
        setEditSubscriptionAutoSuspend={setEditSubscriptionAutoSuspend}
        editSubscriptionNotes={editSubscriptionNotes}
        setEditSubscriptionNotes={setEditSubscriptionNotes}
        globalVerificationEnabled={verificationSettings.requireVerificationOnSignup}
        setEditSettingsPassword={setEditSettingsPassword}
        editCashbackEnabled={editCashbackEnabled}
        setEditCashbackEnabled={setEditCashbackEnabled}
        editCashbackPercentage={editCashbackPercentage}
        setEditCashbackPercentage={setEditCashbackPercentage}
        editSlug={editSlug}
        setEditSlug={setEditSlug}
        editPhone={editPhone}
        setEditPhone={setEditPhone}
        editAddress={editAddress}
        setEditAddress={setEditAddress}
        editLat={editLat}
        setEditLat={setEditLat}
        editLng={editLng}
        setEditLng={setEditLng}
        detectingEditGps={detectingEditGps}
        editLogoUrl={editLogoUrl}
        uploadingEditLogo={uploadingEditLogo}
        editDeliveryFee={editDeliveryFee}
        setEditDeliveryFee={setEditDeliveryFee}
        editDeliveryRadiusKm={editDeliveryRadiusKm}
        setEditDeliveryRadiusKm={setEditDeliveryRadiusKm}
        editDeliveryType={editDeliveryType}
        setEditDeliveryType={setEditDeliveryType}
        editDeliveryZones={editDeliveryZones}
        setEditDeliveryZones={setEditDeliveryZones}
        newZoneName={newZoneName}
        setNewZoneName={setNewZoneName}
        newZoneFee={newZoneFee}
        setNewZoneFee={setNewZoneFee}
        newZoneLat={newZoneLat}
        setNewZoneLat={setNewZoneLat}
        newZoneLng={newZoneLng}
        setNewZoneLng={setNewZoneLng}
        newZoneRadius={newZoneRadius}
        setNewZoneRadius={setNewZoneRadius}
        newZoneDirections={newZoneDirections}
        setNewZoneDirections={setNewZoneDirections}
        newZoneIsDirectional={newZoneIsDirectional}
        setNewZoneIsDirectional={setNewZoneIsDirectional}
        showZoneGeoSettings={showZoneGeoSettings}
        setShowZoneGeoSettings={setShowZoneGeoSettings}
        zoneGpsLoading={zoneGpsLoading}
        editingZoneIndex={editingZoneIndex}
        setEditingZoneIndex={setEditingZoneIndex}
        isZonesDropdownOpen={isZonesDropdownOpen}
        setIsZonesDropdownOpen={setIsZonesDropdownOpen}
        zoneSearchFilter={zoneSearchFilter}
        setZoneSearchFilter={setZoneSearchFilter}
        handleCaptureZoneGps={handleCaptureZoneGps}
        editAllowDelivery={editAllowDelivery}
        setEditAllowDelivery={setEditAllowDelivery}
        editAllowPickup={editAllowPickup}
        setEditAllowPickup={setEditAllowPickup}
        editOpeningTime={editOpeningTime}
        setEditOpeningTime={setEditOpeningTime}
        editClosingTime={editClosingTime}
        setEditClosingTime={setEditClosingTime}
        editWorkingDays={editWorkingDays}
        setEditWorkingDays={setEditWorkingDays}
        editOperationalStatus={editOperationalStatus}
        setEditOperationalStatus={setEditOperationalStatus}
        vodafoneCashEnabled={vodafoneCashEnabled}
        setVodafoneCashEnabled={setVodafoneCashEnabled}
        vodafoneCashNumber={vodafoneCashNumber}
        setVodafoneCashNumber={setVodafoneCashNumber}
        instapayEnabled={instapayEnabled}
        setInstapayEnabled={setInstapayEnabled}
        instapayHandle={instapayHandle}
        setInstapayHandle={setInstapayHandle}
        cardEnabled={cardEnabled}
        setCardEnabled={setCardEnabled}
        requirePaymentProof={requirePaymentProof}
        setRequirePaymentProof={setRequirePaymentProof}
        paymentProofMode={paymentProofMode}
        setPaymentProofMode={setPaymentProofMode}
        credPosUsername={credPosUsername}
        setCredPosUsername={setCredPosUsername}
        credPosPassword={credPosPassword}
        setCredPosPassword={setCredPosPassword}
        credManagerUsername={credManagerUsername}
        setCredManagerUsername={setCredManagerUsername}
        credManagerPassword={credManagerPassword}
        setCredManagerPassword={setCredManagerPassword}
        credSettingsPassword={credSettingsPassword}
        setCredSettingsPassword={setCredSettingsPassword}
        fetchDashboardData={fetchDashboardData}
        handleDetectGpsForNewBranch={handleDetectGpsForNewBranch}
        handleDetectGpsForEditBranch={handleDetectGpsForEditBranch}
        handleUploadNewLogo={handleUploadNewLogo}
        handleUploadEditLogo={handleUploadEditLogo}
        handleCreateBranch={handleCreateBranch}
        handleSaveEditBranch={handleSaveEditBranch}
        handleSavePaymentSettings={handleSavePaymentSettings}
        handleSaveCredentials={handleSaveCredentials}
        handleAdminUnblockCustomer={handleAdminUnblockCustomer}
      />
      <AdminOrderAndMarketingModals
        phone={phone}
        branches={branches}
        students={students}
        showAddBannerModal={showAddBannerModal}
        setShowAddBannerModal={setShowAddBannerModal}
        editingBanner={editingBanner}
        setEditingBanner={setEditingBanner}
        showAddPromoModal={showAddPromoModal}
        setShowAddPromoModal={setShowAddPromoModal}
        editingPromo={editingPromo}
        setEditingPromo={setEditingPromo}
        showAddFlashDealModal={showAddFlashDealModal}
        setShowAddFlashDealModal={setShowAddFlashDealModal}
        editingFlashDeal={editingFlashDeal}
        setEditingFlashDeal={setEditingFlashDeal}
        dealTitle={dealTitle}
        setDealTitle={setDealTitle}
        dealSubtitle={dealSubtitle}
        setDealSubtitle={setDealSubtitle}
        dealType={dealType}
        setDealType={setDealType}
        dealBranchId={dealBranchId}
        setDealBranchId={setDealBranchId}
        dealMenuItemId={dealMenuItemId}
        setDealMenuItemId={setDealMenuItemId}
        dealOriginalPrice={dealOriginalPrice}
        setDealOriginalPrice={setDealOriginalPrice}
        dealDiscountPrice={dealDiscountPrice}
        setDealDiscountPrice={setDealDiscountPrice}
        dealPromoCode={dealPromoCode}
        setDealPromoCode={setDealPromoCode}
        dealBadge={dealBadge}
        setDealBadge={setDealBadge}
        dealImageUrl={dealImageUrl}
        setDealImageUrl={setDealImageUrl}
        dealMaxQuantity={dealMaxQuantity}
        setDealMaxQuantity={setDealMaxQuantity}
        dealExpiresAt={dealExpiresAt}
        setDealExpiresAt={setDealExpiresAt}
        dealIsActive={dealIsActive}
        setDealIsActive={setDealIsActive}
        dealIsUnlimited={dealIsUnlimited}
        setDealIsUnlimited={setDealIsUnlimited}
        dealMaxPerUser={dealMaxPerUser}
        setDealMaxPerUser={setDealMaxPerUser}
        dealIsRecurring={dealIsRecurring}
        setDealIsRecurring={setDealIsRecurring}
        dealRecurringDays={dealRecurringDays}
        setDealRecurringDays={setDealRecurringDays}
        dealDailyStartTime={dealDailyStartTime}
        setDealDailyStartTime={setDealDailyStartTime}
        dealDailyEndTime={dealDailyEndTime}
        setDealDailyEndTime={setDealDailyEndTime}
        dealBranchItems={dealBranchItems}
        uploadingDealImage={uploadingDealImage}
        newBannerTitle={newBannerTitle}
        setNewBannerTitle={setNewBannerTitle}
        newBannerSubtitle={newBannerSubtitle}
        setNewBannerSubtitle={setNewBannerSubtitle}
        newBannerBadge={newBannerBadge}
        setNewBannerBadge={setNewBannerBadge}
        newBannerImageUrl={newBannerImageUrl}
        newBannerLink={newBannerLink}
        setNewBannerLink={setNewBannerLink}
        uploadingBannerImage={uploadingBannerImage}
        editBannerTitle={editBannerTitle}
        setEditBannerTitle={setEditBannerTitle}
        editBannerSubtitle={editBannerSubtitle}
        setEditBannerSubtitle={setEditBannerSubtitle}
        editBannerBadge={editBannerBadge}
        setEditBannerBadge={setEditBannerBadge}
        editBannerImageUrl={editBannerImageUrl}
        editBannerLink={editBannerLink}
        setEditBannerLink={setEditBannerLink}
        editBannerActive={editBannerActive}
        setEditBannerActive={setEditBannerActive}
        uploadingEditBannerImage={uploadingEditBannerImage}
        newPromoCode={newPromoCode}
        setNewPromoCode={setNewPromoCode}
        newPromoType={newPromoType}
        setNewPromoType={setNewPromoType}
        newPromoValue={newPromoValue}
        setNewPromoValue={setNewPromoValue}
        newPromoMinOrder={newPromoMinOrder}
        setNewPromoMinOrder={setNewPromoMinOrder}
        newPromoMaxUses={newPromoMaxUses}
        setNewPromoMaxUses={setNewPromoMaxUses}
        newPromoOncePerUser={newPromoOncePerUser}
        setNewPromoOncePerUser={setNewPromoOncePerUser}
        newPromoAutoApply={newPromoAutoApply}
        setNewPromoAutoApply={setNewPromoAutoApply}
        newPromoShowInDeals={newPromoShowInDeals}
        setNewPromoShowInDeals={setNewPromoShowInDeals}
        newPromoUserMode={newPromoUserMode}
        setNewPromoUserMode={setNewPromoUserMode}
        newPromoAssignedUserId={newPromoAssignedUserId}
        setNewPromoAssignedUserId={setNewPromoAssignedUserId}
        newPromoAssignedPhone={newPromoAssignedPhone}
        setNewPromoAssignedPhone={setNewPromoAssignedPhone}
        newPromoAssignedName={newPromoAssignedName}
        setNewPromoAssignedName={setNewPromoAssignedName}
        newPromoUserSearch={newPromoUserSearch}
        setNewPromoUserSearch={setNewPromoUserSearch}
        newPromoScope={newPromoScope}
        setNewPromoScope={setNewPromoScope}
        newPromoBranchIds={newPromoBranchIds}
        setNewPromoBranchIds={setNewPromoBranchIds}
        editPromoCode={editPromoCode}
        setEditPromoCode={setEditPromoCode}
        editPromoType={editPromoType}
        setEditPromoType={setEditPromoType}
        editPromoValue={editPromoValue}
        setEditPromoValue={setEditPromoValue}
        editPromoMinOrder={editPromoMinOrder}
        setEditPromoMinOrder={setEditPromoMinOrder}
        editPromoMaxUses={editPromoMaxUses}
        setEditPromoMaxUses={setEditPromoMaxUses}
        editPromoOncePerUser={editPromoOncePerUser}
        setEditPromoOncePerUser={setEditPromoOncePerUser}
        editPromoAutoApply={editPromoAutoApply}
        setEditPromoAutoApply={setEditPromoAutoApply}
        editPromoShowInDeals={editPromoShowInDeals}
        setEditPromoShowInDeals={setEditPromoShowInDeals}
        editPromoUserMode={editPromoUserMode}
        setEditPromoUserMode={setEditPromoUserMode}
        editPromoAssignedUserId={editPromoAssignedUserId}
        setEditPromoAssignedUserId={setEditPromoAssignedUserId}
        editPromoAssignedPhone={editPromoAssignedPhone}
        setEditPromoAssignedPhone={setEditPromoAssignedPhone}
        editPromoAssignedName={editPromoAssignedName}
        setEditPromoAssignedName={setEditPromoAssignedName}
        editPromoUserSearch={editPromoUserSearch}
        setEditPromoUserSearch={setEditPromoUserSearch}
        editPromoActive={editPromoActive}
        setEditPromoActive={setEditPromoActive}
        editPromoScope={editPromoScope}
        setEditPromoScope={setEditPromoScope}
        editPromoBranchIds={editPromoBranchIds}
        setEditPromoBranchIds={setEditPromoBranchIds}
        selectedOrderDetails={selectedOrderDetails}
        setSelectedOrderDetails={setSelectedOrderDetails}
        handleUploadBannerImage={handleUploadBannerImage}
        handleUploadEditBannerImage={handleUploadEditBannerImage}
        handleCreateBanner={handleCreateBanner}
        handleSaveEditBanner={handleSaveEditBanner}
        handleCreatePromo={handleCreatePromo}
        handleSaveEditPromo={handleSaveEditPromo}
        loadBranchItemsForDeal={loadBranchItemsForDeal}
        handleUploadDealImage={handleUploadDealImage}
        handleSaveFlashDeal={handleSaveFlashDeal}
      />
      <AdminSystemAndUtilityModals
        phone={phone}
        password={password}
        showAddWhatsAppModal={showAddWhatsAppModal}
        setShowAddWhatsAppModal={setShowAddWhatsAppModal}
        editingWhatsAppAccount={editingWhatsAppAccount}
        activeQrAccount={activeQrAccount}
        setActiveQrAccount={setActiveQrAccount}
        waAccName={waAccName}
        setWaAccName={setWaAccName}
        waAccSendOtp={waAccSendOtp}
        setWaAccSendOtp={setWaAccSendOtp}
        waAccSendAdminAlerts={waAccSendAdminAlerts}
        setWaAccSendAdminAlerts={setWaAccSendAdminAlerts}
        waAccSendCustomerOrders={waAccSendCustomerOrders}
        setWaAccSendCustomerOrders={setWaAccSendCustomerOrders}
        waAccBranchId={waAccBranchId}
        setWaAccBranchId={setWaAccBranchId}
        waAccIsDefault={waAccIsDefault}
        setWaAccIsDefault={setWaAccIsDefault}
        showFactoryResetModal={showFactoryResetModal}
        setShowFactoryResetModal={setShowFactoryResetModal}
        factoryResetPassword={factoryResetPassword}
        setFactoryResetPassword={setFactoryResetPassword}
        factoryResetLoading={factoryResetLoading}
        factoryResetError={factoryResetError}
        setFactoryResetError={setFactoryResetError}
        factoryResetSuccess={factoryResetSuccess}
        branches={branches}
        orders={orders}
        students={students}
        setStudents={setStudents}
        orderBranchFilter={orderBranchFilter}
        setOrderBranchFilter={setOrderBranchFilter}
        showAddDriverModal={showAddDriverModal}
        setShowAddDriverModal={setShowAddDriverModal}
        editingDriver={editingDriver}
        driverName={driverName}
        setDriverName={setDriverName}
        driverPhone={driverPhone}
        setDriverPhone={setDriverPhone}
        driverUsername={driverUsername}
        setDriverUsername={setDriverUsername}
        driverPassword={driverPassword}
        setDriverPassword={setDriverPassword}
        driverIsAllBranches={driverIsAllBranches}
        setDriverIsAllBranches={setDriverIsAllBranches}
        driverSelectedBranchIds={driverSelectedBranchIds}
        setDriverSelectedBranchIds={setDriverSelectedBranchIds}
        driverIsActive={driverIsActive}
        setDriverIsActive={setDriverIsActive}
        savingDriver={savingDriver}
        driverFormError={driverFormError}
        adminCancellingOrder={adminCancellingOrder}
        setAdminCancellingOrder={setAdminCancellingOrder}
        adminCancelReason={adminCancelReason}
        setAdminCancelReason={setAdminCancelReason}
        adminConfirmDialog={adminConfirmDialog}
        setAdminConfirmDialog={setAdminConfirmDialog}
        financeBranchFilter={financeBranchFilter}
        setFinanceBranchFilter={setFinanceBranchFilter}
        selectedDriverOrdersModal={selectedDriverOrdersModal}
        setSelectedDriverOrdersModal={setSelectedDriverOrdersModal}
        editingStudentWallet={editingStudentWallet}
        setEditingStudentWallet={setEditingStudentWallet}
        editStudentBalance={editStudentBalance}
        setEditStudentBalance={setEditStudentBalance}
        editStudentPoints={editStudentPoints}
        setEditStudentPoints={setEditStudentPoints}
        editStudentNotes={editStudentNotes}
        setEditStudentNotes={setEditStudentNotes}
        editStudentBlocked={editStudentBlocked}
        setEditStudentBlocked={setEditStudentBlocked}
        editStudentPassword={editStudentPassword}
        setEditStudentPassword={setEditStudentPassword}
        savingStudentWallet={savingStudentWallet}
        showOrderBranchSelectModal={showOrderBranchSelectModal}
        setShowOrderBranchSelectModal={setShowOrderBranchSelectModal}
        showFinanceBranchSelectModal={showFinanceBranchSelectModal}
        setShowFinanceBranchSelectModal={setShowFinanceBranchSelectModal}
        showAdminExitDialog={showAdminExitDialog}
        setShowAdminExitDialog={setShowAdminExitDialog}
        newAddress={newAddress}
        setNewAddress={setNewAddress}
        newLat={newLat}
        setNewLat={setNewLat}
        newLng={newLng}
        setNewLng={setNewLng}
        locationPickerTarget={locationPickerTarget}
        setLocationPickerTarget={setLocationPickerTarget}
        editName={editName}
        editAddress={editAddress}
        setEditAddress={setEditAddress}
        editLat={editLat}
        setEditLat={setEditLat}
        editLng={editLng}
        setEditLng={setEditLng}
        newZoneName={newZoneName}
        setNewZoneName={setNewZoneName}
        newZoneLat={newZoneLat}
        setNewZoneLat={setNewZoneLat}
        newZoneLng={newZoneLng}
        setNewZoneLng={setNewZoneLng}
        newZoneRadius={newZoneRadius}
        setNewZoneRadius={setNewZoneRadius}
        newZoneDirections={newZoneDirections}
        setNewZoneDirections={setNewZoneDirections}
        setNewZoneIsDirectional={setNewZoneIsDirectional}
        setShowZoneGeoSettings={setShowZoneGeoSettings}
        globalZoneName={globalZoneName}
        setGlobalZoneName={setGlobalZoneName}
        globalZoneLat={globalZoneLat}
        setGlobalZoneLat={setGlobalZoneLat}
        globalZoneLng={globalZoneLng}
        setGlobalZoneLng={setGlobalZoneLng}
        globalZoneRadius={globalZoneRadius}
        setGlobalZoneRadius={setGlobalZoneRadius}
        globalZoneDirections={globalZoneDirections}
        setGlobalZoneDirections={setGlobalZoneDirections}
        setGlobalZoneIsDirectional={setGlobalZoneIsDirectional}
        setShowGlobalZoneGeo={setShowGlobalZoneGeo}
        handleSaveDriver={handleSaveDriver}
        handleSaveWhatsAppAccount={handleSaveWhatsAppAccount}
        handleRefreshWhatsAppQr={handleRefreshWhatsAppQr}
        handleExecuteFactoryReset={handleExecuteFactoryReset}
        handleSaveStudentWallet={handleSaveStudentWallet}
        handleLogout={handleLogout}
        handleAdminUpdateOrderStatus={handleAdminUpdateOrderStatus}
      />
      </React.Suspense>

    </div>
  );
};
