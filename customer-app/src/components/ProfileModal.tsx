import React, { useState, useEffect } from 'react';
import { 
  User, 
  ArrowRight,
  MapPin, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  Phone, 
  CheckCircle2, 
  AlertCircle,
  Edit2,
  Wallet,
  Sparkles,
  ArrowLeftRight,
  Bell,
  BellRing,
  Gift,
  Navigation,
  Headphones,
  LifeBuoy,
  ShieldAlert,
  MessageCircle,
  MessageSquarePlus,
  Send,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Receipt,
  Clock,
  RotateCw,
  ShieldCheck,
  Store,
  Inbox
} from 'lucide-react';
import { api, updateCustomerUserForScope, clearCustomerSessionForScope } from '../services/api';
import { 
  getNotificationPermissionState, 
  requestPushPermission, 
  sendWebNotification 
} from '../services/notifications';
import { 
  getNearestLocationName, 
  formatAddressWithCoordinates, 
  formatAddressWithZone,
  extractZoneFromAddress,
  cleanAddressText,
  getDisplayAddress,
  extractCoordinatesFromAddress,
  type SavedAddressZone,
} from '../services/campusLocations';

const SUPPORT_CATEGORIES = [
  { id: 'ORDER_ISSUE', label: 'مشكلة في طلب سابق', desc: 'تأخر في الاستلام، نقص في الوجبة، أو طلب غير صحيح', icon: '🛍️' },
  { id: 'PAYMENT_ISSUE', label: 'الدفع أو المحفظة', desc: 'خصم خاطئ، رصيد المحفظة، أو استرداد المبلغ', icon: '💳' },
  { id: 'TECH_ISSUE', label: 'عطل تقني في التطبيق', desc: 'مشكلة فنية، شاشة لا تستجيب، أو تعليق في النظام', icon: '⚙️' },
  { id: 'GENERAL', label: 'استفسار عام ومساعدة', desc: 'سؤال حول الخدمة، مواعيد العمل، أو شروط التوصيل', icon: '❓' },
  { id: 'SUGGESTION', label: 'اقتراح وتطوير', desc: 'فكرة أو ميزة ترغب في إضافتها لتطوير التطبيق', icon: '💡' },
] as const;

import { ProfileWalletAndAddressesSection } from './profile/ProfileWalletAndAddressesSection';
import { ProfileSupportAndDeleteModals } from './profile/ProfileSupportAndDeleteModals';
interface ProfileModalProps {
  user: any;
  branch?: any | null;
  globalLoyaltyEnabled?: boolean;
  socket?: any;
  onUpdateUser: (updatedUser: any) => void;
  onClose: () => void;
  onLogout?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  user,
  branch,
  globalLoyaltyEnabled,
  socket,
  onUpdateUser,
  onClose,
  onLogout,
}) => {
  const [name, setName] = useState(user.name || '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);

  // Wallet & Loyalty Points State
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(user.loyaltyPoints || 0);
  const [walletBalance, setWalletBalance] = useState<number>(user.walletBalance || 0);
  const [rewardHistory, setRewardHistory] = useState<any[]>([]);
  const [convertingPoints, setConvertingPoints] = useState(false);
  const [walletMessage, setWalletMessage] = useState<string | null>(null);
  const [loyaltySettings, setLoyaltySettings] = useState<{
    enabled: boolean;
    pointsPerPound: number;
    pointsRedemptionRate: number;
    minPointsToRedeem: number;
    welcomePoints: number;
  }>({
    enabled: false,
    pointsPerPound: 0.1,
    pointsRedemptionRate: 1,
    minPointsToRedeem: 50,
    welcomePoints: 0,
  });

  const effectiveLoyaltyEnabled =
    globalLoyaltyEnabled !== undefined ? Boolean(globalLoyaltyEnabled) : Boolean(loyaltySettings.enabled);
  const isPointsActive =
    effectiveLoyaltyEnabled &&
    (branch ? Boolean(branch.cashbackEnabled && Number(branch.cashbackPercentage ?? 0) > 0) : true);

  // Push Notification State
  const [notifPermission, setNotifPermission] = useState<string>(getNotificationPermissionState());

  const [addresses, setAddresses] = useState<any[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [editingAddressZone, setEditingAddressZone] = useState<SavedAddressZone | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectingGps, setDetectingGps] = useState(false);
  const [capturedGps, setCapturedGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsSuccessMsg, setGpsSuccessMsg] = useState<string | null>(null);

  // Support Ticket State
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [supportModalTab, setSupportModalTab] = useState<'NEW' | 'LIST'>('NEW');
  const [supportCategory, setSupportCategory] = useState<'GENERAL' | 'ORDER_ISSUE' | 'PAYMENT_ISSUE' | 'TECH_ISSUE' | 'SUGGESTION'>('GENERAL');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportOrderNumber, setSupportOrderNumber] = useState('');
  const [sendingSupport, setSendingSupport] = useState(false);
  const [supportSuccessMsg, setSupportSuccessMsg] = useState<string | null>(null);
  const [supportErrorMsg, setSupportErrorMsg] = useState<string | null>(null);
  const [supportWhatsappData, setSupportWhatsappData] = useState<{ whatsappPhone: string; whatsappUrl: string }>({
    whatsappPhone: '01016629986',
    whatsappUrl: 'https://wa.me/201016629986',
  });

  const formatWhatsAppFromPhone = (rawPhone?: string | null) => {
    const trimmed = String(rawPhone || '').trim();
    if (!trimmed) return null;
    let clean = trimmed.replace(/\D/g, '');
    if (clean.startsWith('0')) clean = '2' + clean;
    else if (!clean.startsWith('2') && clean.length === 10) clean = '20' + clean;
    if (!clean) return null;
    return {
      whatsappPhone: trimmed,
      whatsappUrl: `https://wa.me/${clean}`,
    };
  };

  const branchSupportContact = branch ? formatWhatsAppFromPhone(branch.supportPhone || branch.phone) : null;
  const effectiveSupportContact = branchSupportContact
    ? {
        ...branchSupportContact,
        branchName: branch?.name || '',
        isBranchSpecific: true,
      }
    : {
        ...supportWhatsappData,
        branchName: branch?.name || '',
        isBranchSpecific: Boolean(branch?.name),
      };

  // Customer Tickets History State
  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [loadingMyTickets, setLoadingMyTickets] = useState<boolean>(false);

  const fetchMyTickets = async () => {
    try {
      setLoadingMyTickets(true);
      const data = await api.getMySupportTickets(branch?.id);
      setMyTickets(data || []);
    } catch (err) {
      console.error('Failed to load my support tickets:', err);
    } finally {
      setLoadingMyTickets(false);
    }
  };

  useEffect(() => {
    fetchMyTickets();
  }, [branch?.id]);

  // الاستماع اللحظي لتحديثات وتذاكر الدعم الفني
  useEffect(() => {
    if (!socket) return;
    const onTicketCreated = (newTicket: any) => {
      if (newTicket && (newTicket.userId === user?.id || newTicket.userPhone === user?.phone)) {
        setMyTickets(prev => [newTicket, ...prev.filter(t => t.id !== newTicket.id)]);
      }
    };
    const onTicketUpdated = (updatedTicket: any) => {
      if (updatedTicket && (updatedTicket.userId === user?.id || updatedTicket.userPhone === user?.phone)) {
        setMyTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      }
    };
    const onTicketDeleted = (data: { id: string }) => {
      if (data?.id) {
        setMyTickets(prev => prev.filter(t => t.id !== data.id));
      }
    };

    socket.on('support_ticket_created', onTicketCreated);
    socket.on('support_ticket_updated', onTicketUpdated);
    socket.on('support_ticket_deleted', onTicketDeleted);

    return () => {
      socket.off('support_ticket_created', onTicketCreated);
      socket.off('support_ticket_updated', onTicketUpdated);
      socket.off('support_ticket_deleted', onTicketDeleted);
    };
  }, [socket, user?.id, user?.phone]);

  const isOrderRequired = supportCategory === 'ORDER_ISSUE' || supportCategory === 'PAYMENT_ISSUE';

  // Customer Orders for Support Modal Combobox
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [loadingCustomerOrders, setLoadingCustomerOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isOrderDropdownOpen, setIsOrderDropdownOpen] = useState(false);
  const [manualOrderInputMode, setManualOrderInputMode] = useState(false);

  // Fetch customer orders when ORDER_ISSUE or PAYMENT_ISSUE is selected
  useEffect(() => {
    if (showSupportModal && isOrderRequired && customerOrders.length === 0 && !loadingCustomerOrders) {
      setLoadingCustomerOrders(true);
      api.getMyOrders()
        .then((orders) => {
          if (Array.isArray(orders)) {
            const scoped = branch?.id ? orders.filter((o: any) => o.branchId === branch.id) : orders;
            setCustomerOrders(scoped);
          }
        })
        .catch((err) => {
          console.error('Failed to load orders for support combobox:', err);
        })
        .finally(() => {
          setLoadingCustomerOrders(false);
        });
    }
  }, [showSupportModal, isOrderRequired]);

  const handleSelectOrder = (order: any) => {
    setSelectedOrder(order);
    setSupportOrderNumber(String(order.orderNumber));
    setIsOrderDropdownOpen(false);
    setManualOrderInputMode(false);
    if (!supportSubject.trim() || supportSubject.startsWith('مشكلة في طلب')) {
      const branchName = order.branch?.name ? ` (${order.branch.name})` : '';
      setSupportSubject(`مشكلة في طلب #${order.orderNumber}${branchName}`);
    }
  };

  // Delete Account State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);

  // Disable background scrolling when ProfileModal opens, restore when it closes
  useEffect(() => {
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.classList.remove('modal-open');
      document.body.classList.remove('modal-open');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
      document.body.style.overscrollBehavior = '';
    };
  }, []);

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) {
      setSupportErrorMsg('يرجى كتابة عنوان المشكلة وتفاصيل الرسالة.');
      return;
    }
    if (isOrderRequired && !supportOrderNumber.trim()) {
      setSupportErrorMsg('يرجى اختيار وتحديد الطلب المعني بهذه المشكلة من القائمة لمتابعة الشكوى وحلها (حقل إجباري).');
      return;
    }
    try {
      setSendingSupport(true);
      setSupportErrorMsg(null);
      const res = await api.submitSupportTicket({
        category: supportCategory,
        subject: supportSubject.trim(),
        message: supportMessage.trim(),
        orderNumber: supportOrderNumber.trim() || undefined,
        branchId: branch?.id || undefined,
      });
      setSupportSuccessMsg(res.message || 'تم إرسال بلاغك لإدارة المنظومة بنجاح!');
      if (res.ticket) {
        setMyTickets(prev => [res.ticket, ...prev.filter(t => t.id !== res.ticket.id)]);
      }
      setSupportSubject('');
      setSupportMessage('');
      setSupportOrderNumber('');
      setSelectedOrder(null);
      setIsOrderDropdownOpen(false);
      setManualOrderInputMode(false);
      setTimeout(() => {
        setSupportSuccessMsg(null);
        setSupportModalTab('LIST');
      }, 1300);
    } catch (err: any) {
      setSupportErrorMsg(err.message || 'فشل إرسال رسالة الدعم');
    } finally {
      setSendingSupport(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    try {
      setDeletingAccount(true);
      setDeleteAccountError(null);
      await api.deleteAccount();
      alert('تم حذف حسابك وعناوينك بنجاح.');
      if (onLogout) {
        onLogout();
      } else {
        clearCustomerSessionForScope(user?.branchId);
        window.location.reload();
      }
      onClose();
    } catch (err: any) {
      setDeleteAccountError(err.message || 'فشل حذف الحساب');
    } finally {
      setDeletingAccount(false);
    }
  };

  // تحميل العناوين والبيانات المالية للمحفظة
  const loadProfileData = async () => {
    try {
      setLoadingAddresses(true);
      const [addrData, walletData, supportData, pubLoyalty] = await Promise.all([
        api.getAddresses().catch(() => []),
        api.getWallet().catch(() => null),
        api.getPublicSupportContact().catch(() => null),
        api.getPublicLoyaltySettings().catch(() => null),
      ]);
      setAddresses(Array.isArray(addrData) ? addrData : []);
      if (supportData?.whatsappUrl) {
        setSupportWhatsappData({
          whatsappPhone: supportData.whatsappPhone || '01016629986',
          whatsappUrl: supportData.whatsappUrl,
        });
      }
      if (walletData) {
        setLoyaltyPoints(walletData.loyaltyPoints ?? 0);
        setWalletBalance(walletData.walletBalance ?? 0);
        setRewardHistory(walletData.history || []);
        if (walletData.settings) {
          setLoyaltySettings(walletData.settings);
        } else if (pubLoyalty) {
          setLoyaltySettings(pubLoyalty);
        }
        const mergedUser = {
          ...user,
          loyaltyPoints: walletData.loyaltyPoints ?? 0,
          walletBalance: walletData.walletBalance ?? 0,
        };
        onUpdateUser(mergedUser);
        updateCustomerUserForScope(mergedUser, user?.branchId);
      } else if (pubLoyalty) {
        setLoyaltySettings(pubLoyalty);
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    loadProfileData();
  }, []);

  const handleConvertPoints = async () => {
    if (loyaltyPoints <= 0) return;
    try {
      setConvertingPoints(true);
      setError(null);
      setWalletMessage(null);
      const res = await api.convertPointsToWallet();
      if (res.user) {
        setLoyaltyPoints(res.user.loyaltyPoints);
        setWalletBalance(res.user.walletBalance);
        onUpdateUser(res.user);
        updateCustomerUserForScope(res.user, res.user?.branchId || user?.branchId);
        setWalletMessage(res.message || 'تم تحويل النقاط إلى رصيد محفظة بنجاح!');
      }
    } catch (err: any) {
      setError(err.message || 'فشل تحويل النقاط');
    } finally {
      setConvertingPoints(false);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestPushPermission();
    setNotifPermission(getNotificationPermissionState());
    if (granted) {
      sendWebNotification(
        '🔔 تم تفعيل إشعارات UniFood!',
        'ستصلك تنبيهات فورية بحالة طلبك وكود الاستلام حتى لو كان المتصفح في الخلفية.',
        '/'
      );
    }
  };

  const handleSaveName = async () => {
    if (!name.trim()) return;
    try {
      setSavingName(true);
      setError(null);
      const res = await api.updateProfile(name.trim());
      if (res.user) {
        onUpdateUser(res.user);
        updateCustomerUserForScope(res.user, res.user?.branchId || user?.branchId);
        setIsEditingName(false);
      }
    } catch (err: any) {
      setError(err.message || 'فشل تحديث الاسم');
    } finally {
      setSavingName(false);
    }
  };

  const handleDetectGpsLocation = (options?: { silent?: boolean }): Promise<{ lat: number; lng: number } | null> => {
    const silent = options?.silent ?? false;
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        if (!silent) {
          setError('خاصية تحديد الموقع الجغرافي غير مدعومة على هذا الجهاز أو المتصفح.');
        }
        resolve(null);
        return;
      }

      setDetectingGps(true);
      if (!silent) setGpsSuccessMsg(null);

      const onGeoSuccess = async (pos: GeolocationPosition) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCapturedGps({ lat, lng });
        try {
          const place = await getNearestLocationName(lat, lng);
          setNewTitle((prev) => (prev.trim() ? prev : place.title));
          setNewDetails((prev) => {
            const cleanPrev = cleanAddressText(prev);
            return formatAddressWithCoordinates(cleanPrev || place.details || place.title, lat, lng);
          });
          setGpsSuccessMsg(`✓ تم ربط موقعك بالـ GPS تلقائياً [${place.title}] مع العنوان المكتوب`);
        } catch (_) {
          setNewTitle((prev) => (prev.trim() ? prev : 'موقعي الحالي'));
          setNewDetails((prev) => {
            const cleanPrev = cleanAddressText(prev);
            return formatAddressWithCoordinates(cleanPrev || 'موقعي الحالي عبر الـ GPS', lat, lng);
          });
          setGpsSuccessMsg('✓ تم ربط موقعك عبر الـ GPS مع العنوان المكتوب');
        } finally {
          setDetectingGps(false);
          resolve({ lat, lng });
        }
      };

      const onGeoFallback = (initialErr?: GeolocationPositionError) => {
        navigator.geolocation.getCurrentPosition(
          onGeoSuccess,
          (fallbackErr) => {
            setDetectingGps(false);
            const errCode = fallbackErr?.code || initialErr?.code;
            if (!silent) {
              if (errCode === 1) {
                setError('تم رفض إذن الوصول للموقع. يُرجى تفعيل صلاحية الـ GPS لربط العنوان المكتوب بالخريطة.');
              } else {
                setError('تعذر تحديد إشارة الـ GPS اللحظية. يرجى التأكد من تفعيل الـ GPS في هاتفك.');
              }
            }
            resolve(null);
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      };

      navigator.geolocation.getCurrentPosition(
        onGeoSuccess,
        onGeoFallback,
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 15000 }
      );
    });
  };

  useEffect(() => {
    if (showAddAddress && !capturedGps && !editingAddressId) {
      handleDetectGpsLocation({ silent: true });
    }
  }, [showAddAddress, editingAddressId]);

  const handleStartEditAddress = (addr: any) => {
    if (!addr) return;
    setError(null);
    setEditingAddressId(addr.id);
    setEditingAddressZone(extractZoneFromAddress(addr.details));
    const existingCoords = extractCoordinatesFromAddress(addr.details);
    setCapturedGps(existingCoords || null);
    setNewTitle(addr.title || '');
    setNewDetails(cleanAddressText(addr.details));
    setIsDefault(Boolean(addr.isDefault));
    setGpsSuccessMsg(
      existingCoords ? '✓ هذا العنوان مربوط بموقع GPS محفوظ (يمكنك تحديثه إن رغبت)' : null
    );
    setShowAddAddress(true);
  };

  const handleCancelEditAddress = () => {
    setShowAddAddress(false);
    setEditingAddressId(null);
    setEditingAddressZone(null);
    setNewTitle('');
    setNewDetails('');
    setIsDefault(false);
    setGpsSuccessMsg(null);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !cleanAddressText(newDetails).trim()) return;

    try {
      setSavingAddress(true);
      setError(null);

      let coords = extractCoordinatesFromAddress(newDetails) || capturedGps;
      if (!coords) {
        coords = await handleDetectGpsLocation({ silent: false });
      }
      if (!coords) {
        setError('لازم يتم التقاط موقعك بالـ GPS بجانب العنوان المكتوب حتى يظهر مكانك للكابتن على الخريطة.');
        setSavingAddress(false);
        return;
      }

      const finalDetailsWithGps = formatAddressWithCoordinates(
        cleanAddressText(newDetails) || newTitle.trim(),
        coords.lat,
        coords.lng
      );

      const finalDetailsToSave = editingAddressZone
        ? formatAddressWithZone(
            finalDetailsWithGps,
            editingAddressZone.zoneName,
            editingAddressZone.isCustom
          )
        : finalDetailsWithGps;

      if (editingAddressId) {
        const updated = await api.updateAddress(
          editingAddressId,
          newTitle.trim(),
          finalDetailsToSave,
          isDefault
        );
        setAddresses((prev) =>
          prev.map((a) => {
            if (a.id === editingAddressId) return updated;
            return isDefault ? { ...a, isDefault: false } : a;
          })
        );
      } else {
        const created = await api.addAddress(newTitle.trim(), finalDetailsToSave, isDefault);
        setAddresses((prev) => [
          created,
          ...(isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev),
        ]);
      }

      handleCancelEditAddress();
    } catch (err: any) {
      setError(err.message || 'فشل حفظ العنوان');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await api.deleteAddress(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch (err: any) {
      alert(err.message || 'فشل حذف العنوان');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 w-full h-full overflow-hidden animate-fadeIn" dir="rtl">
      {/* Top Sticky Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-white border-b border-slate-200/80 shadow-2xs sticky top-0 z-20 shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-slate-600" />
            <span className="text-xs font-black">رجوع</span>
          </button>
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold shadow-2xs border border-indigo-100/70">
            <User className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="font-black text-slate-900 text-sm sm:text-base">حسابي والمحفظة</h3>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
              {isPointsActive ? 'نقاط الولاء، رصيد المحفظة، وعناوين التوصيل' : 'رصيد المحفظة وعناوين التوصيل'}
            </p>
          </div>
        </div>
        <button 
          type="button"
          onClick={onClose} 
          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
          title="إغلاق"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className={`p-4 sm:p-6 modal-scroll flex-1 space-y-4 sm:space-y-5 pb-safe overscroll-contain max-w-3xl mx-auto w-full ${showSupportModal || showDeleteConfirm ? 'overflow-hidden pointer-events-none' : 'overflow-y-auto'}`}>
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {walletMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{walletMessage}</span>
            </div>
          )}

          <ProfileWalletAndAddressesSection
            user={user}
            branch={branch}
            onClose={onClose}
            isPointsActive={isPointsActive}
            name={name}
            setName={setName}
            isEditingName={isEditingName}
            setIsEditingName={setIsEditingName}
            savingName={savingName}
            loyaltyPoints={loyaltyPoints}
            walletBalance={walletBalance}
            rewardHistory={rewardHistory}
            convertingPoints={convertingPoints}
            loyaltySettings={loyaltySettings}
            notifPermission={notifPermission}
            addresses={addresses}
            loadingAddresses={loadingAddresses}
            showAddAddress={showAddAddress}
            setShowAddAddress={setShowAddAddress}
            editingAddressId={editingAddressId}
            handleStartEditAddress={handleStartEditAddress}
            handleCancelEditAddress={handleCancelEditAddress}
            newTitle={newTitle}
            setNewTitle={setNewTitle}
            newDetails={newDetails}
            setNewDetails={setNewDetails}
            isDefault={isDefault}
            setIsDefault={setIsDefault}
            savingAddress={savingAddress}
            detectingGps={detectingGps}
            capturedGps={capturedGps}
            gpsSuccessMsg={gpsSuccessMsg}
            setGpsSuccessMsg={setGpsSuccessMsg}
            setShowSupportModal={setShowSupportModal}
            setSupportModalTab={setSupportModalTab}
            setSupportSuccessMsg={setSupportSuccessMsg}
            setSupportErrorMsg={setSupportErrorMsg}
            supportWhatsappData={effectiveSupportContact}
            myTickets={myTickets}
            setShowDeleteConfirm={setShowDeleteConfirm}
            handleConvertPoints={handleConvertPoints}
            handleEnableNotifications={handleEnableNotifications}
            handleSaveName={handleSaveName}
            handleDetectGpsLocation={handleDetectGpsLocation}
            handleAddAddress={handleAddAddress}
            handleDeleteAddress={handleDeleteAddress}
          />
        </div>

        <ProfileSupportAndDeleteModals
          name={name}
          branch={branch}
          showSupportModal={showSupportModal}
          setShowSupportModal={setShowSupportModal}
          supportModalTab={supportModalTab}
          setSupportModalTab={setSupportModalTab}
          supportCategory={supportCategory}
          setSupportCategory={setSupportCategory}
          supportSubject={supportSubject}
          setSupportSubject={setSupportSubject}
          supportMessage={supportMessage}
          setSupportMessage={setSupportMessage}
          supportOrderNumber={supportOrderNumber}
          setSupportOrderNumber={setSupportOrderNumber}
          sendingSupport={sendingSupport}
          supportSuccessMsg={supportSuccessMsg}
          supportErrorMsg={supportErrorMsg}
          supportWhatsappData={effectiveSupportContact}
          myTickets={myTickets}
          loadingMyTickets={loadingMyTickets}
          fetchMyTickets={fetchMyTickets}
          isOrderRequired={isOrderRequired}
          customerOrders={customerOrders}
          loadingCustomerOrders={loadingCustomerOrders}
          selectedOrder={selectedOrder}
          setSelectedOrder={setSelectedOrder}
          isOrderDropdownOpen={isOrderDropdownOpen}
          setIsOrderDropdownOpen={setIsOrderDropdownOpen}
          manualOrderInputMode={manualOrderInputMode}
          setManualOrderInputMode={setManualOrderInputMode}
          handleSelectOrder={handleSelectOrder}
          showDeleteConfirm={showDeleteConfirm}
          setShowDeleteConfirm={setShowDeleteConfirm}
          deletingAccount={deletingAccount}
          deleteAccountError={deleteAccountError}
          handleSubmitSupport={handleSubmitSupport}
          handleConfirmDeleteAccount={handleConfirmDeleteAccount}
        />
      </div>
  );
};
