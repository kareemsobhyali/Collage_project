import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MapPin, 
  MapPinOff,
  Phone, 
  Plus, 
  ShoppingBag, 
  Store,
  Clock,
  PowerOff,
  ChevronRight,
  ChevronLeft,
  UtensilsCrossed,
  Heart,
  Star,
  X,
  CheckCircle2,
  Copy,
  Check,
  Flame,
  Zap,
  Truck,
  ChefHat,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Download,
  User,
  LogOut,
  ShieldCheck,
  Tag,
  Ticket,
  ImageIcon,
  ExternalLink
} from 'lucide-react';
import { api, getFullImageUrl, isBranchOpenByHours, sanitizePromoCodeValue } from '../services/api';
import { notifyOrderStatusPush } from '../services/notifications';
import { getDisplayAddress, getStoredClientCoords, isBranchInDeliveryZone } from '../services/campusLocations';
import { getItemFallbackImage } from '../utils/foodImages';
import { SmartRecommenderModal } from './SmartRecommenderModal';

import { BranchRestaurantTab } from './branch-menu/BranchRestaurantTab';
import { BranchOrdersAndDealsTabs } from './branch-menu/BranchOrdersAndDealsTabs';
import { BranchReviewsAndCartFloating } from './branch-menu/BranchReviewsAndCartFloating';
interface BranchMenuProps {
  branch: any;
  categories: any[];
  cart: any[];
  user?: any | null;
  onBack?: () => void;
  onSelectItem: (item: any) => void;
  onOpenCart: () => void;
  onTrackOrder?: (order: any) => void;
  onQuickReorder?: (order: any) => void;
  onRequireAuth?: () => void;
  onLogout?: () => void;
  onOpenMyOrders?: () => void;
  onOpenProfile?: () => void;
  showRecommenderModal?: boolean;
  onOpenRecommender?: () => void;
  onCloseRecommender?: () => void;
  showReviewsModal?: boolean;
  onOpenReviews?: () => void;
  onCloseReviews?: () => void;
}

const DAY_NAMES_AR: Record<string, string> = {
  SUN: 'الأحد',
  MON: 'الإثنين',
  TUE: 'الثلاثاء',
  WED: 'الأربعاء',
  THU: 'الخميس',
  FRI: 'الجمعة',
  SAT: 'السبت',
};

function formatWorkingDaysArabic(workingDays?: string | null): string {
  if (!workingDays) return 'يومياً';
  const parts = workingDays
    .split(',')
    .map((d) => d.trim().toUpperCase())
    .filter(Boolean);
  if (parts.length === 0 || parts.length >= 7) {
    return 'طوال أيام الأسبوع';
  }
  return parts.map((p) => DAY_NAMES_AR[p] || p).join('، ');
}

export const BranchMenu: React.FC<BranchMenuProps> = ({
  branch,
  categories,
  cart,
  user,
  onBack,
  onSelectItem,
  onOpenCart,
  onTrackOrder,
  onQuickReorder,
  onRequireAuth,
  onLogout,
  onOpenMyOrders,
  onOpenProfile,
  showRecommenderModal: propShowRecommender,
  onOpenRecommender,
  onCloseRecommender,
  showReviewsModal: propShowReviews,
  onOpenReviews,
  onCloseReviews,
}) => {
  // الـ 3 زراير الرئيسية للفرع: [المطعم] [الطلبات] [العروض]
  const [branchTab, setBranchTab] = useState<'RESTAURANT' | 'ORDERS' | 'DEALS'>('RESTAURANT');
  const [activeCategoryId, setActiveCategoryId] = useState<string>('ALL');
  const [internalShowReviews, setInternalShowReviews] = useState<boolean>(false);
  const [internalShowRecommender, setInternalShowRecommender] = useState<boolean>(false);

  const showReviewsModal = propShowReviews !== undefined ? propShowReviews : internalShowReviews;
  const setShowReviewsModal = (val: boolean) => {
    if (val) {
      if (onOpenReviews) onOpenReviews();
      else setInternalShowReviews(true);
    } else {
      if (onCloseReviews) onCloseReviews();
      else setInternalShowReviews(false);
    }
  };

  const showRecommenderModal = propShowRecommender !== undefined ? propShowRecommender : internalShowRecommender;
  const setShowRecommenderModal = (val: boolean) => {
    if (val) {
      if (onOpenRecommender) onOpenRecommender();
      else setInternalShowRecommender(true);
    } else {
      if (onCloseRecommender) onCloseRecommender();
      else setInternalShowRecommender(false);
    }
  };
  const [copiedDirectLink, setCopiedDirectLink] = useState(false);

  // العروض والصفقات الخاطفة والبانرات التابعة للفرع
  const [flashDeals, setFlashDeals] = useState<any[]>(branch?.flashDeals || []);
  const [branchBanners, setBranchBanners] = useState<any[]>(branch?.banners || []);
  const [branchPromos, setBranchPromos] = useState<any[]>(branch?.promos || []);
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);

  // الطلبات الجارية للعميل
  const [activeOrders, setActiveOrders] = useState<any[]>([]);

  const lastOpenedBranchId = useRef<string | null>(null);

  // إعادة التمرير لأعلى الصفحة فقط عند فتح مطعم جديد لأول مرة
  useEffect(() => {
    if (typeof window !== 'undefined' && branch?.id && lastOpenedBranchId.current !== branch.id) {
      lastOpenedBranchId.current = branch.id;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [branch?.id]);

  // نسخ الرابط المباشر للمطعم
  const handleCopyDirectLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const branchKey = branch?.slug || branch?.id;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${origin}/${encodeURIComponent(branchKey)}`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(link);
      setCopiedDirectLink(true);
      setTimeout(() => setCopiedDirectLink(false), 2500);
    }
  };

  // تحديث البيانات عند تغير خصائص الفرع القادمة من الـ Props
  useEffect(() => {
    if (branch?.flashDeals && Array.isArray(branch.flashDeals)) {
      setFlashDeals(branch.flashDeals);
    }
    if (branch?.banners && Array.isArray(branch.banners)) {
      setBranchBanners(branch.banners);
    }
    if (branch?.promos && Array.isArray(branch.promos)) {
      setBranchPromos(branch.promos);
    }
  }, [branch]);

  // جلب فوري وتحديث حي للعروض والبانرات الترويجية التابعة لهذا المطعم
  const fetchOffersAndBanners = useRef<() => void>(() => {});
  fetchOffersAndBanners.current = async () => {
    try {
      const [dealsRes, bannersRes] = await Promise.all([
        api.getFlashDeals().catch(() => null),
        api.getBanners().catch(() => null),
      ]);

      const bId = branch?.id;
      const bSlug = branch?.slug ? String(branch.slug).toLowerCase() : '';

      // 1. تصفية العروض الخاطفة لهذا المطعم
      if (dealsRes && Array.isArray(dealsRes.deals)) {
        const relevantDeals = dealsRes.deals.filter((d: any) => {
          if (!d.branchId && !d.targetBranch) return true; // عام
          const dealBId = d.branchId || d.targetBranch?.id;
          const dealBSlug = d.targetBranch?.slug ? String(d.targetBranch.slug).toLowerCase() : '';
          return (
            dealBId === bId ||
            (bSlug && (String(dealBId).toLowerCase() === bSlug || dealBSlug === bSlug))
          );
        });
        setFlashDeals(relevantDeals);
      }

      // 2. تصفية البانرات الإعلانية لهذا المطعم
      if (Array.isArray(bannersRes)) {
        const relevantB = bannersRes.filter((b: any) => {
          if (!b.linkUrl) return true; // بانر عام
          const link = String(b.linkUrl).toLowerCase();
          return (
            (bId && link.includes(bId.toLowerCase())) ||
            (bSlug && link.includes(bSlug))
          );
        });
        setBranchBanners(relevantB);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchOffersAndBanners.current();
    const handleBannersUpdate = () => fetchOffersAndBanners.current();
    const handleDealsUpdate = () => fetchOffersAndBanners.current();

    window.addEventListener('banners_updated', handleBannersUpdate);
    window.addEventListener('flash_deals_updated', handleDealsUpdate);

    return () => {
      window.removeEventListener('banners_updated', handleBannersUpdate);
      window.removeEventListener('flash_deals_updated', handleDealsUpdate);
    };
  }, [branch?.id, branch?.slug]);

  const isWithinWorkingHours = isBranchOpenByHours(
    branch?.openingTime,
    branch?.closingTime,
    branch?.isWithinWorkingHours
  );
  const isClosedByHours = !isWithinWorkingHours;
  const isFullyClosed = branch?.operationalStatus === 'CLOSED';
  // فحص انقطاع الاتصال غير المتوقع: يظهر فقط إذا كان المطعم ضمن مواعيد العمل الرسمية وغير مغلق إدارياً
  const isUnexpectedlyOffline = isWithinWorkingHours && !isFullyClosed && branch?.isOnline !== true;

  // فحص ذكي وسريع لحالة اتصال المطعم كل 4 ثوانٍ إذا كان الفرع مغلقاً/غير متصل أثناء وقت العمل لتحديثه تلقائياً فور عودته دون ريفريش
  useEffect(() => {
    if (branch?.isOnline === true || isClosedByHours || isFullyClosed) return;
    const interval = setInterval(async () => {
      try {
        const directKey = branch?.slug || branch?.id;
        if (!directKey) return;
        const res = await api.getBranchMenu(directKey);
        if (res?.branch?.isOnline) {
          window.dispatchEvent(
            new CustomEvent('branch_presence_changed', {
              detail: { branchId: res.branch.id, slug: res.branch.slug, isOnline: true }
            })
          );
        }
      } catch (_e) {}
    }, 4000);
    return () => clearInterval(interval);
  }, [branch?.isOnline, branch?.id, branch?.slug, isClosedByHours, isFullyClosed]);

  // إجمالي العروض والبانرات والكوبونات المتاحة
  const totalOffersCount = flashDeals.length + branchBanners.length + branchPromos.length;

  // جلب ومتابعة الطلبات الحالية للعميل لحظياً
  useEffect(() => {
    let isMounted = true;
    const fetchActiveOrders = async () => {
      if (!user) {
        if (isMounted) setActiveOrders([]);
        return;
      }
      try {
        const orders = await api.getMyOrders();
        if (!isMounted || !Array.isArray(orders)) return;

        const now = Date.now();
        const active = orders.filter((o: any) => {
          if (!o || o.status === 'REJECTED' || o.status === 'CANCELLED') return false;
          // الطلبات النشطة الجارية حالياً
          if (['PENDING', 'PREPARING', 'ACCEPTED', 'READY'].includes(o.status)) return true;
          // إظهار الطلبات المكتملة حديثاً فقط (خلال آخر 15 ثانية) ليرى العميل اكتمالها قبل اختفائها
          if (o.status === 'COMPLETED' && o.completedAt) {
            const diff = now - new Date(o.completedAt).getTime();
            return diff < 15000;
          }
          return false;
        });

        // ترتيب الطلبات: طلبات هذا المطعم أولاً
        const sorted = active.sort((a: any, b: any) => {
          if (a.branchId === branch?.id && b.branchId !== branch?.id) return -1;
          if (a.branchId !== branch?.id && b.branchId === branch?.id) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        setActiveOrders(sorted);
        // التحقق من وجود اقتراح إضافة خاصة معلق فقط دون إعادة بث إشعارات الطلبات المكررة
        sorted.forEach((ord: any) => {
          if (ord.customAddonProposal) {
            notifyOrderStatusPush(ord);
          }
        });
      } catch (_err) {}
    };

    fetchActiveOrders();
    const interval = setInterval(fetchActiveOrders, 8000);

    const handleUpdate = () => fetchActiveOrders();
    window.addEventListener('order_status_updated', handleUpdate);
    window.addEventListener('order_created', handleUpdate);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('order_status_updated', handleUpdate);
      window.removeEventListener('order_created', handleUpdate);
    };
  }, [user, branch?.id]);

  // Favorite Meals stored in localStorage
  const [favItemIds, setFavItemIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('unifood_fav_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleToggleFavItem = (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation();
    setFavItemIds((prev) => {
      const next = prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      try {
        localStorage.setItem('unifood_fav_items', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // عداد تنازلي حي في حال كان الفرع مغلقاً مؤقتاً
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!branch?.closedUntil || branch?.operationalStatus !== 'BUSY') return 0;
    const diff = Math.max(0, Math.floor((new Date(branch.closedUntil).getTime() - Date.now()) / 1000));
    return diff;
  });

  useEffect(() => {
    if (!branch?.closedUntil || branch?.operationalStatus !== 'BUSY') {
      setSecondsLeft(0);
      return;
    }

    const calc = () => Math.max(0, Math.floor((new Date(branch.closedUntil).getTime() - Date.now()) / 1000));
    setSecondsLeft(calc());

    const timer = setInterval(() => {
      const remaining = calc();
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [branch?.closedUntil, branch?.operationalStatus]);

  const formatCountdown = (totalSeconds: number) => {
    if (totalSeconds <= 0) return '00:00';
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const isBranchOpen =
    Boolean(branch?.isActive) &&
    branch?.isOnline === true &&
    (branch?.operationalStatus === 'OPEN' ||
      (!branch?.operationalStatus && isWithinWorkingHours) ||
      (branch?.operationalStatus === 'BUSY' && secondsLeft <= 0)) &&
    isWithinWorkingHours;

  // إخفاء أي قسم موقوف أو فارغ لا يحتوي على أصناف متاحة للعملاء
  const isMarketMode = branch?.storeDisplayMode === 'MARKET';

  const nonEmptyCategories = (categories || []).filter(
    (cat) => cat.isAvailable !== false && Array.isArray(cat.items) && cat.items.length > 0
  );

  // استخراج الوجبات المفضلة للعميل داخل هذا المطعم
  const favoriteItemsInBranch: any[] = [];
  for (const cat of categories || []) {
    if (cat?.isAvailable === false) continue;
    for (const it of cat.items || []) {
      if (favItemIds.includes(it.id)) {
        favoriteItemsInBranch.push(it);
      }
    }
  }

  const displayedCategories = nonEmptyCategories;

  const isManualScrolling = useRef<boolean>(false);
  const categoryPillsRef = useRef<HTMLDivElement | null>(null);
  const activeCategoryRef = useRef<string>(activeCategoryId);

  useEffect(() => {
    activeCategoryRef.current = activeCategoryId;
  }, [activeCategoryId]);

  const centerPillInContainer = (catId: string) => {
    const container = categoryPillsRef.current;
    const pill = document.getElementById(`pill-${catId}`);
    if (container && pill) {
      const cRect = container.getBoundingClientRect();
      const pRect = pill.getBoundingClientRect();
      const diff = (pRect.left + pRect.width / 2) - (cRect.left + cRect.width / 2);
      if (Math.abs(diff) > 15) {
        container.scrollBy({ left: diff, behavior: 'smooth' });
      }
    }
  };

  const handleCategoryClick = (catId: string) => {
    setActiveCategoryId(catId);
    activeCategoryRef.current = catId;
    isManualScrolling.current = true;

    if (catId === 'ALL') {
      const topTarget = document.getElementById('menu-categories-top') || document.getElementById(`category-section-${nonEmptyCategories[0]?.id}`);
      if (topTarget) {
        topTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      const target = document.getElementById(`category-section-${catId}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    centerPillInContainer(catId);

    setTimeout(() => {
      isManualScrolling.current = false;
    }, 850);
  };

  // مراقبة السكرول لتحديد القسم المعروض أمام المستخدم حالياً
  useEffect(() => {
    if (isMarketMode || nonEmptyCategories.length === 0 || branchTab !== 'RESTAURANT') return;

    let ticking = false;

    const handleScroll = () => {
      if (isManualScrolling.current) return;
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (isManualScrolling.current) {
            ticking = false;
            return;
          }

          const anchorY = 170;
          const firstCatEl = document.getElementById(`category-section-${nonEmptyCategories[0]?.id}`);

          if (firstCatEl) {
            const firstRect = firstCatEl.getBoundingClientRect();
            if (firstRect.top > anchorY) {
              if (activeCategoryRef.current !== 'ALL') {
                setActiveCategoryId('ALL');
                activeCategoryRef.current = 'ALL';
                centerPillInContainer('ALL');
              }
              ticking = false;
              return;
            }
          }

          let currentCatId: string | null = null;
          for (let i = 0; i < nonEmptyCategories.length; i++) {
            const cat = nonEmptyCategories[i];
            const el = document.getElementById(`category-section-${cat.id}`);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (rect.top <= anchorY && rect.bottom > anchorY) {
              currentCatId = cat.id;
              break;
            }
          }

          if (!currentCatId && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60) {
            currentCatId = nonEmptyCategories[nonEmptyCategories.length - 1]?.id;
          }

          if (currentCatId && currentCatId !== activeCategoryRef.current) {
            setActiveCategoryId(currentCatId);
            activeCategoryRef.current = currentCatId;
            centerPillInContainer(currentCatId);
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMarketMode, nonEmptyCategories, branchTab]);

  const cartTotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // فحص نطاق التوصيل الجغرافي للمطعم
  const clientCoords = useMemo(() => getStoredClientCoords(), []);
  const zoneCheck = useMemo(() => isBranchInDeliveryZone(branch, clientCoords), [branch, clientCoords]);
  const isOutOfDeliveryZone = !zoneCheck.inZone;

  const handleItemSelection = (item: any) => {
    if (isOutOfDeliveryZone) {
      alert(
        `عذراً، هذا المطعم يقع خارج نطاق التوصيل لموقعك الحالي (${zoneCheck.distKm.toFixed(1)} كم • الحد الأقصى للنطاق: ${zoneCheck.radiusKm} كم).\nلا يمكن إضافة أصناف أو طلب وجبات منه.`
      );
      return;
    }
    if (!isBranchOpen) {
      if (branch?.isActive === false) {
        alert('عذراً، هذا المطعم موقوف حالياً من قِبل إدارة المنظومة.');
      } else if (isFullyClosed) {
        alert('عذراً، هذا المطعم مغلق حالياً ولا يستقبل طلبات جديدة.');
      } else if (isClosedByHours) {
        alert(
          `عذراً، المطعم مغلق حالياً لانتهاء مواعيد العمل الرسمية (${branch.openingTime || '08:00'} - ${branch.closingTime || '22:00'}).`
        );
      } else if (branch.operationalStatus === 'BUSY' && secondsLeft > 0) {
        alert(
          `المطعم مغلق مؤقتاً لضغط الطلبات أو التجهيز.\nسيعاد فتح استقبال الطلبات تلقائياً بعد ${formatCountdown(secondsLeft)}.`
        );
      } else if (isUnexpectedlyOffline) {
        alert('عذراً، سيستم استقبال الطلبات في المطعم غير متصل حالياً (انقطاع إنترنت أو إغلاق التطبيق). لا يمكن إضافة أصناف أو إرسال طلبات حتى يعود اتصال المطعم.');
      } else {
        alert('عذراً، هذا المطعم مغلق حالياً ولا يستقبل طلبات جديدة.');
      }
      return;
    }
    const currentY = typeof window !== 'undefined' ? (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0) : 0;
    try {
      sessionStorage.setItem('unifood_last_item_scroll_y', String(currentY));
      if (item?.id) {
        sessionStorage.setItem('unifood_last_item_id', String(item.id));
      }
    } catch (_e) {}
    onSelectItem(item);
  };

  const handleBannerClick = (banner: any) => {
    if (!banner.linkUrl) {
      setBranchTab('RESTAURANT');
      return;
    }
    const url = String(banner.linkUrl);
    let targetItemId: string | null = null;
    if (url.includes('?')) {
      const q = url.split('?')[1];
      const params = new URLSearchParams(q);
      targetItemId = params.get('offer') || params.get('item');
    }
    if (targetItemId) {
      for (const cat of displayedCategories || []) {
        const found = (cat.items || []).find((i: any) => i.id === targetItemId);
        if (found) {
          handleItemSelection(found);
          return;
        }
      }
    }
    setBranchTab('RESTAURANT');
  };

  const branchReviews: any[] = Array.isArray(branch?.reviews) ? branch.reviews : [];
  const avgRating = branch?.avgRating || (branchReviews.length > 0
    ? Number((branchReviews.reduce((acc, r) => acc + (r.rating || 5), 0) / branchReviews.length).toFixed(1))
    : 5.0);
  const ratingsCount = branch?.ratingsCount || branchReviews.length;
  const crowdLevel = branch?.crowdLevel || 'LOW';
  const estimatedPrepMins = branch?.estimatedPrepMins || '15-25 د';

  return (
    <div className="space-y-2.5 sm:space-y-3 pb-36 w-full max-w-full overflow-x-clip select-none animate-fadeIn">
      {/* Toast الإشعار بنسخ الرابط المباشر */}
      {copiedDirectLink && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-black animate-bounce border border-emerald-400">
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          <span>تم نسخ رابط المطعم المباشر بنجاح! يمكنك مشاركته مع زبائنك 📋✨</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 0. الـ 3 زراير الرئيسية للفرع: [المطعم] [الطلبات] [العروض]                 */}
      {/* ========================================================================= */}
      <div className="bg-slate-900/95 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-lg grid grid-cols-3 gap-1 sm:gap-1.5 select-none sticky top-13 z-20 mt-0">
        {/* زر المطعم */}
        <button
          type="button"
          onClick={() => setBranchTab('RESTAURANT')}
          className={`py-2 px-1 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            branchTab === 'RESTAURANT'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <span>{isMarketMode ? '🛒' : '🍔'}</span>
          <span>{isMarketMode ? 'المتجر' : 'المطعم'}</span>
        </button>

        {/* زر الطلبات */}
        <button
          type="button"
          onClick={() => setBranchTab('ORDERS')}
          className={`py-2 px-1 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap relative cursor-pointer ${
            branchTab === 'ORDERS'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <span>🛵</span>
          <span>الطلبات</span>
          {activeOrders.length > 0 && (
            <span className="relative flex items-center gap-1 shrink-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                branchTab === 'ORDERS' ? 'bg-black/30 text-white' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {activeOrders.length}
              </span>
            </span>
          )}
        </button>

        {/* زر العروض */}
        <button
          type="button"
          onClick={() => setBranchTab('DEALS')}
          className={`py-2 px-1 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
            branchTab === 'DEALS'
              ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md shadow-rose-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <span className="text-amber-400">🔥</span>
          <span>العروض</span>
          {totalOffersCount > 0 && (
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black shrink-0 ${
              branchTab === 'DEALS' ? 'bg-black/30 text-amber-200' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}>
              {totalOffersCount}
            </span>
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: المطعم (RESTAURANT) - تفاصيل المطعم والمنيو                        */}
      {/* ========================================================================= */}
      <BranchRestaurantTab
        branch={branch}
        categories={categories}
        branchTab={branchTab}
        activeCategoryId={activeCategoryId}
        setShowReviewsModal={setShowReviewsModal}
        setShowRecommenderModal={setShowRecommenderModal}
        isWithinWorkingHours={isWithinWorkingHours}
        isClosedByHours={isClosedByHours}
        isFullyClosed={isFullyClosed}
        isUnexpectedlyOffline={isUnexpectedlyOffline}
        favItemIds={favItemIds}
        handleToggleFavItem={handleToggleFavItem}
        secondsLeft={secondsLeft}
        formatCountdown={formatCountdown}
        isBranchOpen={isBranchOpen}
        nonEmptyCategories={nonEmptyCategories}
        favoriteItemsInBranch={favoriteItemsInBranch}
        displayedCategories={displayedCategories}
        categoryPillsRef={categoryPillsRef}
        handleCategoryClick={handleCategoryClick}
        zoneCheck={zoneCheck}
        isOutOfDeliveryZone={isOutOfDeliveryZone}
        handleItemSelection={handleItemSelection}
        avgRating={avgRating}
        ratingsCount={ratingsCount}
      />
      <BranchOrdersAndDealsTabs
        categories={categories}
        user={user}
        onTrackOrder={onTrackOrder}
        onQuickReorder={onQuickReorder}
        onRequireAuth={onRequireAuth}
        branchTab={branchTab}
        setBranchTab={setBranchTab}
        flashDeals={flashDeals}
        branchBanners={branchBanners}
        branchPromos={branchPromos}
        copiedPromoCode={copiedPromoCode}
        setCopiedPromoCode={setCopiedPromoCode}
        activeOrders={activeOrders}
        totalOffersCount={totalOffersCount}
        displayedCategories={displayedCategories}
        handleItemSelection={handleItemSelection}
        handleBannerClick={handleBannerClick}
      />
      <BranchReviewsAndCartFloating
        branch={branch}
        categories={categories}
        onSelectItem={onSelectItem}
        onOpenCart={onOpenCart}
        showReviewsModal={showReviewsModal}
        setShowReviewsModal={setShowReviewsModal}
        showRecommenderModal={showRecommenderModal}
        setShowRecommenderModal={setShowRecommenderModal}
        secondsLeft={secondsLeft}
        formatCountdown={formatCountdown}
        isBranchOpen={isBranchOpen}
        cartTotal={cartTotal}
        cartItemCount={cartItemCount}
        zoneCheck={zoneCheck}
        isOutOfDeliveryZone={isOutOfDeliveryZone}
        branchReviews={branchReviews}
        avgRating={avgRating}
        ratingsCount={ratingsCount}
      />
    </div>
  );
};
