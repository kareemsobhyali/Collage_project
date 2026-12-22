import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Truck, 
  Phone, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  LogOut, 
  RotateCw, 
  BellRing, 
  Volume2, 
  VolumeX, 
  KeyRound, 
  AlertCircle, 
  ShoppingBag, 
  User, 
  ArrowRight,
  ShieldCheck,
  Building2,
  Clock,
  Smartphone,
  X,
  ChevronDown,
  Eye,
  MessageSquare,
  Store,
  Check,
  CheckCheck,
  CheckCircle2,
  Wallet,
  Sparkles,
  Radio,
  Navigation,
  RotateCcw,
  ChevronLeft
} from 'lucide-react';
import { api, API_BASE_URL } from '../services/api';
import { registerServiceWorker, requestPushPermission, sendWebNotification, isRunningInNativeApk, openExternalLink, registerNativeBackgroundSession, clearNativeBackgroundSession } from '../services/notifications';
import { cleanAddressText, getDisplayAddress, getNearestLocationName, extractCoordinatesFromAddress, getStoredRestaurantCoords, setStoredRestaurantCoords } from '../services/campusLocations';
import { DriverRouteMap } from './DriverRouteMap';

import { DriverLoginView } from './driver/DriverLoginView';
import { DriverOrdersTabs } from './driver/DriverOrdersTabs';
import { DriverModals } from './driver/DriverModals';
interface DriverPortalProps {
  onClose?: () => void;
}

export const DriverPortal: React.FC<DriverPortalProps> = ({ onClose }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('driver_token'));
  const [driver, setDriver] = useState<any | null>(() => {
    const saved = localStorage.getItem('driver_info');
    return saved ? JSON.parse(saved) : null;
  });

  // Login form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Orders and socket
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  // Delivery PIN dialog
  const [deliveringOrder, setDeliveringOrder] = useState<any | null>(null);
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [deliveringLoading, setDeliveringLoading] = useState(false);

  // Return order to branch PIN dialog
  const [returningOrder, setReturningOrder] = useState<any | null>(null);
  const [returnPin, setReturnPin] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [returnError, setReturnError] = useState<string | null>(null);
  const [returnLoading, setReturnLoading] = useState(false);

  // Custom Confirmation Dialog & Toast States
  const [driverConfirmDialog, setDriverConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem('driver_muted') === 'true';
  });
  const [driverTab, setDriverTab] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');
  const [customSoundUrl, setCustomSoundUrl] = useState<string | null>(null);
  const [customVolume, setCustomVolume] = useState<number>(1.0);

  // Live GPS Tracking states
  const socketRef = useRef<Socket | null>(null);
  const [gpsBroadcasting, setGpsBroadcasting] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [driverLocationName, setDriverLocationName] = useState<string>('');
  const [restaurantCoords, setRestaurantCoords] = useState<{ lat: number; lng: number }>(() =>
    getStoredRestaurantCoords()
  );

  useEffect(() => {
    if (!currentCoords) {
      setDriverLocationName('');
      return;
    }
    let isMounted = true;
    getNearestLocationName(currentCoords.lat, currentCoords.lng)
      .then((res) => {
        if (isMounted && res) {
          setDriverLocationName(res.title || res.details || 'موقعي الحالي');
        }
      })
      .catch(() => {
        if (isMounted) {
          setDriverLocationName('محدد بدقة عبر الـ GPS 🛰️');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [currentCoords?.lat, currentCoords?.lng]);

  useEffect(() => {
    api.getPublicRestaurantLocation()
      .then((res) => {
        if (res && typeof res.lat === 'number' && typeof res.lng === 'number') {
          setRestaurantCoords({ lat: res.lat, lng: res.lng });
          setStoredRestaurantCoords({ lat: res.lat, lng: res.lng });
        }
      })
      .catch(() => {});
  }, []);

  const getOrderRestaurantCoords = (order: any): { lat: number; lng: number } => {
    if (order?.branch?.address) {
      const fromBranch = extractCoordinatesFromAddress(order.branch.address);
      if (fromBranch) return fromBranch;
    }
    return restaurantCoords;
  };

  const getOrderCustomerCoords = (order: any): { lat: number; lng: number } => {
    const fromAddr = extractCoordinatesFromAddress(order?.addressText);
    if (fromAddr) return fromAddr;
    const fromZone = extractCoordinatesFromAddress(order?.deliveryZoneName);
    if (fromZone) return fromZone;
    return { lat: 30.0275, lng: 31.2110 };
  };

  const getEffectiveDriverCoords = (order: any, isPickedUp: boolean): { lat: number; lng: number } => {
    if (currentCoords) return currentCoords;
    const restCoords = getOrderRestaurantCoords(order);
    if (isPickedUp) {
      return restCoords;
    }
    return { lat: restCoords.lat + 0.0022, lng: restCoords.lng - 0.0022 };
  };

  const handleBroadcastRealLocation = () => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setCurrentCoords({ lat, lng });
          setGpsBroadcasting(true);
          const activeOrder = selectedOrder || orders.find(o => o.status !== 'COMPLETED' && o.status !== 'REJECTED' && o.status !== 'CANCELLED');
          socketRef.current?.emit('driver_location_update', {
            driverId: driver?.id,
            lat,
            lng,
            orderId: activeOrder?.id,
          });
          showToast('تم بث وتحديث موقعك الفعلي بنجاح 🛰️', 'success');
        },
        (_err) => {
          handleSimulateOrSendLocation();
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      handleSimulateOrSendLocation();
    }
  };

  const handleSimulateOrSendLocation = (manualLat?: number, manualLng?: number) => {
    const activeOrder = selectedOrder || orders.find(o => o.status !== 'COMPLETED' && o.status !== 'REJECTED' && o.status !== 'CANCELLED');
    const lat = manualLat || (currentCoords ? currentCoords.lat + (Math.random() - 0.5) * 0.001 : 30.0268);
    const lng = manualLng || (currentCoords ? currentCoords.lng + (Math.random() - 0.5) * 0.001 : 31.2090);
    setCurrentCoords({ lat, lng });
    setGpsBroadcasting(true);
    socketRef.current?.emit('driver_location_update', {
      driverId: driver?.id,
      lat,
      lng,
      orderId: activeOrder?.id,
    });
    showToast('تم بث وتحديث موقعك على خريطة العميل بنجاح 🛰️', 'success');
  };
  const [hasNotificationPermission, setHasNotificationPermission] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });
  const audioContextRef = useRef<AudioContext | null>(null);
  const alarmIntervalRef = useRef<any>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const [showDriverExitDialog, setShowDriverExitDialog] = useState(false);

  // قفل تمرير الشاشة الخلفية تلقائياً عند فتح أي نافذة منبثقة للطيار (Universal Scroll Lock)
  const isDriverModalOpen = Boolean(selectedOrder || deliveringOrder || returningOrder || driverConfirmDialog || showDriverExitDialog);

  useEffect(() => {
    // Clear any previous documentElement lock to ensure smooth scrolling
    if (document.documentElement.style.overflow) {
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    }

    if (isDriverModalOpen) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }

    return () => {
      document.body.classList.remove('modal-open');
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    };
  }, [isDriverModalOpen]);

  // إدارة زر الرجوع في الهاتف للطيار (Android Back Button Handling)
  const isHandlingDriverPopstateRef = useRef(false);
  const driverHistoryDepthRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.history.replaceState({ uniFoodDriverRoot: true }, '');
      window.history.pushState({ uniFoodDriverStep: 1 }, '');
      driverHistoryDepthRef.current = 1;
    } catch (_e) {}
  }, []);

  const driverNavCount = [
    driverTab !== 'ACTIVE',
    Boolean(showDriverExitDialog),
    Boolean(selectedOrder),
    Boolean(deliveringOrder),
    Boolean(driverConfirmDialog)
  ].filter(Boolean).length;

  const prevDriverNavCountRef = useRef(0);

  useEffect(() => {
    if (isHandlingDriverPopstateRef.current) return;
    if (driverNavCount > prevDriverNavCountRef.current) {
      try {
        window.history.pushState({ uniFoodDriverStep: driverHistoryDepthRef.current + 1 }, '');
        driverHistoryDepthRef.current += 1;
      } catch (_e) {}
    }
    prevDriverNavCountRef.current = driverNavCount;
  }, [driverNavCount]);

  useEffect(() => {
    const handleDriverPopState = () => {
      isHandlingDriverPopstateRef.current = true;
      driverHistoryDepthRef.current = Math.max(0, driverHistoryDepthRef.current - 1);

      // أولاً: إذا كانت نافذة تأكيد الخروج مفتوحة
      if (showDriverExitDialog) {
        setShowDriverExitDialog(false);
      }
      // ثانياً: إغلاق الموديلات المنبثقة
      else if (deliveringOrder) {
        setDeliveringOrder(null);
      } else if (selectedOrder) {
        setSelectedOrder(null);
      } else if (driverConfirmDialog) {
        setDriverConfirmDialog(null);
      }
      // ثالثاً: إذا كان في تبويب الأرشيف/السجل -> الرجوع لتبويب الطلبات الجارية
      else if (driverTab === 'HISTORY') {
        setDriverTab('ACTIVE');
      }
      // رابعاً: في الشاشة الرئيسية للطيار -> إظهار تأكيد الخروج
      else {
        try {
          window.history.pushState({ uniFoodDriverStep: 1 }, '');
          driverHistoryDepthRef.current = 1;
        } catch (_e) {}
        setShowDriverExitDialog(true);
      }

      setTimeout(() => {
        isHandlingDriverPopstateRef.current = false;
        prevDriverNavCountRef.current = [
          driverTab !== 'ACTIVE',
          Boolean(showDriverExitDialog),
          Boolean(selectedOrder),
          Boolean(deliveringOrder),
          Boolean(driverConfirmDialog)
        ].filter(Boolean).length;
      }, 50);
    };

    window.addEventListener('popstate', handleDriverPopState);
    return () => window.removeEventListener('popstate', handleDriverPopState);
  }, [
    showDriverExitDialog,
    deliveringOrder,
    selectedOrder,
    driverConfirmDialog,
    driverTab
  ]);

  // فك حظر تشغيل الصوت تلقائياً فور أول نقرة أو لمس للشاشة
  useEffect(() => {
    const unlockAudio = () => {
      try {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume().catch(() => {});
        }
      } catch (_e) {}
    };

    window.addEventListener('click', unlockAudio, { once: true, passive: true });
    window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // جلب إعدادات الصوت المخصص من السيرفر
  const fetchSoundSettings = async () => {
    try {
      const data = await api.getPublicSoundSettings();
      if (data && data.enabled && data.soundUrl) {
        setCustomSoundUrl(data.soundUrl);
        setCustomVolume(data.volume ?? 1.0);
      } else {
        setCustomSoundUrl(null);
      }
    } catch (_e) {}
  };

  useEffect(() => {
    fetchSoundSettings();
  }, []);

  // نغمة صفارة تخليقية مزدوجة عالية جداً في حال عدم توفر ملف صوت أو تقييد المتصفح
  const playSyntheticBeep = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      // نغمة أولى حادة
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(987.77, now); // B5
      osc1.frequency.exponentialRampToValueAtTime(587.33, now + 0.35); // D5
      gain1.gain.setValueAtTime(0.9 * customVolume, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // نغمة ثانية أعلى لشد الانتباه
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1318.51, now + 0.18); // E6
      gain2.gain.setValueAtTime(0.9 * customVolume, now + 0.18);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.18);
      osc2.stop(now + 0.55);
    } catch (e) {
      console.error('Audio play error:', e);
    }
  };

  // تشغيل نغمة التنبيه (الصوت المخصص من الإدارة أو التخليقي)
  const playAlertSound = () => {
    if (isMuted) return;

    if (customSoundUrl) {
      try {
        const fullUrl = customSoundUrl.startsWith('http')
          ? customSoundUrl
          : `${API_BASE_URL.replace('/api', '')}${customSoundUrl.startsWith('/') ? '' : '/'}${customSoundUrl}`;
        const audio = new Audio(fullUrl);
        audio.volume = customVolume;
        const p = audio.play();
        if (p !== undefined) {
          p.catch(() => {
            playSyntheticBeep();
          });
        }
        return;
      } catch (_e) {
        // Fallback
      }
    }

    playSyntheticBeep();
  };

  const startRepeatingAlarm = () => {
    stopAlarm();
    if (isMuted) return;

    if (customSoundUrl) {
      try {
        const fullUrl = customSoundUrl.startsWith('http')
          ? customSoundUrl
          : `${API_BASE_URL.replace('/api', '')}${customSoundUrl.startsWith('/') ? '' : '/'}${customSoundUrl}`;
        const audio = new Audio(fullUrl);
        audio.volume = customVolume;
        audio.loop = true;
        activeAudioRef.current = audio;
        const p = audio.play();
        if (p !== undefined) {
          p.catch(() => {
            playSyntheticLoop();
          });
        }
        return;
      } catch (_e) {}
    }

    playSyntheticLoop();
  };

  const playSyntheticLoop = () => {
    playSyntheticBeep();
    alarmIntervalRef.current = setInterval(() => {
      playSyntheticBeep();
    }, 2500);
  };

  const stopAlarm = () => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch (_e) {}
      activeAudioRef.current = null;
    }
  };

  // Load Driver Profile & Orders
  const loadDriverData = async () => {
    if (!token) return;
    try {
      setLoadingOrders(true);
      const [driverData, ordersData] = await Promise.all([
        api.getDriverMe().catch((e: any) => {
          if (e?.message && (e.message.includes('401') || e.message.includes('غير مصرح') || e.message.includes('منتهية') || e.message.includes('غير صالح') || e.message.includes('غير موجود') || e.message.includes('موقوف'))) {
            handleLogout();
            setLoginError(e.message || 'تم حذف أو إيقاف حساب كابتن التوصيل، يرجى تسجيل الدخول مجدداً');
          }
          return null;
        }),
        api.getDriverOrders().catch(() => []),
      ]);

      if (driverData) {
        setDriver(driverData);
        localStorage.setItem('driver_info', JSON.stringify(driverData));
      }
      setOrders(ordersData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    registerServiceWorker();
    if (token) {
      loadDriverData();
    }
    if (token && driver?.id) {
      registerNativeBackgroundSession(token, 'DRIVER', driver.id);
    }
    return () => stopAlarm();
  }, [token, driver?.id]);

  // Quick In-App Status Messages per Order (Driver <-> Student)
  const [quickMessagesByOrder, setQuickMessagesByOrder] = useState<Record<string, any[]>>({});
  const [driverCustomQuickText, setDriverCustomQuickText] = useState('');

  const handleSendDriverQuickMessage = (orderObj: any, text: string) => {
    const clean = text.trim();
    if (!clean || !orderObj?.id || !socketRef.current) return;
    socketRef.current.emit('send_order_quick_message', {
      orderId: orderObj.id,
      text: clean,
      senderName: driver?.name || 'كابتن التوصيل',
      userId: orderObj.userId,
      driverId: driver?.id,
      branchId: orderObj.branchId,
    });
    setDriverCustomQuickText('');
    showToast(`✅ تم إرسال للعميل: "${clean}"`, 'success');
  };

  useEffect(() => {
    if (selectedOrder?.id && socketRef.current) {
      socketRef.current.emit('join_order', selectedOrder.id);
      socketRef.current.emit('get_order_quick_messages', selectedOrder.id);
    }
  }, [selectedOrder?.id]);

  // Socket setup for driver room with Token Auth
  useEffect(() => {
    if (!driver?.id || !token) return;

    const socketHost = API_BASE_URL.replace('/api', '');
    const socket: Socket = io(socketHost, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    const sendAppState = () => {
      const state = typeof document !== 'undefined' && document.visibilityState === 'visible' ? 'foreground' : 'background';
      socket.emit('app_state', { role: 'DRIVER', id: driver.id, state });
    };

    const handleVisibility = () => {
      sendAppState();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    const handleBeforeUnload = () => {
      try {
        if (socket.connected && driver?.id) {
          socket.emit('app_state', { role: 'DRIVER', id: driver.id, state: 'background' });
          socket.disconnect();
        }
      } catch (_e) {}
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', handleBeforeUnload);
      window.addEventListener('pagehide', handleBeforeUnload);
    }

    const heartbeatInterval = setInterval(() => {
      if (socket.connected && driver?.id) {
        socket.emit('heartbeat', {
          role: 'DRIVER',
          id: driver.id,
          state: typeof document !== 'undefined' && document.visibilityState === 'visible' ? 'foreground' : 'background'
        });
      }
    }, 4000);

    socket.on('connect', () => {
      socket.emit('join_driver', driver.id);
      sendAppState();
      registerNativeBackgroundSession(token, 'DRIVER', driver.id);
    });

    socket.on('new_order_assigned', (order: any) => {
      startRepeatingAlarm();
      setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
      sendWebNotification(
        `🛵 طلب توصيل جديد مسند لك #${order.orderNumber || ''}!`,
        `العميل: ${order.customerName || 'عميل'} • العنوان: ${order.addressText || ''}`,
        '/delivery',
        `order_${order.orderNumber || order.id}`
      );
    });

    socket.on('order_status_updated', (updated: any) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
      );
      setSelectedOrder((prev: any) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
    });

    socket.on('order_unassigned', ({ orderId }: { orderId: string }) => {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setSelectedOrder((prev: any) => (prev && prev.id === orderId ? null : prev));
      setReturningOrder((prev: any) => (prev && prev.id === orderId ? null : prev));
      setDeliveringOrder((prev: any) => (prev && prev.id === orderId ? null : prev));
      showToast('تم إلغاء إسناد الطلب وإعادته للفرع', 'info');
    });

    socket.on('order_quick_messages_history', (payload: { orderId: string; messages: any[] }) => {
      if (payload?.orderId && Array.isArray(payload.messages)) {
        setQuickMessagesByOrder((prev) => ({
          ...prev,
          [payload.orderId]: payload.messages,
        }));
      }
    });

    socket.on('order_quick_message', (msg: any) => {
      if (!msg?.orderId) return;
      setQuickMessagesByOrder((prev) => {
        const list = prev[msg.orderId] || [];
        if (list.some((m) => m.id === msg.id)) return prev;
        return {
          ...prev,
          [msg.orderId]: [...list, msg],
        };
      });
      if (msg.senderRole === 'STUDENT' || msg.senderRole === 'CUSTOMER') {
        playAlertSound();
        showToast(`💬 رسالة من العميل (${msg.senderName}): ${msg.text}`, 'info');
        sendWebNotification(
          `💬 رسالة سريعة من العميل (${msg.senderName})`,
          msg.text,
          '/delivery',
          `chat_${msg.orderNumber || msg.orderId}`
        );
      }
    });

    // تحديث النغمة الصوتية لحظياً فور تغييرها من الإدارة
    socket.on('notification_sound_updated', (soundSettings: any) => {
      if (soundSettings && soundSettings.enabled && soundSettings.soundUrl) {
        setCustomSoundUrl(soundSettings.soundUrl);
        setCustomVolume(soundSettings.volume ?? 1.0);
      } else {
        setCustomSoundUrl(null);
      }
    });

    socket.on('restaurant_location_updated', (loc: { lat: number; lng: number }) => {
      if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
        setRestaurantCoords({ lat: loc.lat, lng: loc.lng });
        setStoredRestaurantCoords({ lat: loc.lat, lng: loc.lng });
      }
    });

    socket.on('driver_force_logout', (payload: { reason?: string }) => {
      handleLogout();
      setLoginError(payload?.reason || 'تم حذف أو إيقاف حساب كابتن التوصيل، يرجى تسجيل الدخول مجدداً');
    });

    return () => {
      clearInterval(heartbeatInterval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeunload', handleBeforeUnload);
        window.removeEventListener('pagehide', handleBeforeUnload);
      }
      socket.disconnect();
      socketRef.current = null;
    };
  }, [driver?.id, token]);

  // مراقبة وبث موقع الطيار عبر الـ GPS الحي للطلبات والعملاء والفرع
  useEffect(() => {
    if (!driver?.id || !token) return;

    setGpsBroadcasting(true);

    const activeOrder = orders.find(
      (o) => o.status !== 'COMPLETED' && o.status !== 'REJECTED' && o.status !== 'CANCELLED'
    );

    let watchId: number | null = null;
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      const handleLocationSuccess = (pos: GeolocationPosition) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCurrentCoords({ lat, lng });
        socketRef.current?.emit('driver_location_update', {
          driverId: driver.id,
          orderId: activeOrder?.id,
          lat,
          lng,
        });
      };

      navigator.geolocation.getCurrentPosition(
        handleLocationSuccess,
        () => {
          navigator.geolocation.getCurrentPosition(
            handleLocationSuccess,
            () => {},
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
          );
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );

      watchId = navigator.geolocation.watchPosition(
        handleLocationSuccess,
        () => {},
        { enableHighAccuracy: false, maximumAge: 5000, timeout: 15000 }
      );
    }

    return () => {
      if (watchId !== null && typeof navigator !== 'undefined') {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [driver?.id, token, orders]);

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setLoginError('يرجى إدخال اسم المستخدم وكلمة المرور');
      return;
    }

    try {
      setLoginLoading(true);
      setLoginError(null);
      const res = await api.driverLogin(username.trim(), password);
      if (res.token) {
        localStorage.setItem('driver_token', res.token);
        localStorage.setItem('driver_info', JSON.stringify(res.driver));
        setToken(res.token);
        setDriver(res.driver);
      }
    } catch (err: any) {
      setLoginError(err.message || 'فشل تسجيل الدخول');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    clearNativeBackgroundSession();
    localStorage.removeItem('driver_token');
    localStorage.removeItem('driver_info');
    setToken(null);
    setDriver(null);
    setOrders([]);
    stopAlarm();
  };

  const confirmLogout = () => {
    setDriverConfirmDialog({
      isOpen: true,
      title: 'تسجيل الخروج وإنهاء الوردية',
      message: 'هل أنت متأكد من تسجيل الخروج من حساب الكابتن وإنهاء وردية التوصيل الحالية؟',
      confirmText: 'نعم، تسجيل الخروج',
      cancelText: 'إلغاء واستمرار',
      isDanger: true,
      onConfirm: () => {
        handleLogout();
        showToast('تم تسجيل الخروج بنجاح 👋', 'info');
      },
    });
  };

  const toggleMute = () => {
    if (!isMuted) {
      setIsMuted(true);
      localStorage.setItem('driver_muted', 'true');
      stopAlarm();
      showToast('تم كتم صوت التنبيهات 🔕', 'info');
    } else {
      setIsMuted(false);
      localStorage.setItem('driver_muted', 'false');
      playAlertSound();
      showToast('تم تفعيل صوت التنبيهات 🔔', 'success');
    }
  };

  // Accept order
  const handleAccept = async (orderId: string) => {
    try {
      await api.driverAcceptOrder(orderId);
      stopAlarm();
      showToast('تم قبول الطلب بنجاح! ظهرت لك خريطة الطريق إلى المطعم 🏪🚀', 'success');
      setOrders((prev: any[]) => prev.map(o => o.id === orderId ? { ...o, isDriverAccepted: true } : o));
      setSelectedOrder((prev: any) => (prev && prev.id === orderId ? { ...prev, isDriverAccepted: true } : prev));
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => setCurrentCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => {},
          { enableHighAccuracy: true, timeout: 6000 }
        );
      }
    } catch (err: any) {
      showToast(err.message || 'فشل قبول الطلب', 'error');
    }
  };

  // Reject order (only before pickup)
  const handleReject = (order: any) => {
    const orderNumber = order?.orderNumber || order?.id?.slice(0, 5) || '';
    const branchName = order?.branch?.name || 'المطعم';
    setDriverConfirmDialog({
      isOpen: true,
      title: 'الاعتذار عن توصيل الطلب',
      message: `هل أنت متأكد من الاعتذار عن توصيل الطلب #${orderNumber} القادم من مطعم "${branchName}"؟\nسيعاد الطلب للمطعم لإسناده لكابتن آخر فوراً.`,
      confirmText: 'نعم، اعتذر عن الطلب',
      cancelText: 'تراجع واستمرار',
      isDanger: true,
      onConfirm: async () => {
        try {
          await api.driverRejectOrder(order.id, 'اعتذار من الطيار');
          stopAlarm();
          loadDriverData();
          if (selectedOrder?.id === order.id) {
            setSelectedOrder(null);
          }
          showToast('تم الاعتذار عن توصيل الطلب بنجاح', 'info');
        } catch (err: any) {
          showToast(err.message || 'فشل الاعتذار عن الطلب', 'error');
        }
      },
    });
  };

  // Pickup order from branch
  const handlePickup = (order: any) => {
    const branchName = order?.branch?.name || 'المطعم';
    const applyPickedUpState = () => {
      const nowIso = new Date().toISOString();
      setOrders((prev: any[]) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, driverPickedUpAt: nowIso, isDriverAccepted: true } : o
        )
      );
      setSelectedOrder((prev: any) =>
        prev && prev.id === order.id
          ? { ...prev, driverPickedUpAt: nowIso, isDriverAccepted: true }
          : prev
      );
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => setCurrentCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => {},
          { enableHighAccuracy: true, timeout: 6000 }
        );
      }
    };

    if (order.status !== 'READY') {
      setDriverConfirmDialog({
        isOpen: true,
        title: 'استلام الطلب قبل اكتمال التحضير',
        message: `تنبيه: الأوردر #${order.orderNumber} ما زال قيد التجهيز في مطبخ "${branchName}" ولم يحدد المطعم بعد أنه جاهز للاستلام.\nهل استلمت الوجبة بالفعل من الفرع وتريد بدء التوصيل للعميل الآن؟`,
        confirmText: 'نعم، استلمت وبدء التوصيل',
        cancelText: 'انتظار اكتمال التحضير',
        isDanger: false,
        onConfirm: async () => {
          try {
            await api.driverPickupOrder(order.id);
            stopAlarm();
            applyPickedUpState();
            loadDriverData();
            showToast('تم تأكيد الاستلام! تحولت الخريطة الآن لموقع العميل 🛵📍', 'success');
          } catch (err: any) {
            showToast(err.message || 'فشل تأكيد الاستلام من الفرع', 'error');
          }
        },
      });
      return;
    }

    // Direct pickup if already READY
    (async () => {
      try {
        await api.driverPickupOrder(order.id);
        stopAlarm();
        applyPickedUpState();
        loadDriverData();
        showToast('تم تأكيد الاستلام! تحولت الخريطة الآن لموقع العميل 🛵📍', 'success');
      } catch (err: any) {
        showToast(err.message || 'فشل تأكيد الاستلام من الفرع', 'error');
      }
    })();
  };

  // Confirm delivery with PIN
  const handleConfirmDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveringOrder || !inputPin.trim()) {
      setPinError('يرجى إدخال رمز الأمان (PIN) المكون من 4 أرقام');
      return;
    }

    try {
      setDeliveringLoading(true);
      setPinError(null);
      await api.driverDeliverOrder(deliveringOrder.id, inputPin.trim());
      setDeliveringOrder(null);
      setInputPin('');
      loadDriverData();
    } catch (err: any) {
      setPinError(err.message || 'رمز PIN غير مطابق! تأكد من العميل.');
    } finally {
      setDeliveringLoading(false);
    }
  };

  // Confirm returning order to branch with branch PIN
  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returningOrder || !returnPin.trim()) {
      setReturnError('يرجى إدخال رمز الاستلام (PIN) المكون من 4 أرقام');
      return;
    }

    try {
      setReturnLoading(true);
      setReturnError(null);
      await api.driverReturnOrder(returningOrder.id, returnPin.trim(), returnReason.trim() || undefined);
      showToast('تم إرجاع الوجبة للمطعم وإلغاء الطلب من عليك بنجاح ✅', 'success');
      setReturningOrder(null);
      setReturnPin('');
      setReturnReason('');
      loadDriverData();
      if (selectedOrder?.id === returningOrder.id) {
        setSelectedOrder(null);
      }
    } catch (err: any) {
      setReturnError(err.message || 'رمز الاستلام غير صحيح! يرجى مراجعة موظف الفرع');
    } finally {
      setReturnLoading(false);
    }
  };

  // Active vs completed orders
  const activeOrders = orders.filter((o) => o.status !== 'COMPLETED' && o.status !== 'REJECTED');
  const finishedOrders = orders.filter((o) => o.status === 'COMPLETED');

  // If not logged in, render Driver Login screen
  if (!token || !driver) {
    return (
      <DriverLoginView
        onClose={onClose}
        username={username}
        setUsername={setUsername}
        password={password}
        setPassword={setPassword}
        loginLoading={loginLoading}
        loginError={loginError}
        handleLogin={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans" dir="rtl">
      {/* Top Driver Header - تصميم داكن عصري وأنيق بدون زحام أزرار */}
      <header className="bg-slate-900/95 backdrop-blur-md text-white sticky top-0 z-40 px-3.5 sm:px-6 py-3 shadow-lg border-b border-slate-800">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          {/* Driver identity & status */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-black shrink-0 shadow-md shadow-indigo-600/30 text-white">
              <Truck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black leading-tight truncate">
                  كابتن: {driver.name}
                </h1>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" title="متصل بالخدمة" />
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                <span className="font-mono truncate" dir="ltr">
                  @{driver.username}
                </span>
                <span>•</span>
                <span className="font-mono truncate" dir="ltr">
                  {driver.phone}
                </span>
              </div>
            </div>
          </div>

          {/* Clean Action buttons (3 compact buttons only: Smart Audio Toggle, Refresh, Safe Logout) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Unified Smart Audio Toggle with preview on enable */}
            <button
              type="button"
              onClick={toggleMute}
              className={`h-9 px-2.5 sm:px-3 rounded-xl transition-all shrink-0 flex items-center gap-1.5 text-xs font-bold shadow-xs active:scale-95 ${
                isMuted
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25'
                  : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
              }`}
              title={isMuted ? 'الصوت مكتوم - اضغط للتشغيل' : 'الصوت مفعّل - اضغط للكتم'}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="hidden sm:inline">الصوت مكتوم</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="hidden sm:inline">الصوت مفعّل</span>
                </>
              )}
            </button>

            {/* Manual Refresh */}
            <button
              type="button"
              onClick={() => {
                loadDriverData();
                showToast('تم تحديث قائمة الطلبات 🔄', 'info');
              }}
              disabled={loadingOrders}
              className="w-9 h-9 flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/60 rounded-xl transition-all shrink-0 active:scale-95 disabled:opacity-50"
              title="تحديث البيانات"
            >
              <RotateCw className={`w-4 h-4 ${loadingOrders ? 'animate-spin' : ''}`} />
            </button>

            {/* Safe Logout with Confirmation Dialog */}
            <button
              type="button"
              onClick={confirmLogout}
              className="w-9 h-9 flex items-center justify-center bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 rounded-xl transition-all shrink-0 active:scale-95"
              title="تسجيل خروج وإنهاء الوردية"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 p-3.5 sm:p-5 max-w-3xl w-full mx-auto space-y-4">
        {/* Urgent Ringing Alarm Banner */}
        {alarmIntervalRef.current && (
          <div className="bg-gradient-to-r from-rose-600 via-amber-600 to-rose-600 text-white p-3.5 rounded-2xl shadow-lg flex items-center justify-between gap-3 animate-pulse border border-rose-400">
            <div className="flex items-center gap-2.5 min-w-0">
              <BellRing className="w-5 h-5 text-white animate-bounce shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-black truncate">🔔 طلب توصيل جديد بانتظار قبولك!</p>
                <p className="text-[10px] text-white/90 truncate">يرجى مراجعة تفاصيل الطلب وقبوله سريعاً للتوجه للمطعم</p>
              </div>
            </div>
            <button
              onClick={stopAlarm}
              className="px-3.5 py-1.5 bg-white text-rose-700 hover:bg-rose-50 font-black rounded-xl text-xs shrink-0 shadow-sm transition-all active:scale-95"
            >
              كتم الرنين
            </button>
          </div>
        )}

        {/* Live GPS Broadcast Status Banner */}
        <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 rounded-2xl border border-emerald-500/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-800">بث الـ GPS المباشر للخرائط والعملاء</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                  {gpsBroadcasting ? 'بث نشط 🛰️' : 'بانتظار الإشارة ⏳'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 truncate mt-0.5">
                {currentCoords ? (
                  <span>
                    <strong className="text-slate-800 font-bold">موقعك الحالي:</strong>{' '}
                    {driverLocationName || 'متصل بدقة عبر الـ GPS 🛰️'}
                  </span>
                ) : (
                  'يتم تحديد موقعك وبثه لحظياً للفرع والعميل على الخريطة'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleBroadcastRealLocation}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs transition-all active:scale-95 flex items-center gap-1.5"
              title="تحديث وبث موقعي الفعلي الحالي عبر الـ GPS"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>تحديث موقعي 🔄</span>
            </button>
          </div>
        </div>

        {/* Unified Driver Status & Shift KPI Bar */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-4 shadow-sm space-y-3.5">
          {/* Scope row */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${driver.isAllBranches ? 'bg-purple-600 animate-pulse' : 'bg-indigo-600'}`} />
              <div className="min-w-0">
                <span className="font-black block text-xs text-slate-800">
                  {driver.isAllBranches ? '🌐 طيار عام لجميع المطاعم والفروع' : '🏪 مطاعم وفروع محددة:'}
                </span>
                <span className="text-[11px] font-normal text-slate-500 truncate block">
                  {driver.isAllBranches
                    ? 'مؤهل لتوصيل الطلبات من كافة المطاعم والفروع'
                    : (driver.servedBranchNames?.length ? driver.servedBranchNames.join(' • ') : (driver.branch?.name || 'الفرع الأساسي'))}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
              {driver.isAllBranches ? 'تغطية شاملة' : `${driver.servedBranchNames?.length || 1} فروع`}
            </span>
          </div>

          {/* Quick 3 KPIs */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-50/80 p-2.5 rounded-2xl border border-slate-100">
              <span className="text-[10px] text-slate-500 font-bold block mb-0.5">الطلبات الجارية</span>
              <span className="text-base sm:text-lg font-black text-indigo-700 font-mono">
                {activeOrders.length}
              </span>
            </div>
            <div className="bg-slate-50/80 p-2.5 rounded-2xl border border-slate-100">
              <span className="text-[10px] text-slate-500 font-bold block mb-0.5">المسلّمة اليوم</span>
              <span className="text-base sm:text-lg font-black text-emerald-700 font-mono">
                {finishedOrders.length}
              </span>
            </div>
            <div className="bg-slate-50/80 p-2.5 rounded-2xl border border-slate-100">
              <span className="text-[10px] text-slate-500 font-bold block mb-0.5">تحصيل نقدي</span>
              <span className="text-base sm:text-lg font-black text-slate-900 font-mono">
                {finishedOrders.filter(o => o.paymentMethod === 'CASH').reduce((acc: number, o: any) => acc + (o.total || 0), 0)} <span className="text-[10px] font-normal">ج.م</span>
              </span>
            </div>
          </div>
        </div>

        {/* Permission Banner if notifications not granted */}
        {!hasNotificationPermission && typeof window !== 'undefined' && 'Notification' in window && (
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600 text-white p-3 sm:p-3.5 rounded-3xl shadow-md flex items-center justify-between gap-3 animate-pulse">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4 text-white animate-bounce" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black truncate">تفعيل إشعارات وصوت التنبيهات 🔔</p>
                <p className="text-[10px] text-white/90 truncate">انقر هنا لتشغيل التنبيهات الصوتية فور إسناد أي أوردر جديد لك</p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                playAlertSound();
                const granted = await requestPushPermission();
                setHasNotificationPermission(granted);
              }}
              className="px-3.5 py-1.5 bg-white text-indigo-950 font-black rounded-xl text-xs shrink-0 shadow-sm hover:bg-indigo-50 active:scale-95 transition-all"
            >
              تفعيل الآن
            </button>
          </div>
        )}

        {/* Segmented Tab Switcher (الطلبات الحالية / سجل المكتملة) */}
        <div className="flex items-center bg-white p-1 rounded-2xl border border-slate-200/80 shadow-xs">
          <button
            type="button"
            onClick={() => setDriverTab('ACTIVE')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              driverTab === 'ACTIVE'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>الطلبات الحالية</span>
            {activeOrders.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                driverTab === 'ACTIVE' ? 'bg-white text-indigo-700' : 'bg-indigo-100 text-indigo-700'
              }`}>
                {activeOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDriverTab('HISTORY')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              driverTab === 'HISTORY'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            <span>سجل المكتملة اليوم</span>
            {finishedOrders.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                driverTab === 'HISTORY' ? 'bg-white text-indigo-700' : 'bg-slate-200 text-slate-700'
              }`}>
                {finishedOrders.length}
              </span>
            )}
          </button>
        </div>

        <DriverOrdersTabs
          loadingOrders={loadingOrders}
          setSelectedOrder={setSelectedOrder}
          showToast={showToast}
          isMuted={isMuted}
          setIsMuted={setIsMuted}
          driverTab={driverTab}
          playAlertSound={playAlertSound}
          activeOrders={activeOrders}
          finishedOrders={finishedOrders}
        />
      </main>

      <DriverModals
        driver={driver}
        orders={orders}
        selectedOrder={selectedOrder}
        setSelectedOrder={setSelectedOrder}
        deliveringOrder={deliveringOrder}
        setDeliveringOrder={setDeliveringOrder}
        inputPin={inputPin}
        setInputPin={setInputPin}
        pinError={pinError}
        deliveringLoading={deliveringLoading}
        returningOrder={returningOrder}
        setReturningOrder={setReturningOrder}
        returnPin={returnPin}
        setReturnPin={setReturnPin}
        returnReason={returnReason}
        setReturnReason={setReturnReason}
        returnError={returnError}
        setReturnError={setReturnError}
        returnLoading={returnLoading}
        driverConfirmDialog={driverConfirmDialog}
        setDriverConfirmDialog={setDriverConfirmDialog}
        toast={toast}
        setToast={setToast}
        currentCoords={currentCoords}
        driverLocationName={driverLocationName}
        getOrderRestaurantCoords={getOrderRestaurantCoords}
        getOrderCustomerCoords={getOrderCustomerCoords}
        getEffectiveDriverCoords={getEffectiveDriverCoords}
        handleBroadcastRealLocation={handleBroadcastRealLocation}
        handleSimulateOrSendLocation={handleSimulateOrSendLocation}
        showDriverExitDialog={showDriverExitDialog}
        setShowDriverExitDialog={setShowDriverExitDialog}
        quickMessagesByOrder={quickMessagesByOrder}
        driverCustomQuickText={driverCustomQuickText}
        setDriverCustomQuickText={setDriverCustomQuickText}
        handleSendDriverQuickMessage={handleSendDriverQuickMessage}
        handleLogout={handleLogout}
        handleAccept={handleAccept}
        handleReject={handleReject}
        handlePickup={handlePickup}
        handleConfirmDelivery={handleConfirmDelivery}
        handleConfirmReturn={handleConfirmReturn}
      />
    </div>
  );
};
