import React, { useState, useEffect, useRef, useMemo } from 'react';
import { io } from 'socket.io-client';
import { 
  User, 
  ShoppingBag, 
  Clock, 
  LogOut, 
  Users,
  Smartphone,
  X,
  CheckCircle2,
  ShieldCheck,
  Check,
  Trash2
} from 'lucide-react';
import {
  api,
  API_BASE_URL,
  getFullImageUrl,
  syncRemoteServerConfig,
  setActiveCustomerBranchScope,
  getCustomerTokenForScope,
  getCustomerUserForScope,
  saveCustomerSessionForScope,
  updateCustomerUserForScope,
  clearCustomerSessionForScope,
} from './services/api';
import { registerServiceWorker, isRunningInNativeApk, registerNativeBackgroundSession, clearNativeBackgroundSession, playProposalChime, sendWebNotification, notifyOrderStatusPush } from './services/notifications';
import { BranchList } from './components/BranchList';
import { BranchMenu } from './components/BranchMenu';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { ItemCustomizeModal } from './components/ItemCustomizeModal';
import { CartCheckoutModal } from './components/CartCheckoutModal';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { MyOrdersModal } from './components/MyOrdersModal';
import { ProfileModal } from './components/ProfileModal';
const AdminPage = React.lazy(() => import('./components/AdminPage').then(m => ({ default: m.AdminPage })));
const DriverPortal = React.lazy(() => import('./components/DriverPortal').then(m => ({ default: m.DriverPortal })));
const BranchPortal = React.lazy(() => import('./components/BranchPortal').then(m => ({ default: m.BranchPortal })));
const SmsGatewayClientPage = React.lazy(() => import('./components/SmsGatewayClientPage').then(m => ({ default: m.SmsGatewayClientPage })));
import { GroupCartModal } from './components/GroupCartModal';
import { SpinTheWheelModal } from './components/SpinTheWheelModal';
import { Logo } from './components/Logo';
import { InstallApkPage, parseApkRoute } from './components/InstallApkPage';

/**
 * دالة مركزية وشاملة لاستخراج معرّف المطعم (Slug أو ID) بدقة من كافة أنواع الروابط:
 * 1. البيانات المحقونة من السيرفر (__UNIFOOD_INITIAL_BRANCH__)
 * 2. الباراميترات (?branch= أو ?r= أو ?slug= أو ?b=)
 * 3. مسار الصفحة (/r/:slug أو /:slug أو /:slug/apk أو /apk/:slug)
 * 4. مسار الهاش (#/r/:slug أو #/:slug)
 * 5. التطبيق المثبت في الهاتف (PWA Standalone)
 */
export function getRequestedBranchKeyFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    // 0. التحقق مما إذا كان السيرفر أعلن صراحة أن المطعم بالرابط محذوف أو غير موجود
    const serverNotFound = (window as any).__UNIFOOD_BRANCH_NOT_FOUND__;
    if (serverNotFound && serverNotFound.requestedKey) {
      return String(serverNotFound.requestedKey).trim();
    }

    // 1. فحص النطاق الفرعي (Subdomain Routing مثل divado.unifood.store)
    const host = window.location.hostname.toLowerCase();
    const hostParts = host.split('.');
    if (hostParts.length >= 3) {
      const sub = hostParts[0];
      const ignoredSubs = ['www', 'api', 'admin', 'driver', 'app', 'cdn', 'mail', 'localhost', 'pos', 'portal', 'static'];
      if (!ignoredSubs.includes(sub) && !/^\d+$/.test(sub)) {
        return sub;
      }
    }

    // 2. فحص معاملات الاستعلام (Query Parameters)
    const params = new URLSearchParams(window.location.search);
    const bParam = params.get('branch') || params.get('r') || params.get('b') || params.get('slug');
    if (bParam) {
      try { return decodeURIComponent(bParam).trim(); } catch { return bParam.trim(); }
    }

    // 3. فحص مسار الهاش (Hash Routing)
    if (window.location.hash) {
      const hash = window.location.hash.replace(/^#+/, '');
      const hashMatch = hash.match(/(?:branch|r|b)[\/=]([^&?\/]+)/i);
      if (hashMatch && hashMatch[1]) {
        try { return decodeURIComponent(hashMatch[1]).trim(); } catch { return hashMatch[1].trim(); }
      }
      const hashSegments = hash.split('?')[0].replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
      if (hashSegments.length >= 2 && (hashSegments[0] === 'r' || hashSegments[0] === 'branch' || hashSegments[0] === 'b')) {
        try { return decodeURIComponent(hashSegments[1]).trim(); } catch { return hashSegments[1].trim(); }
      }
      if (hashSegments.length >= 2 && ['apk', 'download', 'install'].includes(hashSegments[hashSegments.length - 1].toLowerCase())) {
        const target = hashSegments[0] === 'r' ? hashSegments[1] : hashSegments[0];
        if (target && !['admin', 'driver', 'delivery', 'elviery', 'manager', 'restaurant', 'partner', 'portal', 'branch-portal', 'sms-gateway-client', 'apk', 'download', 'install'].includes(target.toLowerCase())) {
          try { return decodeURIComponent(target).trim(); } catch { return target.trim(); }
        }
      }
      if (hashSegments.length === 1 && !['admin', 'driver', 'delivery', 'elviery', 'manager', 'restaurant', 'partner', 'portal', 'branch-portal', 'sms-gateway-client', 'apk', 'download', 'install'].includes(hashSegments[0].toLowerCase())) {
        try { return decodeURIComponent(hashSegments[0]).trim(); } catch { return hashSegments[0].trim(); }
      }
    }

    // 3. فحص مسار المسار المباشر (Pathname)
    let cleanPath = '';
    try { cleanPath = decodeURIComponent(window.location.pathname); } catch { cleanPath = window.location.pathname; }
    const pathParts = cleanPath.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);

    if (pathParts.length >= 2 && (pathParts[0] === 'r' || pathParts[0] === 'branch' || pathParts[0] === 'b')) {
      return pathParts[1].trim();
    }
    // دعم روابط /:slug/apk أو /r/:slug/apk
    if (pathParts.length >= 2 && ['apk', 'download', 'install'].includes(pathParts[pathParts.length - 1].toLowerCase())) {
      const target = pathParts[0] === 'r' ? pathParts[1] : pathParts[0];
      if (target && !['admin', 'driver', 'delivery', 'elviery', 'manager', 'restaurant', 'partner', 'portal', 'branch-portal', 'sms-gateway-client', 'apk', 'download', 'install'].includes(target.toLowerCase())) {
        return target.trim();
      }
    }
    // دعم روابط /apk/:slug
    if (pathParts.length >= 2 && ['apk', 'download', 'install'].includes(pathParts[0].toLowerCase())) {
      const target = pathParts[1];
      if (target && !['admin', 'driver', 'delivery', 'elviery', 'manager', 'restaurant', 'partner', 'portal', 'branch-portal', 'sms-gateway-client', 'apk', 'download', 'install'].includes(target.toLowerCase())) {
        return target.trim();
      }
    }
    // دعم المسار المباشر مثل /shawarma-campus
    if (pathParts.length === 1 && !['admin', 'driver', 'delivery', 'elviery', 'manager', 'restaurant', 'partner', 'portal', 'branch-portal', 'sms-gateway-client', 'apk', 'download', 'install', 'pos'].includes(pathParts[0].toLowerCase())) {
      return pathParts[0].trim();
    }

    // 4. التحقق من الفرع المحقون مسبقاً من السيرفر (Server Injected Branch)
    const serverInjected = (window as any).__UNIFOOD_INITIAL_BRANCH__;
    if (serverInjected && (serverInjected.slug || serverInjected.id)) {
      return (serverInjected.slug || serverInjected.id).trim();
    }
  } catch (_e) {}
  return null;
}

export function App() {
  const [branches, setBranches] = useState<any[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const cached = localStorage.getItem('unifood_cached_branches');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_e) {}
    return [];
  });
  const isAdminRoute = typeof window !== 'undefined' && (
    (window as any).AndroidBridge?.getFlavor?.() === 'admin' ||
    window.location.pathname.startsWith('/admin') ||
    window.location.search.includes('admin') ||
    window.location.hash.includes('admin')
  );

  const isDriverRoute = typeof window !== 'undefined' && (
    (window as any).AndroidBridge?.getFlavor?.() === 'driver' ||
    window.location.pathname.startsWith('/driver') ||
    window.location.pathname.startsWith('/delivery') ||
    window.location.pathname.startsWith('/elviery') ||
    window.location.search.includes('driver') ||
    window.location.search.includes('delivery') ||
    window.location.search.includes('elviery') ||
    window.location.hash.includes('driver') ||
    window.location.hash.includes('delivery') ||
    window.location.hash.includes('elviery')
  );

  const isBranchRoute = typeof window !== 'undefined' && (
    (window as any).AndroidBridge?.getFlavor?.() === 'manager' ||
    (window as any).AndroidBridge?.getFlavor?.() === 'branch' ||
    window.location.pathname.startsWith('/manager') ||
    window.location.pathname.startsWith('/restaurant') ||
    window.location.pathname.startsWith('/partner') ||
    window.location.pathname.startsWith('/branch-portal') ||
    window.location.search.includes('manager') ||
    window.location.search.includes('restaurant') ||
    window.location.search.includes('partner') ||
    window.location.hash.includes('manager') ||
    window.location.hash.includes('restaurant') ||
    window.location.hash.includes('partner')
  );

  const isBranchUserRole = typeof window !== 'undefined' && (() => {
    try {
      const savedUser = localStorage.getItem('admin_user') || localStorage.getItem('branch_info');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        if (u.role === 'BRANCH_MANAGER' || (u.branchId && u.role !== 'SUPERADMIN')) return true;
      }
    } catch {}
    return false;
  })();

  const showBranchPortal = isBranchRoute || (isAdminRoute && isBranchUserRole);

  const isSmsGatewayRoute = typeof window !== 'undefined' && (
    (window as any).AndroidBridge?.getFlavor?.() === 'smsGateway' ||
    window.location.pathname.startsWith('/sms-gateway-client') ||
    window.location.search.includes('sms-gateway') ||
    window.location.hash.includes('sms-gateway')
  );

  const groupParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('group') : null;
  const isIosDevice = typeof window !== 'undefined' && /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const isCurrentlyStandalone = typeof window !== 'undefined' && (
    isRunningInNativeApk() ||
    new URLSearchParams(window.location.search).get('installed') === '1' ||
    window.location.search.includes('installed=1') ||
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true ||
    document.referrer.includes('android-app://')
  );
  const apkRouteInfo = parseApkRoute();
  // إذا كان المستخدم على جهاز آيفون (iOS) أو التطبيق مثبت على الهاتف، نلغي شاشة التثبيت فوراً ونفتح المطعم/الموقع مباشرة
  const [isApkRoute, setIsApkRoute] = useState(() => (isCurrentlyStandalone || isIosDevice ? false : apkRouteInfo.isApkPage));
  const [apkSlug, setApkSlug] = useState<string | null>(apkRouteInfo.branchSlug);

  // مزامنة حالة مسار تثبيت الـ APK مع تغيرات الـ URL والـ Hash والـ History
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleUrlChange = () => {
      const info = parseApkRoute();
      const isStandalone = (
        isRunningInNativeApk() ||
        new URLSearchParams(window.location.search).get('installed') === '1' ||
        window.location.search.includes('installed=1') ||
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://')
      );
      setIsApkRoute(isStandalone || isIosDevice ? false : info.isApkPage);
      setApkSlug(info.branchSlug);

      // مزامنة المطعم عند تغير الرابط لحظياً (لحماية السلة والبيانات من التداخل)
      const currentBranchKey = getRequestedBranchKeyFromUrl();
      const activeBranchId = selectedBranchRef.current?.id;
      const activeBranchSlug = selectedBranchRef.current?.slug?.toLowerCase();
      const normalizedCurrent = currentBranchKey ? currentBranchKey.toLowerCase() : null;

      if (!currentBranchKey || !normalizedCurrent) {
        // إذا رجع المستخدم للصفحة الرئيسية
        if (selectedBranchRef.current) {
          setSelectedBranch(null);
          setBranchCategories([]);
        }
        setDeletedBranchInfo(null);
        return;
      }

      const targetKey: string = currentBranchKey;

      // إذا اختلف المطعم المطلوب في الرابط عن المطعم النشط حالياً
      const isSameBranch = activeBranchId === targetKey || 
        (activeBranchSlug && activeBranchSlug === normalizedCurrent);

      if (!isSameBranch) {
        // تفريغ سلة وقوائم المطعم السابق إذا كان المستخدم يتصفح فرعاً بالفعل وانتقل لفرع آخر
        if (activeBranchId) {
          setCart([]);
        }
        setCustomizingItem(null);
        setShowCartModal(false);
        setBranchCategories([]);

        api.getBranchMenu(targetKey)
          .then((data) => {
            if (data && data.branch) {
              setSelectedBranch({
                ...data.branch,
                reviews: data.reviews || [],
                banners: data.banners || [],
                flashDeals: data.flashDeals || [],
                promos: data.promos || [],
              });
              setBranchCategories(data.categories || []);
              setDeletedBranchInfo(null);

              // التحقق من توافق السلة المحفوظة مع هذا الفرع؛ إذا كانت لفرع آخر يتم إفراغها
              setCart((prevCart) => {
                if (prevCart.length > 0 && prevCart[0].branchId && prevCart[0].branchId !== data.branch.id) {
                  return [];
                }
                return prevCart;
              });
            }
          })
          .catch((err) => {
            console.warn('Navigation to branch failed or branch deleted:', err);
            setSelectedBranch(null);
            setBranchCategories([]);
            setDeletedBranchInfo({
              key: targetKey,
              message: 'عذراً، هذا المطعم غير متاح أو تم حذفه من المنظومة'
            });
          });
      }
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // مزامنة أحدث عنوان للسيرفر من GitHub تلقائياً عند فتح التطبيق
  useEffect(() => {
    syncRemoteServerConfig();
  }, []);

  const [showDriverPortal, setShowDriverPortal] = useState(isDriverRoute);
  const [groupCartCode, setGroupCartCode] = useState<string | null>(() => {
    if (groupParam) {
      localStorage.setItem('active_group_cart_code', groupParam.toUpperCase());
      return groupParam.toUpperCase();
    }
    return localStorage.getItem('active_group_cart_code') || null;
  });
  const [showGroupCartModal, setShowGroupCartModal] = useState(false);
  const [pendingOpenGroupCart, setPendingOpenGroupCart] = useState(Boolean(groupParam));
  const [groupCartDetailsForCheckout, setGroupCartDetailsForCheckout] = useState<any | null>(null);

  const requestedBranchKey = useMemo(() => getRequestedBranchKeyFromUrl(), []);
  const enteredDirectlyRef = useRef(Boolean(requestedBranchKey));
  const isMountedTimeRef = useRef(Date.now());
  const socketRef = useRef<any>(null);
  const selectedBranchRef = useRef<any>(null);

  const [deletedBranchInfo, setDeletedBranchInfo] = useState<{ key: string; message?: string } | null>(() => {
    if (typeof window === 'undefined') return null;
    const notFound = (window as any).__UNIFOOD_BRANCH_NOT_FOUND__;
    if (notFound && notFound.requestedKey) {
      try {
        const cached = localStorage.getItem('unifood_cached_branches');
        if (cached) {
          const list = JSON.parse(cached);
          if (Array.isArray(list)) {
            const cleanKey = String(notFound.requestedKey).toLowerCase();
            const filtered = list.filter((b: any) => 
              b.id !== notFound.requestedKey && 
              (!b.slug || b.slug.toLowerCase() !== cleanKey)
            );
            localStorage.setItem('unifood_cached_branches', JSON.stringify(filtered));
          }
        }
        const pwaSaved = localStorage.getItem('pwa_installed_branch');
        if (pwaSaved && pwaSaved.toLowerCase() === String(notFound.requestedKey).toLowerCase()) {
          localStorage.removeItem('pwa_installed_branch');
        }
      } catch (_e) {}
      return {
        key: String(notFound.requestedKey),
        message: notFound.message || 'المطعم غير متاح أو تم حذفه من المنظومة'
      };
    }
    return null;
  });

  const [selectedBranch, setSelectedBranch] = useState<any | null>(() => {
    if (typeof window === 'undefined') return null;
    // إذا كان السيرفر أعلن صراحة أن المطعم بالرابط محذوف أو غير موجود، لا نقرأ من الكاش المحلي أبداً
    if ((window as any).__UNIFOOD_BRANCH_NOT_FOUND__) return null;
    try {
      // 0. التحقق أولاً من الفرع المحقون مسبقاً من السيرفر (Server Injected Branch) لفتح المنيو فوراً بدون تأخير
      const serverInjected = (window as any).__UNIFOOD_INITIAL_BRANCH__;
      if (serverInjected && (serverInjected.slug || serverInjected.id)) {
        return {
          ...serverInjected,
          isOnline: Boolean(serverInjected.isOnline),
        };
      }

      const bParam = getRequestedBranchKeyFromUrl();
      if (bParam) {
        try {
          const cached = localStorage.getItem('unifood_cached_branches');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed)) {
              const normalized = bParam.trim().toLowerCase();
              const found = parsed.find(
                (b: any) => b.id === bParam || (b.slug && b.slug.toLowerCase() === normalized) || (b.name && b.name.toLowerCase() === normalized)
              );
              if (found) {
                return {
                  ...found,
                  isOnline: Boolean(found.isOnline),
                };
              }
            }
          }
        } catch (_err) {}
      }
    } catch (_e) {}
    return null;
  });
  const [branchCategories, setBranchCategories] = useState<any[]>([]);
  const [globalLoyaltyEnabled, setGlobalLoyaltyEnabled] = useState<boolean>(false);

  useEffect(() => {
    api.getPublicLoyaltySettings()
      .then((s: any) => {
        setGlobalLoyaltyEnabled(Boolean(s?.enabled));
      })
      .catch(() => {});
  }, []);

  const isPointsFeatureEnabled = useMemo(() => {
    if (!globalLoyaltyEnabled) return false;
    if (selectedBranch) {
      return Boolean(selectedBranch.cashbackEnabled && Number(selectedBranch.cashbackPercentage ?? 0) > 0);
    }
    return true;
  }, [globalLoyaltyEnabled, selectedBranch]);

  // ضبط نطاق الجلسة المعزولة على مستوى الفرع النشط قبل قراءة بيانات المستخدم
  const initialScopeBranchId = selectedBranch?.id || null;
  setActiveCustomerBranchScope(initialScopeBranchId);

  const [user, setUser] = useState<any | null>(() => {
    try {
      if (initialScopeBranchId) {
        return getCustomerUserForScope(initialScopeBranchId);
      }
      const adminRaw = localStorage.getItem('admin_user');
      if (adminRaw) {
        const parsedAdmin = JSON.parse(adminRaw);
        if (parsedAdmin?.role === 'SUPERADMIN') {
          return parsedAdmin;
        }
      }
      return getCustomerUserForScope(null);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    selectedBranchRef.current = selectedBranch;
    const scopeId = selectedBranch?.id || null;
    setActiveCustomerBranchScope(scopeId);
    if (scopeId) {
      setUser(getCustomerUserForScope(scopeId));
    } else {
      try {
        const adminRaw = localStorage.getItem('admin_user');
        if (adminRaw) {
          const parsedAdmin = JSON.parse(adminRaw);
          if (parsedAdmin?.role === 'SUPERADMIN') {
            setUser(parsedAdmin);
            return;
          }
        }
      } catch {}
      setUser(getCustomerUserForScope(null));
    }
  }, [selectedBranch?.id]);

  useEffect(() => {
    if (!selectedBranch?.id || !socketRef.current?.connected) return;
    socketRef.current.emit('check_branch_presence', selectedBranch.id, (isOnline: boolean) => {
      setSelectedBranch((prev: any) =>
        prev && prev.id === selectedBranch.id ? { ...prev, isOnline: Boolean(isOnline) } : prev
      );
    });
  }, [selectedBranch?.id]);

  // جلب فوري ومباشر لقائمة المطعم عند وجود فرع بالرابط لمنع أي وميض أو ظهور للصفحة الرئيسية
  useEffect(() => {
    if (isAdminRoute || showDriverPortal || showBranchPortal) return;
    const directKey = requestedBranchKey;
    if (directKey) {
      if ((window as any).__UNIFOOD_BRANCH_NOT_FOUND__) {
        setSelectedBranch(null);
        setBranchCategories([]);
        return;
      }

      api.getBranchMenu(directKey)
        .then((data) => {
          if (data && data.branch) {
            setSelectedBranch({
              ...data.branch,
              reviews: data.reviews || [],
              banners: data.banners || [],
              flashDeals: data.flashDeals || [],
              promos: data.promos || [],
            });
            setBranchCategories(data.categories || []);
            setDeletedBranchInfo(null);
            // تفريغ السلة إذا كانت تخص مطعماً آخر
            setCart(prevCart => {
              if (prevCart.length > 0 && prevCart[0].branchId !== data.branch.id) {
                return [];
              }
              return prevCart;
            });
          }
        })
        .catch((err) => {
          console.warn('Could not directly fetch branch menu:', err);
          setSelectedBranch(null);
          setBranchCategories([]);
          setCart([]);
          setDeletedBranchInfo({
            key: directKey,
            message: 'عذراً، هذا المطعم غير متاح أو تم حذفه من المنظومة'
          });
          // تنظيف الكاش المحلي فوراً حتى لا يظل الرابط يفتح المطعم المحذوف
          try {
            const cached = localStorage.getItem('unifood_cached_branches');
            if (cached) {
              const list = JSON.parse(cached);
              if (Array.isArray(list)) {
                const cleanKey = String(directKey).toLowerCase();
                const filtered = list.filter((b: any) => 
                  b.id !== directKey && 
                  (!b.slug || b.slug.toLowerCase() !== cleanKey)
                );
                localStorage.setItem('unifood_cached_branches', JSON.stringify(filtered));
              }
            }
            const pwaSaved = localStorage.getItem('pwa_installed_branch');
            if (pwaSaved && pwaSaved.toLowerCase() === String(directKey).toLowerCase()) {
              localStorage.removeItem('pwa_installed_branch');
            }
          } catch (_e) {}
        });
    }
  }, [requestedBranchKey, isAdminRoute, showDriverPortal, showBranchPortal]);
  // مفتاح تخزين السلة ووقت آخر تحديث لها في ذاكرة المتصفح المحلية
  const CART_STORAGE_KEY = 'unifood_customer_cart';
  const CART_TIMESTAMP_KEY = 'unifood_cart_updated_at';
  const STALE_CART_THRESHOLD_MS = 60 * 60 * 1000; // ساعة كاملة (60 دقيقة)

  const [cart, setCart] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_e) {}
    return [];
  });

  const cartUpdatedAtRef = useRef<number | null>(null);
  if (cartUpdatedAtRef.current === null) {
    try {
      const rawTs = localStorage.getItem(CART_TIMESTAMP_KEY);
      const parsedTs = rawTs ? Number(rawTs) : NaN;
      if (Number.isFinite(parsedTs) && parsedTs > 0) {
        cartUpdatedAtRef.current = parsedTs;
      } else if (cart.length > 0) {
        const now = Date.now();
        cartUpdatedAtRef.current = now;
        localStorage.setItem(CART_TIMESTAMP_KEY, String(now));
      }
    } catch (_e) {}
  }

  const touchCartTimestamp = () => {
    const now = Date.now();
    cartUpdatedAtRef.current = now;
    try {
      localStorage.setItem(CART_TIMESTAMP_KEY, String(now));
    } catch (_e) {}
  };

  const isCartStale = () => {
    let ts = cartUpdatedAtRef.current;
    if (!ts) {
      try {
        const rawTs = localStorage.getItem(CART_TIMESTAMP_KEY);
        const parsedTs = rawTs ? Number(rawTs) : NaN;
        if (Number.isFinite(parsedTs) && parsedTs > 0) {
          ts = parsedTs;
        }
      } catch (_e) {}
    }
    return Boolean(ts && Date.now() - ts >= STALE_CART_THRESHOLD_MS);
  };

  const handleUpdateCart = (nextCart: any[]) => {
    setCart(nextCart);
    if (nextCart.length > 0) {
      touchCartTimestamp();
    }
  };

  // مزامنة السلة في localStorage تلقائياً بدون المساس بوقت آخر إضافة
  useEffect(() => {
    try {
      if (cart && cart.length > 0) {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      } else {
        localStorage.removeItem(CART_STORAGE_KEY);
        localStorage.removeItem(CART_TIMESTAMP_KEY);
        cartUpdatedAtRef.current = null;
      }
    } catch (_e) {}
  }, [cart]);

  const [pendingItemToAdd, setPendingItemToAdd] = useState<any | null>(null);
  const [showRestoredCartModal, setShowRestoredCartModal] = useState<boolean>(false);

  // Modals state
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [customizingItem, setCustomizingItem] = useState<any | null>(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState<any | null>(null);
  const [trackingFocusSection, setTrackingFocusSection] = useState<string | null>(null);
  const [pendingAddonToast, setPendingAddonToast] = useState<any | null>(null);
  const [showMyOrdersModal, setShowMyOrdersModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [wheelOrder, setWheelOrder] = useState<any | null>(null);
  const [showRecommenderModal, setShowRecommenderModal] = useState(false);
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activationToast, setActivationToast] = useState<string | null>(null);
  const [showExitAppDialog, setShowExitAppDialog] = useState(false);

  // قفل تمرير الشاشة الخلفية تلقائياً عند فتح أي نافذة منبثقة (Scroll Lock)
  const isAnyModalOpen = Boolean(
    customizingItem ||
    showCartModal ||
    showRestoredCartModal ||
    showGroupCartModal ||
    showProfileModal ||
    trackingOrder ||
    wheelOrder ||
    showRecommenderModal ||
    showReviewsModal ||
    showMyOrdersModal ||
    showAuthModal ||
    showExitAppDialog
  );

  const lockedScrollYRef = useRef<number>(0);

  useEffect(() => {
    if (isAnyModalOpen) {
      lockedScrollYRef.current = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.classList.add('modal-open');
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
    } else {
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
      const targetY = lockedScrollYRef.current;
      if (targetY > 0 && Math.abs((window.scrollY || 0) - targetY) > 2) {
        window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
      }
    }

    return () => {
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      document.body.style.overscrollBehavior = '';
    };
  }, [isAnyModalOpen]);

  // فحص ما إذا كان التطبيق يعمل كتطبيق مخصص ومثبت لمطعم معين (PWA / WebAPK / Standalone / Dedicated Branch App)
  const isDedicatedRestaurantApp = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      // 0. إذا وجد فرع محقون من السيرفر مسبقاً
      if ((window as any).__UNIFOOD_INITIAL_BRANCH__) return true;

      const params = new URLSearchParams(window.location.search);
      const isStandaloneMode = (
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://') ||
        params.get('installed') === '1' ||
        params.get('app') === '1' ||
        isRunningInNativeApk()
      );

      let cleanPath = '';
      try { cleanPath = decodeURIComponent(window.location.pathname); } catch { cleanPath = window.location.pathname; }
      const pathParts = cleanPath.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
      const hasBranchInPath = (pathParts.length >= 2 && (pathParts[0] === 'r' || pathParts[0] === 'branch' || pathParts[0] === 'b')) ||
        (pathParts.length === 1 && !['admin', 'driver', 'delivery', 'elviery', 'apk', 'download', 'install'].includes(pathParts[0].toLowerCase()));

      const hasBranchInQuery = Boolean(params.get('r') || params.get('branch') || params.get('b'));
      const currentBranchKey = (selectedBranch?.slug || selectedBranch?.id || '').trim().toLowerCase();

      // 1. إذا كان التطبيق في وضع Standalone وله فرع صريح بالمسار أو بالاستعلام أو محدد حالياً
      if (isStandaloneMode && (hasBranchInPath || hasBranchInQuery || selectedBranch)) {
        return true;
      }

      // 2. إذا كان المسار صريحاً لفرع ومحدد كـ PWA
      if (hasBranchInPath && (params.get('installed') === '1' || isStandaloneMode)) {
        return true;
      }

      // 4. إذا كان الرابط يحتوي على وسم التثبيت لمطعم محدد
      if (params.get('installed') === '1' && (Boolean(params.get('r') || params.get('branch')) || selectedBranch)) {
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }, [selectedBranch]);

  // إدارة زر الرجوع في الهاتف (Android Back Button & In-App Navigation)
  const isHandlingPopstateRef = useRef(false);
  const historyDepthRef = useRef(0);

  // تهيئة حارس الرجوع الأولي لمنع الخروج المفاجئ
  useEffect(() => {
    if (typeof window === 'undefined' || isAdminRoute || showDriverPortal || showBranchPortal || isApkRoute) return;
    try {
      window.history.replaceState({ uniFoodRoot: true, depth: 0 }, '');
      window.history.pushState({ uniFoodStep: 1, depth: 1 }, '');
      historyDepthRef.current = 1;
    } catch (_e) {}
  }, [isAdminRoute, showDriverPortal, showBranchPortal, isApkRoute]);

  // تتبع فتح الشاشات الفرعية والنوافذ لدفع خطوة في الـ History
  const currentNavStateKey = [
    Boolean(selectedBranch),
    Boolean(customizingItem),
    Boolean(showCartModal),
    Boolean(showGroupCartModal),
    Boolean(showProfileModal),
    Boolean(trackingOrder),
    Boolean(wheelOrder),
    Boolean(showRecommenderModal),
    Boolean(showReviewsModal),
    Boolean(showMyOrdersModal),
    Boolean(showAuthModal),
    Boolean(showExitAppDialog)
  ].filter(Boolean).length;

  const prevNavCountRef = useRef(0);

  useEffect(() => {
    if (isHandlingPopstateRef.current) return;
    if (currentNavStateKey > prevNavCountRef.current) {
      try {
        window.history.pushState({ uniFoodStep: historyDepthRef.current + 1 }, '');
        historyDepthRef.current += 1;
      } catch (_e) {}
    }
    prevNavCountRef.current = currentNavStateKey;
  }, [currentNavStateKey]);

  // الاستماع لحدث الرجوع (popstate)
  useEffect(() => {
    if (isAdminRoute || showDriverPortal || showBranchPortal || isApkRoute) return;
    const handlePopState = () => {
      // إذا كان حدث popstate التلقائي صادراً من المتصفح خلال أول 1500 ملي ثانية من فتح الصفحة -> تجاهله لمنع الخروج التلقائي
      if (Date.now() - isMountedTimeRef.current < 1500) {
        return;
      }

      isHandlingPopstateRef.current = true;
      historyDepthRef.current = Math.max(0, historyDepthRef.current - 1);

      // أولاً: إذا كانت نافذة الخروج مفتوحة بالفعل ونقر المستخدم زر الرجوع مرة أخرى -> خروج فوري من التطبيق
      if (showExitAppDialog) {
        handleConfirmExit();
        return;
      }
      // ثانياً: إغلاق النوافذ المنبثقة بترتيب أسبقيتها (الأحدث فالأقدم)
      else if (wheelOrder) {
        setWheelOrder(null);
      } else if (showRecommenderModal) {
        setShowRecommenderModal(false);
      } else if (showReviewsModal) {
        setShowReviewsModal(false);
      } else if (customizingItem) {
        setCustomizingItem(null);
        restoreItemScroll();
      } else if (showCartModal) {
        setShowCartModal(false);
      } else if (showGroupCartModal) {
        setShowGroupCartModal(false);
      } else if (showProfileModal) {
        setShowProfileModal(false);
      } else if (trackingOrder) {
        setTrackingOrder(null);
      } else if (showMyOrdersModal) {
        setShowMyOrdersModal(false);
      } else if (showAuthModal) {
        setShowAuthModal(false);
      }
      // ثالثاً: إذا كان المستخدم داخل تطبيق مطعم مثبت أو دخل عبر رابط مباشر للمطعم:
      // نمنع الرجوع لشاشة الموقع الرئيسي نهائياً ونعرض نافذة تأكيد إغلاق التطبيق والخروج
      else if (selectedBranch && (isDedicatedRestaurantApp || enteredDirectlyRef.current)) {
        try {
          window.history.pushState({ uniFoodStep: 1 }, '');
          historyDepthRef.current = 1;
        } catch (_e) {}
        setShowExitAppDialog(true);
      }
      // رابعاً: إذا كان تصفحاً عادياً في الموقع الرئيسي للجامعة وانتقل لمطعم أثناء التصفح -> يرجع لقائمة الفروع الرئيسية
      else if (selectedBranch && !enteredDirectlyRef.current) {
        handleReturnHome();
      }
      // خامساً: إذا كان في الشاشة الرئيسية ولا توجد أي شاشة فرعية -> إظهار تأكيد الخروج
      else {
        try {
          window.history.pushState({ uniFoodStep: 1 }, '');
          historyDepthRef.current = 1;
        } catch (_e) {}
        setShowExitAppDialog(true);
      }

      setTimeout(() => {
        isHandlingPopstateRef.current = false;
        prevNavCountRef.current = [
          Boolean(selectedBranch),
          Boolean(customizingItem),
          Boolean(showCartModal),
          Boolean(showGroupCartModal),
          Boolean(showProfileModal),
          Boolean(trackingOrder),
          Boolean(wheelOrder),
          Boolean(showRecommenderModal),
          Boolean(showReviewsModal),
          Boolean(showMyOrdersModal),
          Boolean(showAuthModal),
          Boolean(showExitAppDialog)
        ].filter(Boolean).length;
      }, 50);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    isAdminRoute,
    showDriverPortal,
    showBranchPortal,
    isApkRoute,
    showExitAppDialog,
    customizingItem,
    showCartModal,
    showGroupCartModal,
    showProfileModal,
    trackingOrder,
    wheelOrder,
    showRecommenderModal,
    showReviewsModal,
    showMyOrdersModal,
    showAuthModal,
    selectedBranch,
    isDedicatedRestaurantApp
  ]);

  const handleConfirmExit = () => {
    setShowExitAppDialog(false);
    if (typeof window !== 'undefined') {
      // 1. Android Native Bridge / Cordova / Capacitor
      if ((window as any).AndroidBridge?.exitApp) {
        try {
          (window as any).AndroidBridge.exitApp();
          return;
        } catch (_e) {}
      }
      if ((window.navigator as any)?.app?.exitApp) {
        try {
          (window.navigator as any).app.exitApp();
          return;
        } catch (_e) {}
      }

      // 2. محاولة إغلاق النافذة
      try {
        window.close();
      } catch (_e) {}

      // 3. الرجوع للخلف في تاريخ المتصفح للخروج من نافذة الـ PWA / WebAPK إلى الشاشة الرئيسية للهاتف
      try {
        window.history.go(-(window.history.length || 10));
      } catch (_e) {
        try {
          window.history.back();
        } catch (_e2) {}
      }
    }
  };

  // فحص روابط التفعيل السريع من الواتساب (WhatsApp Magic Link Auto-Activation)
  useEffect(() => {
    if (typeof window === 'undefined' || isAdminRoute || showDriverPortal || showBranchPortal) return;
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get('verifyToken');

    if (verifyToken) {
      setLoading(true);
      api.verifyPhoneLink(verifyToken)
        .then((res) => {
          if (res.token && res.user) {
            const targetBranchId = res.user.branchId || selectedBranchRef.current?.id || null;
            saveCustomerSessionForScope(res.token, res.user, targetBranchId);
            if (targetBranchId) {
              setActiveCustomerBranchScope(targetBranchId);
            }
            setUser(res.user);
            setActivationToast('تم تفعيل حسابك وتأكيد هاتفك بنجاح! مرحباً بك 🎉🍔');
            // إزالة التوكن من الرابط بسلاسة
            params.delete('verifyToken');
            params.delete('verified');
            const newQuery = params.toString() ? `?${params.toString()}` : window.location.pathname;
            window.history.replaceState({}, '', newQuery);

            // إذا كان التفعيل لحساب تابع لمطعم محدد ولم نكن بداخله، نفتح هذا المطعم تلقائياً
            if (targetBranchId && selectedBranchRef.current?.id !== targetBranchId) {
              handleSelectBranch({ id: targetBranchId, slug: res.branchSlug || targetBranchId });
            }
          }
        })
        .catch((err) => {
          alert(err.message || 'رابط التفعيل غير صالح أو انتهت صلاحيته');
          params.delete('verifyToken');
          params.delete('verified');
          const newQuery = params.toString() ? `?${params.toString()}` : window.location.pathname;
          window.history.replaceState({}, '', newQuery);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isAdminRoute, showDriverPortal, showBranchPortal]);

  // إخفاء إشعار التفعيل التلقائي بعد 6 ثوانٍ
  useEffect(() => {
    if (!activationToast) return;
    const t = setTimeout(() => setActivationToast(null), 6000);
    return () => clearTimeout(t);
  }, [activationToast]);

  // إذا دخل العميل برابط دعوة للسلة الجماعية: يفتح السلة إن كان مسجلاً، أو يطلب تسجيل الدخول أولاً
  useEffect(() => {
    if (pendingOpenGroupCart && !isAdminRoute && !showDriverPortal && !showBranchPortal) {
      if (user) {
        setShowGroupCartModal(true);
        setPendingOpenGroupCart(false);
      } else {
        setShowAuthModal(true);
      }
    }
  }, [pendingOpenGroupCart, user, isAdminRoute, showDriverPortal, showBranchPortal]);

  const handleReturnHome = () => {
    // إذا كان التطبيق مخصصاً لمطعم مثبت، يمنع الخروج للموقع الرئيسي
    if (isDedicatedRestaurantApp) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSelectedBranch(null);
    if (typeof window !== 'undefined') {
      try {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete('branch');
        newUrl.searchParams.delete('r');
        newUrl.searchParams.delete('b');
        newUrl.searchParams.delete('slug');
        newUrl.pathname = '/';
        window.history.pushState({}, '', newUrl.toString());
      } catch (_e) {}
    }
  };

  // عند اختيار فرع، جلب المنيو الخاص به مع إمكانية فتح صنف/عرض محدد تلقائياً
  const handleSelectBranch = async (branch: any, autoOpenItemId?: string | null, autoOpenDeal?: any) => {
    try {
      setLoading(true);
      const data = await api.getBranchMenu(branch.id);
      if (data?.branch?.id) {
        setActiveCustomerBranchScope(data.branch.id);
      }
      setSelectedBranch({
        ...data.branch,
        reviews: data.reviews || [],
        banners: data.banners || [],
        flashDeals: data.flashDeals || [],
        promos: data.promos || [],
      });
      setBranchCategories(data.categories || []);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        try {
          const newUrl = new URL(window.location.href);
          const slugOrId = branch.slug || branch.id;

          // مسح معاملات الاستعلام لتنظيف الرابط
          newUrl.searchParams.delete('branch');
          newUrl.searchParams.delete('r');
          newUrl.searchParams.delete('b');
          newUrl.searchParams.delete('slug');

          // فحص هل الموقع يعمل عبر نطاق فرعي (Subdomain مثل divado.unifood.store)
          const hostParts = window.location.hostname.toLowerCase().split('.');
          const isSubdomain = hostParts.length >= 3 && !['www', 'api', 'admin', 'driver', 'app', 'cdn', 'mail', 'localhost', 'pos', 'portal', 'static'].includes(hostParts[0]) && !/^\d+$/.test(hostParts[0]);

          if (isSubdomain) {
            newUrl.pathname = '/';
          } else {
            // الرابط النظيف المباشر: unifood.store/:slug
            newUrl.pathname = `/${encodeURIComponent(slugOrId)}`;
          }

          const currentCleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
          const isCurrentUrlAlreadyBranch = currentCleanPath === slugOrId || (isSubdomain && currentCleanPath === '');

          if (isCurrentUrlAlreadyBranch && !window.location.search.includes('branch=')) {
            window.history.replaceState({ branchId: branch.id }, '', newUrl.toString());
          } else {
            window.history.pushState({ branchId: branch.id }, '', newUrl.toString());
          }
        } catch (_e) {}
      }
      // إفراغ السلة إذا كانت تخص فرعاً آخر
      if (cart.length > 0 && cart[0].branchId !== branch.id) {
        setCart([]);
      }
      // إذا كان الرابط أو البانر يوجه لصنف/عرض محدد داخل المنيو
      let openedItem = false;
      if (autoOpenItemId && Array.isArray(data.categories)) {
        for (const cat of data.categories) {
          const found = (cat.items || []).find((it: any) => it.id === autoOpenItemId);
          if (found) {
            setCustomizingItem(found);
            openedItem = true;
            break;
          }
        }
      }
      // إذا كان عرضاً مستقلاً (كومبو / فلاش ديل) بدون صنف مرتبط افتح نافذة العرض مباشرة
      if (!openedItem && autoOpenDeal) {
        const dealPrice = Number(autoOpenDeal.discountPrice || autoOpenDeal.price || autoOpenDeal.originalPrice || 0);
        setCustomizingItem({
          id: autoOpenDeal.dbId || autoOpenDeal.menuItemId || autoOpenDeal.id,
          name: autoOpenDeal.title || 'عرض خاص',
          description: autoOpenDeal.subtitle || '',
          basePrice: dealPrice,
          originalBasePrice: autoOpenDeal.originalPrice ? Number(autoOpenDeal.originalPrice) : undefined,
          imageUrl: autoOpenDeal.imageUrl || null,
          isAvailable: true,
          isFlashDeal: true,
          flashDeal: autoOpenDeal,
          branchId: data.branch.id,
          sizes: [],
          modifierGroups: [],
        });
      }
    } catch (err: any) {
      alert(err.message || 'فشل فتح منيو المطعم');
    } finally {
      setLoading(false);
    }
  };

  // تحميل قائمة الفروع عند بدء التطبيق والتحقق من الروابط المباشرة (Direct Links / QR / Banners)
  const loadBranches = async () => {
    try {
      setLoading(true);
      const data = await api.getBranches();
      const loadedBranches = data || [];
      setBranches(loadedBranches);
      try {
        localStorage.setItem('unifood_cached_branches', JSON.stringify(loadedBranches));
      } catch (_e) {}

      // التحقق أولاً إذا كان الرابط مخصصاً لصفحة تثبيت التطبيق APK المباشر للمطعم
      const currentApkInfo = parseApkRoute();
      const isStandaloneMode = (
        isRunningInNativeApk() ||
        new URLSearchParams(window.location.search).get('installed') === '1' ||
        window.location.search.includes('installed') ||
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://')
      );

      if (currentApkInfo.isApkPage) {
        if (isStandaloneMode || isIosDevice) {
          // إذا كان المستخدم على آيفون، أو التطبيق يعمل كـ PWA مثبت على الهاتف، نلغي شاشة التثبيت ونفتح منيو المطعم مباشرة
          setIsApkRoute(false);
        } else {
          if (!isApkRoute) {
            setIsApkRoute(true);
            setApkSlug(currentApkInfo.branchSlug);
          }
          return; // منع فتح منيو الفرع لأن المستخدم في صفحة تثبيت وتنزيل التطبيق
        }
      }

      // فحص إذا كان الرابط يحتوي على معرّف مباشر لمطعم (Slug أو ID) أو صنف/عرض
      if (typeof window !== 'undefined') {
        const branchParam = getRequestedBranchKeyFromUrl();
        const params = new URLSearchParams(window.location.search);
        const itemParam = params.get('item') || params.get('offer');

        if (branchParam) {
          let cleanBranchParam = branchParam;
          try { cleanBranchParam = decodeURIComponent(branchParam); } catch {}
          const normalized = cleanBranchParam.trim().toLowerCase();
          const target = loadedBranches.find(
            (b: any) =>
              b.id === cleanBranchParam ||
              b.id === normalized ||
              (b.slug && b.slug.toLowerCase() === normalized) ||
              (b.name && b.name.toLowerCase() === normalized)
          );
          if (target) {
            handleSelectBranch(target, itemParam);
          } else {
            // محاولة جلب الفرع مباشرة من الـ Backend عبر الـ slug أو الـ id
            api.getBranchMenu(cleanBranchParam)
              .then((menuData) => {
                if (menuData && menuData.branch) {
                  setSelectedBranch({
                    ...menuData.branch,
                    reviews: menuData.reviews || [],
                    banners: menuData.banners || [],
                    flashDeals: menuData.flashDeals || [],
                    promos: menuData.promos || [],
                  });
                  setBranchCategories(menuData.categories || []);
                  setDeletedBranchInfo(null);
                  try {
                    const newUrl = new URL(window.location.href);
                    const slugOrId = menuData.branch.slug || menuData.branch.id;
                    newUrl.searchParams.delete('branch');
                    newUrl.searchParams.delete('r');
                    newUrl.searchParams.delete('b');
                    newUrl.searchParams.delete('slug');
                    const hostParts = window.location.hostname.toLowerCase().split('.');
                    const isSub = hostParts.length >= 3 && !['www', 'api', 'admin', 'driver', 'app', 'cdn', 'mail', 'localhost', 'pos', 'portal', 'static'].includes(hostParts[0]) && !/^\d+$/.test(hostParts[0]);
                    newUrl.pathname = isSub ? '/' : `/${encodeURIComponent(slugOrId)}`;
                    window.history.replaceState({ branchId: menuData.branch.id }, '', newUrl.toString());
                  } catch (_e) {}
                  if (itemParam && Array.isArray(menuData.categories)) {
                    for (const cat of menuData.categories) {
                      const found = (cat.items || []).find((it: any) => it.id === itemParam);
                      if (found) {
                        setCustomizingItem(found);
                        break;
                      }
                    }
                  }
                }
              })
              .catch((err) => {
                console.warn('Could not auto-open branch:', err);
                setSelectedBranch(null);
                setBranchCategories([]);
                setCart([]);
                setDeletedBranchInfo({
                  key: cleanBranchParam,
                  message: 'عذراً، هذا المطعم غير متاح أو تم حذفه من المنظومة'
                });
              });
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // مزامنة المانيفست وأيقونة التطبيق لشاشة الهاتف مع الفرع المختار
  useEffect(() => {
    if (isAdminRoute || showDriverPortal || showBranchPortal) return;
    if (selectedBranch && (selectedBranch.slug || selectedBranch.id)) {
      const branchSlug = (selectedBranch.slug || selectedBranch.id).toLowerCase();

      // تحديث رابط الـ Manifest المخصص للفرع
      const manifestUrl = `/manifest.json?branch=${encodeURIComponent(branchSlug)}`;
      const mLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement;
      if (mLink) {
        mLink.href = manifestUrl;
      }

      // تحديث أيقونة الموقع وأيقونة الهاتف للشاشة الرئيسية بأيقونة PNG موحدة ومربعة
      const branchIcon192 = `/api/branch-icon/${encodeURIComponent(branchSlug)}-192.png`;
      const branchIcon512 = `/api/branch-icon/${encodeURIComponent(branchSlug)}-512.png`;
      const fav = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
      if (fav) fav.href = branchIcon192;
      let apple = document.querySelector('link[rel="apple-touch-icon"]') as HTMLLinkElement;
      if (apple) {
        apple.href = branchIcon512;
      } else {
        apple = document.createElement('link');
        apple.rel = 'apple-touch-icon';
        apple.href = branchIcon512;
        document.head.appendChild(apple);
      }
    }
  }, [selectedBranch, isAdminRoute, showDriverPortal, showBranchPortal]);

  useEffect(() => {
    if (isAdminRoute || showDriverPortal || showBranchPortal) return;
    loadBranches();
    registerServiceWorker();
  }, [isAdminRoute, showDriverPortal, showBranchPortal]);

  useEffect(() => {
    if (isAdminRoute || showDriverPortal || showBranchPortal) return;

    const currentScopeBranchId = selectedBranch?.id || null;
    setActiveCustomerBranchScope(currentScopeBranchId);

    const socketHost = API_BASE_URL.replace('/api', '');
    const token = getCustomerTokenForScope(currentScopeBranchId);
    const socket = io(socketHost, {
      auth: { token: token || '' },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    const getStoredUserId = (): string | null => {
      if (user?.id) return user.id;
      const scoped = getCustomerUserForScope(selectedBranchRef.current?.id || currentScopeBranchId);
      return scoped?.id || null;
    };

    const sendAppState = () => {
      const currentUid = getStoredUserId();
      if (!currentUid) return;
      const state = typeof document !== 'undefined' && document.visibilityState === 'visible' ? 'foreground' : 'background';
      socket.emit('app_state', { role: 'STUDENT', id: currentUid, state });
    };

    const handleVisibility = () => {
      sendAppState();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    socket.on('connect', () => {
      const activeBid = selectedBranchRef.current?.id || currentScopeBranchId;
      const currentUid = getStoredUserId();
      const currentToken = getCustomerTokenForScope(activeBid);
      if (currentUid) {
        socket.emit('join_user', currentUid);
        sendAppState();
        if (currentToken) {
          registerNativeBackgroundSession(currentToken, 'STUDENT', currentUid);
        }
      }
      try {
        const orderKey = activeBid ? `unifood_last_order_${activeBid}` : 'unifood_last_order';
        const lastOrderStr = localStorage.getItem(orderKey);
        if (lastOrderStr) {
          const lastOrder = JSON.parse(lastOrderStr);
          if (lastOrder?.id && (!activeBid || lastOrder.branchId === activeBid)) {
            socket.emit('join_order', lastOrder.id);
          }
        }
      } catch (_e) {}
      const curBranch = selectedBranchRef.current;
      if (curBranch?.id) {
        socket.emit('check_branch_presence', curBranch.id, (isOnline: boolean) => {
          setSelectedBranch((prev: any) => (prev && prev.id === curBranch.id ? { ...prev, isOnline: Boolean(isOnline) } : prev));
        });
      }
    });

    if (token) {
      api.getMe().then((res: any) => {
        const fresh = res?.user || res;
        if (fresh && fresh.id) {
          const scopeMatch = !currentScopeBranchId || !fresh.branchId || fresh.branchId === currentScopeBranchId;
          if (scopeMatch) {
            updateCustomerUserForScope(fresh, currentScopeBranchId);
            setUser(fresh);
            socket.emit('join_user', fresh.id);
            registerNativeBackgroundSession(token, 'STUDENT', fresh.id);
            sendAppState();
          }
        }
      }).catch(() => {});
    }

    // 1. تحديث حالة وتفاصيل الفرع لحظياً (مواعيد العمل، الإغلاق/الفتح، الرسوم، طرق الدفع، التواجد)
    socket.on('branch_status_updated', (data: any) => {
      if (!data) return;
      const targetId = data.branchId;
      const targetSlug = data.slug;
      setBranches(prev => prev.map(b => {
        if (b.id === targetId || (targetSlug && b.slug === targetSlug) || b.slug === targetId) {
          const { branchId: _branchId, ...rest } = data;
          return {
            ...b,
            ...rest,
            isOnline: data.isOnline !== undefined ? data.isOnline : b.isOnline,
            paymentConfig: rest.paymentConfig ? { ...b.paymentConfig, ...rest.paymentConfig } : b.paymentConfig,
          };
        }
        return b;
      }));

      setSelectedBranch((prev: any) => {
        if (!prev) return prev;
        const matches =
          prev.id === targetId ||
          (targetSlug && prev.slug === targetSlug) ||
          prev.slug === targetId ||
          (prev.id && targetId && String(prev.id).toLowerCase() === String(targetId).toLowerCase());

        if (matches) {
          if (data.isDeleted) {
            return null;
          }
          const { branchId: _branchId, ...rest } = data;
          return {
            ...prev,
            ...rest,
            isOnline: data.isOnline !== undefined ? data.isOnline : prev.isOnline,
            paymentConfig: rest.paymentConfig ? { ...prev.paymentConfig, ...rest.paymentConfig } : prev.paymentConfig,
          };
        }
        return prev;
      });
    });

    // تحديث اتصال الفرع الحي بالإنترنت لحظياً (فتح/إغلاق السيستم أو انقطاع النت)
    const handleBranchPresence = ({ branchId, slug, isOnline }: { branchId: string; slug?: string; isOnline: boolean }) => {
      setBranches(prev => prev.map(b => (b.id === branchId || (slug && b.slug === slug) || b.slug === branchId ? { ...b, isOnline } : b)));
      setSelectedBranch((prev: any) => {
        if (!prev) return prev;
        const matches =
          prev.id === branchId ||
          (slug && prev.slug === slug) ||
          prev.slug === branchId ||
          (prev.id && branchId && String(prev.id).toLowerCase() === String(branchId).toLowerCase());

        if (matches) {
          const updated = { ...prev, isOnline };
          // عند عودة المطعم أونلاين، يتم استدعاء بيانات المنيو تلقائياً في الخلفية لتحديث الأصناف والحالة فوراً دون الحاجة لريفريش
          if (isOnline) {
            const directKey = prev.slug || prev.id || branchId;
            api.getBranchMenu(directKey).then((data) => {
              if (data && data.branch) {
                setSelectedBranch((latest: any) => {
                  if (!latest) return data.branch;
                  return {
                    ...latest,
                    ...data.branch,
                    isOnline: true,
                    reviews: data.reviews || latest.reviews || [],
                    banners: data.banners || latest.banners || [],
                    flashDeals: data.flashDeals || latest.flashDeals || [],
                    promos: data.promos || latest.promos || [],
                  };
                });
                if (data.categories && Array.isArray(data.categories)) {
                  setBranchCategories(data.categories);
                }
              }
            }).catch(() => {});
          }
          return updated;
        }
        return prev;
      });
      window.dispatchEvent(new CustomEvent('branch_presence_changed', { detail: { branchId, slug, isOnline } }));
    };

    socket.on('branch_presence_changed', handleBranchPresence);

    // 2. تحديث قائمة الفروع فورياً عند إضافة أو حذف فرع من لوحة الإدارة
    socket.on('branches_list_changed', () => {
      loadBranches();
    });

    // 2.1 تحديث التقييمات لحظياً عند إرسال عميل لتقييم جديد
    socket.on('branch_rating_updated', (payload: { branchId: string; avgRating: number; ratingsCount: number }) => {
      if (!payload?.branchId) return;
      setBranches((prev) =>
        prev.map((b) =>
          b.id === payload.branchId
            ? { ...b, avgRating: payload.avgRating, ratingsCount: payload.ratingsCount }
            : b
        )
      );
      setSelectedBranch((prev: any) => {
        if (!prev || prev.id !== payload.branchId) return prev;
        return { ...prev, avgRating: payload.avgRating, ratingsCount: payload.ratingsCount };
      });
    });

    // 3. تحديث منيو الفرع لحظياً عند إضافة/تعديل/حذف صنف أو قسم أو إضافة
    socket.on('branch_menu_updated', (data: any) => {
      setSelectedBranch((currBranch: any) => {
        if (currBranch && currBranch.id === data.branchId) {
          api.getBranchMenu(data.branchId).then((res) => {
            if (res && res.categories) {
              setBranchCategories(res.categories);
            }
          }).catch(() => {});
        }
        return currBranch;
      });
    });

    // 4. تغيير فوري لحالة توفر الأصناف والإضافات (تفعيل / نفاد فوري من الكاشير)
    socket.on('menu_item_availability_changed', (data: any) => {
      const { branchId: _branchId, type, id, isAvailable, unavailableUntil } = data;
      setBranchCategories((prevCategories: any[]) => {
        if (!Array.isArray(prevCategories)) return prevCategories;
        if (type === 'ITEM') {
          return prevCategories.map((cat: any) => {
            if (!Array.isArray(cat.items)) return cat;
            return {
              ...cat,
              items: cat.items.map((it: any) => {
                if (it.id === id) {
                  return { ...it, isAvailable, unavailableUntil };
                }
                return it;
              }),
            };
          });
        } else if (type === 'MODIFIER') {
          return prevCategories.map((cat: any) => {
            if (!Array.isArray(cat.items)) return cat;
            return {
              ...cat,
              items: cat.items.map((it: any) => {
                if (!Array.isArray(it.modifierGroupLinks)) return it;
                return {
                  ...it,
                  modifierGroupLinks: it.modifierGroupLinks.map((link: any) => {
                    if (!link.group || !Array.isArray(link.group.options)) return link;
                    return {
                      ...link,
                      group: {
                        ...link.group,
                        options: link.group.options.map((opt: any) => {
                          if (opt.id === id) {
                            return { ...opt, isAvailable, unavailableUntil };
                          }
                          return opt;
                        }),
                      },
                    };
                  }),
                };
              }),
            };
          });
        } else if (type === 'CATEGORY') {
          return prevCategories.map((cat: any) => {
            if (cat.id === id) {
              return { ...cat, isAvailable, unavailableUntil };
            }
            return cat;
          });
        }
        return prevCategories;
      });

      setCustomizingItem((currItem: any) => {
        if (currItem && currItem.id === id && type === 'ITEM') {
          return { ...currItem, isAvailable, unavailableUntil };
        }
        return currItem;
      });
    });

    // 5. تحديث البانرات الإعلانية لحظياً
    socket.on('banners_updated', () => {
      window.dispatchEvent(new CustomEvent('banners_updated'));
      setSelectedBranch((currBranch: any) => {
        if (currBranch && currBranch.id) {
          api.getBranchMenu(currBranch.id).then((res) => {
            if (res && res.branch) {
              setSelectedBranch((prev: any) => ({
                ...prev,
                banners: res.banners || [],
                flashDeals: res.flashDeals || [],
                promos: res.promos || [],
              }));
            }
          }).catch(() => {});
        }
        return currBranch;
      });
    });

    // 5.1 تحديث عروض الفلاش والكميات المستهلكة/المتبقية لحظياً لجميع العملاء
    socket.on('flash_deals_updated', () => {
      window.dispatchEvent(new CustomEvent('flash_deals_updated'));
      setSelectedBranch((currBranch: any) => {
        if (currBranch && currBranch.id) {
          api.getBranchMenu(currBranch.id).then((res) => {
            if (res && res.categories) {
              setBranchCategories(res.categories);
              setSelectedBranch((prev: any) => ({
                ...prev,
                banners: res.banners || [],
                flashDeals: res.flashDeals || [],
                promos: res.promos || [],
              }));
            }
          }).catch(() => {});
        }
        return currBranch;
      });
    });

    // 5.2 تحديث السلة الجماعية المشتركة فور إغلاقها من المنشئ
    socket.on('group_cart_updated', (data: any) => {
      if (data?.isClosed) {
        setGroupCartCode((currentCode) => {
          if (currentCode === data.shareCode) {
            localStorage.removeItem('active_group_cart_code');
            alert('تم إغلاق السلة الجماعية من قِبل المنشئ وتوقيف رابط المشاركة.');
            setShowGroupCartModal(false);
            return null;
          }
          return currentCode;
        });
      }
    });

    // 6. تحديث رصيد المحفظة ونقاط الولاء أو حظر الحساب للعميل فورياً
    socket.on('user_profile_updated', (data: any) => {
      setUser((prevUser: any) => {
        if (!prevUser) return prevUser;
        if (data.userId && data.userId !== prevUser.id && data.id !== prevUser.id) return prevUser;
        const merged = { ...prevUser, ...data };
        updateCustomerUserForScope(merged, merged.branchId || selectedBranchRef.current?.id);
        return merged;
      });
    });

    // 7. تحديث شاشة تتبع الطلب المفتوحة لحظياً عند قبول الطلب أو إسناد الطيار أو تغيير الحالة
    socket.on('order_status_updated', (updatedOrder: any) => {
      if (!updatedOrder || !updatedOrder.id) return;
      window.dispatchEvent(new CustomEvent('order_status_updated', { detail: updatedOrder }));

      // بث إشعار التحديث اللحظي للعميل
      notifyOrderStatusPush(updatedOrder, { isRealtimeSocket: true });

      // إذا كان التحديث يحمل اقتراح إضافة خاصة معلق
      if (updatedOrder.customAddonProposal) {
        try {
          const prop = typeof updatedOrder.customAddonProposal === 'string'
            ? JSON.parse(updatedOrder.customAddonProposal)
            : updatedOrder.customAddonProposal;
          if (prop && prop.status === 'PENDING') {
            setPendingAddonToast({
              orderId: updatedOrder.id,
              orderNumber: updatedOrder.orderNumber,
              branchName: updatedOrder.branch?.name || 'المطعم',
              proposal: prop,
              order: updatedOrder,
            });
          } else if (prop && (prop.status === 'ACCEPTED' || prop.status === 'REJECTED')) {
            setPendingAddonToast((curr: any) => (curr?.orderId === updatedOrder.id ? null : curr));
          }
        } catch (_e) {}
      }

      setTrackingOrder((prevOrder: any) => {
        if (!prevOrder || prevOrder.id !== updatedOrder.id) return prevOrder;
        return {
          ...prevOrder,
          ...updatedOrder,
          branch: updatedOrder.branch || prevOrder.branch,
          items: updatedOrder.items || prevOrder.items,
        };
      });
    });

    // 8. استقبال إشعار اقتراح إضافة خاصة من المطعم فورياً للعميل
    socket.on('order_addon_proposal', (payload: any) => {
      if (!payload) return;
      const order = payload.order || { id: payload.orderId, orderNumber: payload.orderNumber };
      const proposal = payload.proposal;
      const branchName = payload.branchName || 'المطعم';

      // تشغيل نغمة تنبيه خاصة بالاقتراح فوراً مع الاهتزاز
      playProposalChime();

      // إشعار النظام / المتصفح
      const pTitle = `🛎️ اقتراح إضافة خاصة من (${branchName})`;
      const pMsg = `يقترح المطعم إضافة "${proposal?.name || 'صنف خاص'}" بسعر (+${proposal?.price || 0} ج.م) للطلب #${payload.orderNumber || ''} - اضغط للمعاينة والرد`;
      sendWebNotification(pTitle, pMsg, `/?openOrder=${payload.orderId}&focus=addonProposal`, `addon_${payload.orderId}`);

      // عرض شريط تنبيه عائم في واجهة التطبيق
      setPendingAddonToast({
        orderId: payload.orderId,
        orderNumber: payload.orderNumber,
        branchName,
        proposal,
        order,
      });

      // إذا كانت شاشة تتبع الطلب لنفس الطلب مفتوحة حالياً، نقوم بتحديثها فورياً والتركيز على القسم
      setTrackingOrder((prev: any) => {
        if (prev && prev.id === payload.orderId) {
          return {
            ...prev,
            customAddonProposal: JSON.stringify(proposal),
            branch: payload.order?.branch || prev.branch,
          };
        }
        return prev;
      });
      setTrackingFocusSection('addonProposal');
    });

    const handleProposalReceived = (e: any) => {
      const detail = e.detail;
      if (detail && detail.proposal && detail.order) {
        setPendingAddonToast({
          orderId: detail.order.id,
          orderNumber: detail.order.orderNumber,
          branchName: detail.order.branch?.name || 'المطعم',
          proposal: detail.proposal,
          order: detail.order,
        });
      }
    };
    window.addEventListener('unifood-addon-proposal-received', handleProposalReceived);

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      window.removeEventListener('unifood-addon-proposal-received', handleProposalReceived);
      socket.disconnect();
    };
  }, [isAdminRoute, showDriverPortal, showBranchPortal, user?.id, selectedBranch?.id]);

  useEffect(() => {
    const token = getCustomerTokenForScope(selectedBranch?.id || null);
    if (user?.id && token) {
      registerNativeBackgroundSession(token, 'STUDENT', user.id);
    }
  }, [user?.id, selectedBranch?.id]);

  // فتح شاشة التتبع والتركيز على تفاصيل الإضافة تلقائياً عند النقر على إشعار خارجي
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const processOpenOrderQuery = (urlStr?: string) => {
      try {
        const urlObj = urlStr ? new URL(urlStr, window.location.origin) : new URL(window.location.href);
        const params = urlObj.searchParams;
        const targetOrderId = params.get('openOrder') || params.get('order');
        const focusTarget = params.get('focus');

        if (targetOrderId) {
          if (!urlStr) {
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.delete('openOrder');
            newUrl.searchParams.delete('order');
            if (newUrl.searchParams.get('focus') === 'addonProposal') {
              newUrl.searchParams.delete('focus');
            }
            window.history.replaceState({}, '', newUrl.toString());
          }

          api.getOrder(targetOrderId)
            .then((orderData) => {
              if (orderData && orderData.id) {
                setTrackingOrder(orderData);
                if (focusTarget) {
                  setTrackingFocusSection(focusTarget);
                }
              }
            })
            .catch((err) => {
              console.error('Failed to open order from notification param:', err);
            });
        }
      } catch (_e) {}
    };

    // 1. فحص الرابط المباشر عند بدء تشغيل الصفحة
    processOpenOrderQuery();

    // 2. استقبال رسالة النقر على الإشعار من ServiceWorker في حال كانت الصفحة مفتوحة بالخلفية
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_TO' && event.data?.url) {
        processOpenOrderQuery(event.data.url);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, []);

  const handleOpenAddonProposal = async (orderId: string, directOrder?: any) => {
    try {
      let orderToOpen = directOrder;
      if (!orderToOpen || !orderToOpen.items) {
        orderToOpen = await api.getOrder(orderId);
      }
      setTrackingOrder(orderToOpen);
      setTrackingFocusSection('addonProposal');
      setPendingAddonToast(null);
    } catch (_err) {
      if (directOrder) {
        setTrackingOrder(directOrder);
        setTrackingFocusSection('addonProposal');
        setPendingAddonToast(null);
      }
    }
  };

  if (isSmsGatewayRoute) {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white font-bold" dir="rtl">جاري تحميل بوابة رسائل SMS...</div>}>
        <SmsGatewayClientPage />
      </React.Suspense>
    );
  }

  if (showBranchPortal) {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-slate-900 flex items-center justify-center text-white font-bold" dir="rtl">جاري تحميل لوحة تحكم مدير المطعم...</div>}>
        <BranchPortal onClose={() => { window.location.href = '/'; }} />
      </React.Suspense>
    );
  }

  if (isAdminRoute) {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-slate-900 flex items-center justify-center text-white font-bold" dir="rtl">جاري تحميل لوحة التحكم...</div>}>
        <AdminPage />
      </React.Suspense>
    );
  }

  if (showDriverPortal) {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-slate-900 flex items-center justify-center text-white font-bold" dir="rtl">جاري تحميل بوابة كابتن التوصيل...</div>}>
        <DriverPortal onClose={() => setShowDriverPortal(false)} />
      </React.Suspense>
    );
  }

  if (isApkRoute) {
    return (
      <InstallApkPage
        initialSlug={apkSlug}
        onNavigateHome={() => {
          setIsApkRoute(false);
          const url = new URL(window.location.href);
          url.pathname = '/';
          url.search = '';
          window.history.pushState({}, '', url.toString());
        }}
      />
    );
  }

  const handleLogout = () => {
    clearNativeBackgroundSession();
    clearCustomerSessionForScope(selectedBranch?.id || null);
    if (!selectedBranch?.id || user?.role === 'SUPERADMIN') {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
    }
    setUser(null);
  };

  const handleOpenGroupCartClick = () => {
    if (!user) {
      setPendingOpenGroupCart(true);
      setShowAuthModal(true);
      return;
    }
    setShowGroupCartModal(true);
  };

  const handleActiveGroupCodeChange = (code: string | null) => {
    if (code) {
      localStorage.setItem('active_group_cart_code', code);
      setGroupCartCode(code);
    } else {
      localStorage.removeItem('active_group_cart_code');
      setGroupCartCode(null);
    }
  };

  const savedItemScrollYRef = useRef<number>(0);
  const savedItemIdRef = useRef<string | null>(null);

  const restoreItemScroll = () => {
    if (typeof window === 'undefined') return;
    const savedYStr = sessionStorage.getItem('unifood_last_item_scroll_y');
    const savedY = savedYStr ? parseInt(savedYStr, 10) : savedItemScrollYRef.current;

    const performRestore = () => {
      if (savedY >= 0 && Math.abs((window.scrollY || 0) - savedY) > 2) {
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
      }
    };

    requestAnimationFrame(performRestore);
  };

  const handleAddToCart = async (itemToAdd: any) => {
    const targetItemId = itemToAdd.menuItemId || itemToAdd.id;
    const incomingQty = Math.max(1, Number(itemToAdd.quantity) || 1);
    const branchMenuItem = (branchCategories || [])
      .flatMap((cat: any) => cat?.items || [])
      .find((it: any) => it?.id === targetItemId);
    const maxStock =
      typeof branchMenuItem?.stockQuantity === 'number'
        ? branchMenuItem.stockQuantity
        : typeof itemToAdd.stockQuantity === 'number'
          ? itemToAdd.stockQuantity
          : null;

    if (maxStock !== null) {
      const existingQty = cart
        .filter((ci: any) => (ci.menuItemId || ci.id) === targetItemId)
        .reduce((sum: number, ci: any) => sum + Math.max(1, Number(ci.quantity) || 1), 0);
      if (existingQty + incomingQty > maxStock) {
        alert(
          maxStock <= 0
            ? `عذراً، نفدت الكمية المتاحة من "${itemToAdd.itemName || itemToAdd.name || 'هذا الصنف'}"`
            : `الكمية المتاحة من "${itemToAdd.itemName || itemToAdd.name || 'هذا الصنف'}" هي ${maxStock} فقط`
        );
        return;
      }
    }

    // إذا كان العميل مشتركاً حالياً في "السلة الجماعية"، نضيف الصنف مباشرة لحسابه في السلة الجماعية!
    if (groupCartCode && user) {
      try {
        await api.addGroupCartItem(groupCartCode, {
          studentName: user.name,
          menuItemId: itemToAdd.menuItemId || itemToAdd.id,
          itemName: itemToAdd.itemName || itemToAdd.name,
          sizeName: itemToAdd.sizeName,
          unitPrice: itemToAdd.unitPrice,
          quantity: itemToAdd.quantity || 1,
          notes: itemToAdd.notes,
          selectedModifiers: itemToAdd.selectedModifiers,
        });
        setShowGroupCartModal(true);
        return;
      } catch (err: any) {
        alert(err.message || 'فشل إضافة الصنف للسلة الجماعية');
      }
    }
    // إذا مر أكثر من ساعة على الأصناف الموجودة في السلة، ننبه العميل هل يريد الإكمال عليها أم إفراغها
    if (cart.length > 0 && isCartStale()) {
      setPendingItemToAdd(itemToAdd);
      setShowRestoredCartModal(true);
      return;
    }

    setCart([...cart, { ...itemToAdd, branchId: selectedBranch?.id || cart[0]?.branchId }]);
    touchCartTimestamp();
  };

  const handleKeepRestoredAndAdd = () => {
    if (pendingItemToAdd) {
      setCart([...cart, { ...pendingItemToAdd, branchId: selectedBranch?.id || cart[0]?.branchId }]);
      touchCartTimestamp();
    }
    setShowRestoredCartModal(false);
    setPendingItemToAdd(null);
  };

  const handleClearRestoredAndAdd = () => {
    if (pendingItemToAdd) {
      setCart([{ ...pendingItemToAdd, branchId: selectedBranch?.id }]);
      touchCartTimestamp();
    } else {
      setCart([]);
    }
    setShowRestoredCartModal(false);
    setPendingItemToAdd(null);
  };

  const handleCancelRestoredPrompt = () => {
    setShowRestoredCartModal(false);
    setPendingItemToAdd(null);
  };

  const handleReorder = async (order: any) => {
    let availableMenuItemIds = new Set<string>();
    try {
      const data = await api.getBranchMenu(order.branchId);
      if (data?.branch) {
        setSelectedBranch(data.branch);
        setBranchCategories(data.categories || []);
      }
      for (const cat of data?.categories || []) {
        for (const it of cat?.items || []) {
          if (it?.id) availableMenuItemIds.add(it.id);
        }
      }
    } catch (_e) {
      let targetBranch = branches.find((b: any) => b.id === order.branchId);
      if (!targetBranch) {
        try {
          const allBranches = await api.getBranches();
          targetBranch = (allBranches || []).find((b: any) => b.id === order.branchId);
        } catch (_err) {}
      }
      if (targetBranch) {
        setSelectedBranch(targetBranch);
      }
    }

    let skippedCustomCount = 0;
    let skippedUnavailableCount = 0;

    const reorderedItems = (order.items || [])
      .filter((it: any) => {
        if (!it?.menuItemId || typeof it.menuItemId !== 'string') {
          skippedCustomCount += 1;
          return false;
        }
        if (availableMenuItemIds.size > 0 && !availableMenuItemIds.has(it.menuItemId)) {
          skippedUnavailableCount += 1;
          return false;
        }
        return true;
      })
      .map((it: any) => {
        let mods: any[] = [];
        if (it.selectedModifiers) {
          try {
            const parsedMods =
              typeof it.selectedModifiers === 'string' ? JSON.parse(it.selectedModifiers) : it.selectedModifiers;
            if (Array.isArray(parsedMods)) {
              mods = parsedMods.filter((m: any) => Boolean(m && typeof m === 'object'));
            }
          } catch (_e) {}
        }
        const safeQty = Math.max(1, Number(it.quantity) || 1);
        const safeUnitPrice = Number(it.unitPrice) || 0;
        const safeTotalPrice = Number(it.totalPrice) || safeUnitPrice * safeQty;
        return {
          menuItemId: it.menuItemId,
          id: it.menuItemId,
          name: it.itemName,
          itemName: it.itemName,
          sizeName: it.sizeName,
          unitPrice: safeUnitPrice,
          totalPrice: safeTotalPrice,
          quantity: safeQty,
          selectedModifiers: mods,
          notes: it.notes || '',
          branchId: order.branchId,
        };
      });

    if (reorderedItems.length === 0) {
      alert('عذراً، أصناف هذا الطلب لم تعد متاحة في المنيو حالياً.');
      return;
    }

    setCart(reorderedItems);
    touchCartTimestamp();
    setShowMyOrdersModal(false);
    setShowCartModal(true);

    if (skippedCustomCount > 0 || skippedUnavailableCount > 0) {
      setActivationToast(
        skippedCustomCount > 0
          ? 'تم تجهيز الطلب في السلة (تم استبعاد الإضافة الخاصة المؤقتة ويمكنك تعديل السلة) 🛒'
          : 'تم تجهيز الأصناف المتاحة من طلبك في السلة 🛒'
      );
      setTimeout(() => setActivationToast(null), 4000);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100 flex flex-col font-sans">
      {/* إشعار التفعيل السريع لحساب العميل */}
      {activationToast && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] w-11/12 max-w-md bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3 animate-bounce border border-emerald-400">
          <div className="flex items-center gap-2.5 text-xs font-black">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-200" />
            <span>{activationToast}</span>
          </div>
          <button
            onClick={() => setActivationToast(null)}
            className="p-1 hover:bg-emerald-700 rounded-lg text-white/80 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Mobile/Desktop Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-3 sm:px-4 py-2.5 shadow-sm w-full">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          {/* Right: Logo & Restaurant Brand */}
          <div
            onClick={() => {
              if (isDedicatedRestaurantApp) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                handleReturnHome();
              }
            }}
            className="cursor-pointer shrink-0 flex items-center gap-2"
            title={selectedBranch ? selectedBranch.name : 'الرئيسية — منصة UniFood'}
          >
            {isDedicatedRestaurantApp && selectedBranch?.logoUrl ? (
              <>
                <img
                  src={getFullImageUrl(selectedBranch.logoUrl)}
                  alt={selectedBranch.name}
                  className="w-8 h-8 rounded-xl object-cover border border-slate-200 shadow-2xs"
                />
                <span className="font-black text-xs sm:text-sm text-slate-900 truncate max-w-[150px] sm:max-w-xs">
                  {selectedBranch.name}
                </span>
              </>
            ) : (
              <Logo size="sm" />
            )}
          </div>

          {/* Left: User & Orders Tools (All h-9 shrink-0 so nothing ever overlaps) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Group Cart Button (only shown inside branch view) */}
            {selectedBranch && (
              <button
                onClick={handleOpenGroupCartClick}
                className={`h-9 px-2 sm:px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
                  groupCartCode
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-100'
                }`}
                title="مشاركة سلة جماعية مع أصدقائك"
              >
                <Users className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">طلب جماعي</span>
                {groupCartCode && (
                  <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse shrink-0" />
                )}
              </button>
            )}

            {/* Quick Cart Button (shown on home screen or desktop) */}
            {cart.length > 0 && !selectedBranch && (
              <button
                onClick={() => {
                  const b = branches.find(item => item.id === cart[0]?.branchId);
                  if (b) {
                    handleSelectBranch(b).then(() => setShowCartModal(true));
                  }
                }}
                className="relative h-9 px-2 sm:px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all active:scale-95 shrink-0"
                title="عرض سلة الطلبات"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">السلة</span>
                <span className="bg-white text-indigo-700 text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none">
                  {cart.reduce((s, i) => s + i.quantity, 0)}
                </span>
              </button>
            )}

            {/* Header User & Auth Tools (Shown inside Branch view, or if SuperAdmin on home) */}
            {selectedBranch ? (
              user ? (
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {user.role === 'SUPERADMIN' && (
                    <button
                      onClick={() => {
                        window.location.href = '/admin';
                      }}
                      className="h-9 px-2 sm:px-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1 sm:gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
                      title="فتح لوحة تحكم إدارة المنظومة"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300" />
                      <span className="hidden sm:inline">لوحة الإدارة</span>
                    </button>
                  )}

                  <button
                    onClick={() => setShowMyOrdersModal(true)}
                    className="h-9 px-2 sm:px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 rounded-xl text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors shrink-0 cursor-pointer"
                    title="طلباتي السابقة والحالية"
                  >
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>طلباتي</span>
                  </button>

                  <button
                    onClick={() => setShowProfileModal(true)}
                    className="h-9 px-2 sm:px-2.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    title={isPointsFeatureEnabled ? 'حسابي والمحفظة ونقاط الولاء' : 'حسابي والمحفظة'}
                  >
                    <User className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="hidden sm:inline max-w-[80px] truncate">{user.name.split(' ')[0]}</span>
                    {isPointsFeatureEnabled && (
                      <span className="flex bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-lg text-[10px] font-black items-center gap-0.5 leading-none shrink-0">
                        <span>★</span>
                        <span>{user.loyaltyPoints ?? 0}</span>
                      </span>
                    )}
                  </button>

                  <button
                    onClick={handleLogout}
                    className="h-9 px-2 sm:px-2.5 bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/80 rounded-xl flex items-center justify-center gap-1 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    title="تسجيل الخروج"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span className="hidden md:inline">خروج</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="h-9 px-2.5 sm:px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-sm flex items-center justify-center transition-all shrink-0 cursor-pointer"
                >
                  دخول / حساب
                </button>
              )
            ) : (
              /* في الصفحة الرئيسية: إخفاء أزرار تسجيل الدخول، وإظهار لوحة الإدارة فقط للمسؤولين */
              user?.role === 'SUPERADMIN' ? (
                <button
                  onClick={() => {
                    window.location.href = '/admin';
                  }}
                  className="h-9 px-2.5 sm:px-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
                  title="فتح لوحة تحكم إدارة المنظومة"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300" />
                  <span>لوحة الإدارة</span>
                </button>
              ) : null
            )}
          </div>
        </div>
      </header>

      {/* Active Group Cart Persistent Banner */}
      {groupCartCode && user && (
        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white px-3 sm:px-4 py-2.5 shadow-md w-full">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                أنت الآن في <strong>السلة الجماعية ({groupCartCode})</strong> — أي وجبة تضيفها من المنيو ستنزل في طلبك!
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setShowGroupCartModal(true)}
                className="px-2.5 py-1 bg-white text-purple-800 hover:bg-purple-50 rounded-lg font-black transition-all whitespace-nowrap"
              >
                فتح السلة
              </button>
              <button
                onClick={() => handleActiveGroupCodeChange(null)}
                className="px-2 py-1 bg-black/25 hover:bg-black/40 text-white rounded-lg font-bold transition-all whitespace-nowrap"
              >
                مغادرة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 max-w-3xl w-full mx-auto overflow-x-hidden ${
        selectedBranch
          ? 'pt-1.5 px-3 pb-3 sm:pt-2 sm:px-4 sm:pb-4'
          : 'p-3 sm:p-4'
      }`}>
        {deletedBranchInfo ? (
          <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
            <div className="w-20 h-20 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center text-4xl mb-4 shadow-sm">
              🏪
            </div>
            <span className="px-3.5 py-1 bg-rose-100 text-rose-700 text-xs font-black rounded-full mb-3">
              رابط غير متاح
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
              عذراً، هذا المطعم غير متاح أو تم حذفه
            </h2>
            <p className="text-sm text-slate-600 max-w-md mb-6 leading-relaxed">
              المطعم الذي تحاول الوصول إليه عبر الرابط لم يعد متوفراً على منصة UniFood (ربما تم حذفه من قِبل الإدارة أو تم إيقاف حسابه).
            </p>
            <button
              onClick={() => {
                setDeletedBranchInfo(null);
                setSelectedBranch(null);
                try {
                  const newUrl = new URL(window.location.href);
                  newUrl.pathname = '/';
                  newUrl.search = '';
                  newUrl.hash = '';
                  window.history.pushState({}, '', newUrl.toString());
                } catch (_e) {}
                loadBranches();
              }}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              <span>تصفح جميع المطاعم المتاحة</span>
              <span>🍔</span>
            </button>
          </div>
        ) : selectedBranch ? (
          <BranchMenu
            branch={selectedBranch}
            categories={branchCategories}
            cart={cart}
            user={user}
            onBack={handleReturnHome}
            onSelectItem={(item) => {
              const currentY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
              savedItemScrollYRef.current = currentY;
              savedItemIdRef.current = item?.id || null;
              try {
                sessionStorage.setItem('unifood_last_item_scroll_y', String(currentY));
                if (item?.id) {
                  sessionStorage.setItem('unifood_last_item_id', String(item.id));
                }
              } catch (_e) {}
              setCustomizingItem(item);
            }}
            onOpenCart={() => setShowCartModal(true)}
            onTrackOrder={(order) => setTrackingOrder(order)}
            onQuickReorder={handleReorder}
            onRequireAuth={() => setShowAuthModal(true)}
            onLogout={handleLogout}
            onOpenMyOrders={() => setShowMyOrdersModal(true)}
            onOpenProfile={() => setShowProfileModal(true)}
            showRecommenderModal={showRecommenderModal}
            onOpenRecommender={() => setShowRecommenderModal(true)}
            onCloseRecommender={() => setShowRecommenderModal(false)}
            showReviewsModal={showReviewsModal}
            onOpenReviews={() => setShowReviewsModal(true)}
            onCloseReviews={() => setShowReviewsModal(false)}
          />
        ) : (!deletedBranchInfo && (requestedBranchKey || isDedicatedRestaurantApp)) ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-500 py-16 animate-fadeIn">
            <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-bold text-slate-600">جاري فتح قائمة المطعم...</span>
          </div>
        ) : (
          <LandingPage
            branches={branches}
            onSelectBranch={handleSelectBranch}
            user={user}
            globalLoyaltyEnabled={globalLoyaltyEnabled}
            onOpenAuth={() => setShowAuthModal(true)}
            onOpenMyOrders={() => setShowMyOrdersModal(true)}
            onOpenProfile={() => setShowProfileModal(true)}
          />
        )}
      </main>

      {/* Modals */}
      {customizingItem && (
        <ItemCustomizeModal
          item={customizingItem}
          onAddToCart={handleAddToCart}
          onClose={() => {
            setCustomizingItem(null);
            restoreItemScroll();
          }}
        />
      )}

      {showCartModal && selectedBranch && (
        <CartCheckoutModal
          cart={cart}
          branch={selectedBranch}
          user={user}
          groupCartDetails={groupCartDetailsForCheckout}
          onUpdateCart={handleUpdateCart}
          onRequireAuth={() => setShowAuthModal(true)}
          onOrderSuccess={(createdOrder) => {
            setTrackingOrder(createdOrder);
            const isWheelEnabled =
              createdOrder?.branch?.spinWheelEnabled !== undefined
                ? Boolean(createdOrder.branch.spinWheelEnabled)
                : selectedBranch?.spinWheelEnabled !== false;
            setWheelOrder(isWheelEnabled ? createdOrder : null);
            window.dispatchEvent(new CustomEvent('order_created', { detail: createdOrder }));
            setGroupCartDetailsForCheckout(null);
            handleActiveGroupCodeChange(null);
            try {
              const targetBid = createdOrder?.branchId || selectedBranch?.id;
              const orderStorageKey = targetBid ? `unifood_last_order_${targetBid}` : 'unifood_last_order';
              localStorage.setItem(orderStorageKey, JSON.stringify(createdOrder));
              const scopedUser = getCustomerUserForScope(targetBid);
              if (scopedUser) setUser(scopedUser);
            } catch (_e) {}
          }}
          onClose={() => {
            setShowCartModal(false);
            setGroupCartDetailsForCheckout(null);
          }}
        />
      )}

      {showGroupCartModal && user && (
        <GroupCartModal
          branchId={selectedBranch?.id || branches[0]?.id || ''}
          branchName={selectedBranch?.name || branches[0]?.name || 'المطعم'}
          branches={branches}
          user={user}
          initialCode={groupCartCode}
          onClose={() => {
            setShowGroupCartModal(false);
          }}
          onActiveCodeChange={(code) => handleActiveGroupCodeChange(code)}
          onBrowseBranchMenu={(targetBranchId) => {
            setShowGroupCartModal(false);
            const target = branches.find((b: any) => b.id === targetBranchId) || selectedBranch || branches[0];
            if (target) {
              handleSelectBranch(target);
            }
          }}
          onCheckoutGroupCart={async (groupData) => {
            let target = branches.find((b: any) => b.id === groupData.branchId) || selectedBranch;
            if (!target || target.id !== groupData.branchId) {
              try {
                const menuRes = await api.getBranchMenu(groupData.branchId);
                if (menuRes?.branch) {
                  target = menuRes.branch;
                  setSelectedBranch(menuRes.branch);
                  setBranchCategories(menuRes.categories || []);
                }
              } catch {}
            } else {
              setSelectedBranch(target);
            }
            setCart(groupData.items);
            setGroupCartDetailsForCheckout(groupData.groupCartDetails);
            setShowGroupCartModal(false);
            setShowCartModal(true);
          }}
        />
      )}

      {showProfileModal && user && (
        <ProfileModal
          user={user}
          branch={selectedBranch}
          globalLoyaltyEnabled={globalLoyaltyEnabled}
          socket={socketRef.current}
          onUpdateUser={(updated) => setUser(updated)}
          onClose={() => setShowProfileModal(false)}
          onLogout={handleLogout}
        />
      )}

      {/* شريط عائم تفاعلي لإشعار اقتراح إضافة خاصة من المطعم */}
      {pendingAddonToast && (
        <div
          dir="rtl"
          className="fixed top-3 inset-x-3 sm:inset-x-auto sm:right-4 sm:max-w-md z-[9999] cursor-pointer animate-fadeIn"
          onClick={() => handleOpenAddonProposal(pendingAddonToast.orderId, pendingAddonToast.order)}
        >
          <div className="bg-gradient-to-r from-purple-800 via-indigo-900 to-purple-900 text-white p-3.5 sm:p-4 rounded-3xl shadow-2xl shadow-purple-950/60 border-2 border-purple-400/60 backdrop-blur-md flex items-center gap-3 transition-transform hover:scale-[1.02] active:scale-98 ring-4 ring-purple-500/20">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-2xl shrink-0 animate-bounce">
              🛎️
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-black text-purple-200">
                  اقتراح إضافة خاصة • {pendingAddonToast.branchName}
                </span>
                <span className="text-xs font-mono font-black text-amber-300 bg-black/40 px-2 py-0.5 rounded-lg border border-amber-300/30">
                  +{pendingAddonToast.proposal?.price} ج.م
                </span>
              </div>
              <p className="text-sm font-black text-white truncate mt-0.5">
                {pendingAddonToast.proposal?.name || 'صنف خاص'}
              </p>
              <p className="text-[11px] text-purple-200 font-bold">
                اضغط هنا للمعاينة والموافقة أو الرفض 👈
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPendingAddonToast(null);
              }}
              className="p-1.5 text-purple-300 hover:text-white hover:bg-white/15 rounded-full transition-colors cursor-pointer"
              title="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {trackingOrder && (
        <OrderTrackingModal
          order={trackingOrder}
          globalLoyaltyEnabled={globalLoyaltyEnabled}
          focusSection={trackingFocusSection}
          onOrderUpdated={(updatedOrder) => {
            setTrackingOrder(updatedOrder);
            window.dispatchEvent(new CustomEvent('order_status_updated', { detail: updatedOrder }));
            try {
              const targetBid = updatedOrder?.branchId || selectedBranch?.id;
              const scopedUser = getCustomerUserForScope(targetBid);
              if (scopedUser) setUser(scopedUser);
            } catch (_e) {}
            if (updatedOrder.status === 'REJECTED') {
              api.getMe().then(res => {
                if (res?.user) {
                  updateCustomerUserForScope(res.user, res.user.branchId || selectedBranch?.id);
                  setUser(res.user);
                }
              }).catch(() => {});
            }
          }}
          onClose={() => {
            setTrackingOrder(null);
            setTrackingFocusSection(null);
          }}
        />
      )}

      {wheelOrder && wheelOrder?.branch?.spinWheelEnabled !== false && (
        <SpinTheWheelModal
          order={wheelOrder}
          onClose={() => setWheelOrder(null)}
          onRewardClaimed={(_prize, updatedUser) => {
            if (updatedUser) {
              setUser((prev: any) => {
                const merged = { ...prev, ...updatedUser };
                updateCustomerUserForScope(merged, merged.branchId || wheelOrder?.branchId || selectedBranch?.id);
                return merged;
              });
            }
          }}
        />
      )}

      {showMyOrdersModal && (
        <MyOrdersModal
          globalLoyaltyEnabled={globalLoyaltyEnabled}
          onSelectOrderToTrack={(o) => setTrackingOrder(o)}
          onReorder={handleReorder}
          onClose={() => setShowMyOrdersModal(false)}
        />
      )}

      {showAuthModal && (
        <AuthModal
          branch={selectedBranch}
          onSuccess={(u) => {
            setUser(u);
            if (pendingOpenGroupCart) {
              setPendingOpenGroupCart(false);
              setShowGroupCartModal(true);
            }
          }}
          onClose={() => {
            setShowAuthModal(false);
            setPendingOpenGroupCart(false);
          }}
        />
      )}

      {/* نافذة تنبيه الأصناف السابقة في السلة من جلسة سابقة */}
      {showRestoredCartModal && pendingItemToAdd && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeIn" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 sm:p-6 shadow-2xl border border-amber-200 text-center space-y-4 animate-scaleUp">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-black text-slate-900">
                لديك أصناف سابقة في السلة! 🛒
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                مر أكثر من ساعة على وجود <strong className="text-amber-700 font-black">{cart.reduce((s, i) => s + (i.quantity || 1), 0)} أصناف</strong> في السلة بقيمة <strong className="text-slate-900 font-black">{cart.reduce((s, i) => s + (i.totalPrice || ((i.unitPrice || 0) * (i.quantity || 1))), 0)} ج.م</strong>.
              </p>
              <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-right text-[11px] text-slate-700">
                <span className="font-bold text-slate-400 block mb-0.5">الصنف الجديد المراد إضافته:</span>
                <span className="font-black text-indigo-700 block truncate">
                  + {pendingItemToAdd.itemName || pendingItemToAdd.name} ({pendingItemToAdd.totalPrice || pendingItemToAdd.unitPrice} ج.م)
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleKeepRestoredAndAdd}
                className="w-full py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-600/20 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>الاحتفاظ بالسلة السابقة والإضافة عليها</span>
              </button>

              <button
                type="button"
                onClick={handleClearRestoredAndAdd}
                className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>إفراغ السلة السابقة والبدء من جديد</span>
              </button>

              <button
                type="button"
                onClick={handleCancelRestoredPrompt}
                className="w-full py-1.5 text-slate-400 hover:text-slate-600 text-xs font-bold transition-colors cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* زر السلة العائم في الشاشة على اليمين عند تصفح الصفحة الرئيسية مع وجود أصناف في السلة */}
      {!selectedBranch && cart.length > 0 && !isAnyModalOpen && (
        <div className="fixed bottom-5 sm:bottom-6 right-4 sm:right-6 z-40 pb-safe animate-fadeIn" dir="rtl">
          <button
            type="button"
            onClick={() => {
              const targetBranchId = cart[0]?.branchId;
              const b = branches.find((item: any) => item.id === targetBranchId);
              if (b) {
                handleSelectBranch(b).then(() => setShowCartModal(true));
              } else if (targetBranchId) {
                api.getBranchMenu(targetBranchId).then((data) => {
                  if (data && data.branch) {
                    setSelectedBranch(data.branch);
                    setBranchCategories(data.categories || []);
                    setShowCartModal(true);
                  }
                });
              }
            }}
            className="group flex items-center gap-2.5 pl-3.5 sm:pl-4 pr-2.5 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-[0_12px_32px_rgba(79,70,229,0.38)] border border-indigo-500/60 backdrop-blur-md active:scale-95 hover:scale-105 transition-all duration-200 cursor-pointer"
            title="عرض سلة المشتريات"
          >
            <div className="relative shrink-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center shadow-md transition-transform group-hover:rotate-6">
                <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 bg-rose-500 text-white text-[11px] font-black rounded-full flex items-center justify-center border-2 border-slate-900 shadow-md">
                {cart.reduce((s, i) => s + (i.quantity || 1), 0)}
              </span>
            </div>

            <div className="text-right min-w-0 pr-0.5">
              <div className="text-[11px] font-bold text-slate-300 flex items-center gap-1 leading-tight">
                <span>السلة</span>
                <span className="text-[10px] text-indigo-300 font-bold font-mono">({cart.reduce((s, i) => s + (i.quantity || 1), 0)})</span>
              </div>
              <div className="text-sm sm:text-base font-black text-white font-mono leading-tight mt-0.5">
                {cart.reduce((s, i) => s + (i.totalPrice || ((i.unitPrice || 0) * (i.quantity || 1))), 0)} ج.م
              </div>
            </div>

            <span className="mr-1 px-2.5 py-1 text-[11px] font-black rounded-full bg-indigo-600 group-hover:bg-indigo-500 text-white flex items-center gap-1 transition-all shrink-0 shadow-2xs">
              <span>عرض</span>
              <span className="text-xs transition-transform group-hover:-translate-x-0.5">←</span>
            </span>
          </button>
        </div>
      )}

      {/* Exit App Confirmation Dialog */}
      {showExitAppDialog && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fadeIn overscroll-contain" dir="rtl">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-scaleUp border border-slate-100 text-center overscroll-contain">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <LogOut className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-black text-slate-900 text-base">
                {selectedBranch ? `الخروج من تطبيق ${selectedBranch.name}` : 'الخروج من تطبيق UniFood'}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                {selectedBranch
                  ? `هل أنت متأكد من رغبتك في إغلاق تطبيق ${selectedBranch.name} والخروج الآن؟`
                  : 'هل أنت متأكد من رغبتك في إغلاق التطبيق والخروج الآن؟'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowExitAppDialog(false);
                  try {
                    window.history.pushState({ uniFoodStep: 1 }, '');
                  } catch {}
                }}
                className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors"
              >
                البقاء في التطبيق
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black text-xs shadow-md shadow-rose-600/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <span>نعم، إغلاق</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
