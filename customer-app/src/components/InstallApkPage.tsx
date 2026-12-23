import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  Sparkles,
  Share2,
  CheckCircle2,
  ArrowLeft,
  ExternalLink,
  QrCode,
  Store,
  Clock,
  Flame,
  ShieldCheck,
  Copy,
  Check,
  X,
  HelpCircle,
  Truck,
  Zap,
  ShoppingBag,
  Bell,
  Compass
} from 'lucide-react';
import { api, API_BASE_URL, getFullImageUrl } from '../services/api';
import { isRunningInNativeApk, getDeferredInstallPrompt, setDeferredInstallPrompt, registerServiceWorker } from '../services/notifications';

interface ApkMeta {
  isBranch: boolean;
  branchId?: string;
  slug?: string;
  name: string;
  title: string;
  subtitle: string;
  logoUrl?: string;
  address?: string;
  deliveryFee?: number;
  operationalStatus?: string;
  openingTime?: string;
  closingTime?: string;
  apkStatus?: 'NONE' | 'BUILDING' | 'READY' | 'FAILED';
  apkUrl?: string | null;
  apkSizeBytes?: number | null;
  apkBuiltAt?: string | null;
  totalBranches?: number;
  featuredItems?: Array<{
    id: string;
    name: string;
    basePrice: number;
    imageUrl?: string;
  }>;
  appFeatures?: Array<{
    title: string;
    desc: string;
  }>;
}

export function parseApkRoute(): { isApkPage: boolean; branchSlug: string | null } {
  if (typeof window === 'undefined') return { isApkPage: false, branchSlug: null };

  // 1. فحص مسار الـ Hash أولاً (مثل #/burger-campus/apk أو #/apk)
  let hashPath = '';
  if (window.location.hash && window.location.hash.length > 1) {
    const rawHash = window.location.hash.replace(/^#+/, '').replace(/\?.*$/, '');
    try {
      hashPath = decodeURIComponent(rawHash).trim().toLowerCase();
    } catch {
      hashPath = rawHash.trim().toLowerCase();
    }
  }

  // 2. معالجة الـ Pathname مع فك الترميز لدعم الأحرف العربية والمشفرة (URL Decoded)
  let pathname = '';
  try {
    pathname = decodeURIComponent(window.location.pathname).trim().toLowerCase();
  } catch {
    pathname = window.location.pathname.trim().toLowerCase();
  }

  // 3. البحث في الباراميترات (Query params)
  const searchParams = new URLSearchParams(window.location.search);
  const paramSlug = (searchParams.get('branch') || searchParams.get('r') || searchParams.get('slug') || '')
    .trim()
    .toLowerCase();

  // فحص إذا كان الرابط يطلب صفحة التثبيت عبر الباراميتر
  const isQueryApk =
    searchParams.get('apk') === '1' ||
    searchParams.get('download') === '1' ||
    searchParams.get('install') === '1' ||
    paramSlug.endsWith('/apk') ||
    paramSlug.endsWith('/download') ||
    paramSlug.endsWith('/install');

  const cleanParamSlug = paramSlug.replace(/\/(?:apk|download|install)$/i, '').trim();

  // قائمة المسارات المطلوب فحصها (الرئيسي ومسار الهاش)
  const pathsToCheck = [pathname, hashPath].filter(Boolean);

  for (const p of pathsToCheck) {
    const cleanPath = p.replace(/^\/+|\/+$/g, '');
    if (!cleanPath) continue;

    const segments = cleanPath.split('/').filter(Boolean);

    // أ) مسار عام للمنصة: /apk أو /download أو /install
    if (segments.length === 1 && ['apk', 'download', 'install'].includes(segments[0])) {
      return {
        isApkPage: true,
        branchSlug: cleanParamSlug && !['admin', 'driver', 'delivery', 'api'].includes(cleanParamSlug)
          ? cleanParamSlug
          : null
      };
    }

    // ب) مسار مسبوق بـ r: مثل /r/:slug/apk أو /r/:slug/download
    if (segments.length === 3 && segments[0] === 'r' && ['apk', 'download', 'install'].includes(segments[2])) {
      const slug = segments[1];
      if (slug && !['admin', 'driver', 'delivery', 'api'].includes(slug)) {
        return { isApkPage: true, branchSlug: slug };
      }
    }

    // ج) مسار مباشر مخصص لمطعم: مثل /:slug/apk أو /:slug/download
    if (segments.length === 2 && ['apk', 'download', 'install'].includes(segments[1])) {
      const slug = segments[0];
      if (slug && !['admin', 'driver', 'delivery', 'api', 'r'].includes(slug)) {
        return { isApkPage: true, branchSlug: slug };
      }
    }

    // د) مسار معكوس: مثل /apk/:slug أو /download/:slug
    if (segments.length === 2 && ['apk', 'download', 'install'].includes(segments[0])) {
      const slug = segments[1];
      if (slug && !['admin', 'driver', 'delivery', 'api', 'r'].includes(slug)) {
        return { isApkPage: true, branchSlug: slug };
      }
    }
  }

  // 4. إذا تم طلب الـ APK عبر الباراميترات فقط
  if (isQueryApk) {
    return {
      isApkPage: true,
      branchSlug: cleanParamSlug && !['admin', 'driver', 'delivery', 'api'].includes(cleanParamSlug)
        ? cleanParamSlug
        : null
    };
  }

  return { isApkPage: false, branchSlug: null };
}

export const InstallApkPage: React.FC<{
  initialSlug?: string | null;
  onNavigateHome?: () => void;
}> = ({ initialSlug, onNavigateHome }) => {
  const [slug, setSlug] = useState<string | null>(() => {
    if (initialSlug !== undefined) return initialSlug;
    return parseApkRoute().branchSlug;
  });

  useEffect(() => {
    if (initialSlug !== undefined) {
      setSlug(initialSlug);
    } else {
      setSlug(parseApkRoute().branchSlug);
    }
  }, [initialSlug]);

  const [meta, setMeta] = useState<ApkMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [installPrompt, setInstallPrompt] = useState<any>(() => getDeferredInstallPrompt());
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      isRunningInNativeApk() ||
      new URLSearchParams(window.location.search).get('installed') === '1' ||
      window.location.search.includes('installed=1') ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')
    );
  });
  const [isInstalling, setIsInstalling] = useState(false);
  const [installProgress, setInstallProgress] = useState(0);
  const [installStageText, setInstallStageText] = useState('');
  const [apkDownloadDone, setApkDownloadDone] = useState(false);
  const [apkDownloadedMb, setApkDownloadedMb] = useState('');
  const progressTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const fallbackTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showInstallHelpModal, setShowInstallHelpModal] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState(true);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // فحص نظام التشغيل والمتصفحات المدمجة (In-App Browsers مثل متصفح واتساب وتيك توك وفيسبوك)
  const isIos = typeof window !== 'undefined' && /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const isInAppBrowser = typeof window !== 'undefined' && /FBAN|FBAV|Instagram|WhatsApp|TikTok|Snapchat|Line/i.test(window.navigator.userAgent);

  // إذا كان المستخدم على جهاز آيفون، يتم توجيهه مباشرة لمنيو المطعم أو الموقع بدون إظهار صفحة الـ APK
  useEffect(() => {
    if (isIos) {
      const searchParams = new URLSearchParams(window.location.search);
      const cleanSlug = slug || parseApkRoute().branchSlug || searchParams.get('branch') || searchParams.get('r') || searchParams.get('slug');
      const target = cleanSlug ? `/${encodeURIComponent(cleanSlug)}` : '/';
      window.location.replace(target);
    }
  }, [isIos, slug]);

  // 1. التقاط ومزامنة حدث التثبيت للـ PWA مع المتصفح
  useEffect(() => {
    // تسجيل Service Worker فوراً لضمان جاهزية متصفح كروم لتثبيت PWA وتوليد WebAPK
    registerServiceWorker();

    const syncPrompt = (e?: any) => {
      const p = e?.detail || getDeferredInstallPrompt() || (typeof window !== 'undefined' ? (window as any).deferredInstallPrompt : null);
      if (p) {
        setInstallPrompt(p);
      }
    };

    syncPrompt();

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('pwa_prompt_available', syncPrompt);

    const handleAppInstalled = () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      setInstallProgress(100);
      setInstallStageText('تم تثبيت التطبيق بنجاح! ✅');
      setIsInstalled(true);
      setIsInstalling(false);
      setInstallPrompt(null);
      setDeferredInstallPrompt(null);
      setShowInstallBanner(false);
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('pwa_prompt_available', syncPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // 2. جلب بيانات الصفحة واللوجو من السيرفر
  useEffect(() => {
    setLoading(true);
    setError(null);

    const loadMeta = async () => {
      try {
        const primaryUrl = slug
          ? `${API_BASE_URL}/customer/apk-meta/${encodeURIComponent(slug)}`
          : `${API_BASE_URL}/customer/apk-meta`;

        let res = await fetch(primaryUrl).catch(() => null);

        // محاولة بديلة عبر الرابط النسبي المباشر في حال واجه متصفح الهاتف صعوبة مؤقتة
        if (!res || !res.ok) {
          const fallbackUrl = slug
            ? `/api/customer/apk-meta/${encodeURIComponent(slug)}`
            : `/api/customer/apk-meta`;
          res = await fetch(fallbackUrl).catch(() => null);
        }

        if (!res || !res.ok) {
          const errData = res ? await res.json().catch(() => ({})) : {};
          throw new Error(errData.error || 'تعذر جلب بيانات تطبيق المطعم');
        }

        const data: ApkMeta = await res.json();
        setMeta(data);

        if (data.isBranch && (data.slug || data.branchId)) {
          try {
            localStorage.setItem('pwa_installed_branch', (data.slug || data.branchId || '').toLowerCase());
          } catch (_e) {}
        }

        // 3. تحديث العنوان والأيقونة والمانيفست ديناميكياً ليناسب المطعم وشعاره
        const appTitle = data.isBranch ? `تثبيت تطبيق ${data.name} | UniFood` : 'تثبيت تطبيق UniFood | اطلب وجبتك أونلاين';
        document.title = appTitle;

        // تحديث أيقونة الموقع وأيقونة تطبيق الهاتف لشاشة أندرويد و iOS وربط المانيفست المخصص
        const branchKey = (data.slug || data.branchId || slug || '').trim().toLowerCase();
        if (branchKey) {
          const branchIcon192 = `/api/branch-icon/${encodeURIComponent(branchKey)}-192.png`;
          const branchIcon512 = `/api/branch-icon/${encodeURIComponent(branchKey)}-512.png`;
          const branchManifestUrl = `/manifest.json?branch=${encodeURIComponent(branchKey)}`;

          const favicon = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
          if (favicon) {
            favicon.href = branchIcon192;
          }

          let appleIcon = document.querySelector('link[rel="apple-touch-icon"]') as HTMLLinkElement;
          if (appleIcon) {
            appleIcon.href = branchIcon512;
          } else {
            appleIcon = document.createElement('link');
            appleIcon.rel = 'apple-touch-icon';
            appleIcon.href = branchIcon512;
            document.head.appendChild(appleIcon);
          }

          let appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]') as HTMLMetaElement;
          if (!appleTitle) {
            appleTitle = document.createElement('meta');
            appleTitle.name = 'apple-mobile-web-app-title';
            document.head.appendChild(appleTitle);
          }
          appleTitle.content = data.name || 'UniFood';

          // إذا كان التطبيق مفتوحاً بالفعل في وضع التثبيت (Standalone)، نتوجه مباشرة إلى منيو المطعم
          if (isInstalled) {
            const directTarget = `/${encodeURIComponent(branchKey)}`;
            window.location.replace(directTarget);
            return;
          }

          try {
            let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
            if (!canonical) {
              canonical = document.createElement('link');
              canonical.rel = 'canonical';
              document.head.appendChild(canonical);
            }
            canonical.href = window.location.origin + `/${encodeURIComponent(branchKey)}`;
          } catch (_e) {}

          let manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement;
          if (manifestLink) {
            manifestLink.href = branchManifestUrl;
          } else {
            manifestLink = document.createElement('link');
            manifestLink.rel = 'manifest';
            manifestLink.href = branchManifestUrl;
            document.head.appendChild(manifestLink);
          }
        }
      } catch (err: any) {
        setError(err.message || 'المطعم غير متاح حالياً');
      } finally {
        setLoading(false);
      }
    };

    loadMeta();
  }, [slug]);

  // الرابط المباشر للمطعم في المتصفح أو التطبيق
  const webTargetUrl = meta?.isBranch && (meta.slug || meta.branchId)
    ? `/${encodeURIComponent(meta.slug || meta.branchId || '')}`
    : '/';

  // فتح الصفحة مباشرة في تطبيق Google Chrome (لتخطي متصفح الواتساب والفيسبوك)
  const handleOpenInChrome = () => {
    if (typeof window === 'undefined') return;
    const cleanUrl = window.location.href.replace(/^https?:\/\//i, '');
    const intentUrl = `intent://${cleanUrl}#Intent;scheme=https;package=com.android.chrome;end`;
    window.location.href = intentUrl;
  };

  // معالجة الضغط على زر التثبيت
  // تحديث تلقائي لحالة APK كل 15 ثانية أثناء البناء حتى يظهر زر التحميل المباشر فور جاهزية الملف
  useEffect(() => {
    if (!meta || meta.apkStatus !== 'BUILDING' || !slug) return;
    const poll = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/customer/apk-meta/${encodeURIComponent(slug)}`);
        if (!res.ok) return;
        const fresh: ApkMeta = await res.json();
        setMeta(fresh);
      } catch (_e) {}
    }, 15000);
    return () => clearInterval(poll);
  }, [meta?.apkStatus, slug]);

  // تحميل مباشر لملف APK المخصص للمتجر بشريط تقدم حقيقي بالبايت والنسبة المئوية
  const handleDirectApkDownload = async () => {
    if (!meta?.apkUrl) return;
    const safeSlug = (meta.slug || slug || meta.branchId || 'store').trim();
    const apkFileName = `UniFood-${safeSlug.replace(/[^a-zA-Z0-9_-]/g, '_')}.apk`;
    const proxyDownloadUrl = `${API_BASE_URL}/customer/apk-download/${encodeURIComponent(safeSlug)}`;
    setIsInstalling(true);
    setApkDownloadDone(false);
    setInstallProgress(1);
    setInstallStageText('جاري بدء تحميل ملف التطبيق...');
    setApkDownloadedMb('');

    try {
      const response = await fetch(proxyDownloadUrl);
      if (!response.ok || !response.body) {
        const a = document.createElement('a');
        a.href = meta.apkUrl;
        a.download = apkFileName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setInstallProgress(100);
        setApkDownloadDone(true);
        setInstallStageText('بدأ تحميل ملف التطبيق APK على جهازك ✅');
        setIsInstalling(false);
        return;
      }

      const contentLength = Number(response.headers.get('content-length')) || meta.apkSizeBytes || 0;
      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.length;
          const gotMb = (received / 1048576).toFixed(2);
          if (contentLength > 0) {
            const totalMb = (contentLength / 1048576).toFixed(2);
            const pct = Math.min(99, Math.max(1, Math.round((received / contentLength) * 100)));
            setInstallProgress(pct);
            setApkDownloadedMb(`${gotMb} / ${totalMb} MB`);
            setInstallStageText(`جاري تحميل التطبيق (${gotMb} / ${totalMb} MB)...`);
          } else {
            setInstallProgress(Math.min(95, Math.round(received / 40000)));
            setApkDownloadedMb(`${gotMb} MB`);
            setInstallStageText(`جاري تحميل التطبيق (${gotMb} MB)...`);
          }
        }
      }

      const blob = new Blob(chunks, { type: 'application/vnd.android.package-archive' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = apkFileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);

      setInstallProgress(100);
      setApkDownloadDone(true);
      setInstallStageText('اكتمل تحميل ملف APK بنجاح! ✅');
    } catch (_err) {
      const a = document.createElement('a');
      a.href = meta.apkUrl;
      a.download = apkFileName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setInstallProgress(100);
      setApkDownloadDone(true);
      setInstallStageText('بدأ تحميل ملف التطبيق APK — افتحه من إشعارات الجهاز للتثبيت');
    } finally {
      setIsInstalling(false);
    }
  };

  const handleInstallClick = async () => {
    if (meta?.apkStatus === 'READY' && meta?.apkUrl && !isRunningInNativeApk()) {
      await handleDirectApkDownload();
      return;
    }
    // 1. إذا كان التطبيق مثبتاً بالفعل على الهاتف
    if (isInstalled) {
      window.location.href = webTargetUrl;
      return;
    }

    // 2. إذا كنا داخل متصفح وسائط مدمج مثل واتساب أو فيسبوك، نفتح كروم مباشرة لدعم التثبيت
    if (isInAppBrowser) {
      handleOpenInChrome();
      return;
    }

    // 3. إذا كنا على آيفون / آيباد (iOS Safari)
    if (isIos) {
      if (meta?.isBranch && (meta.slug || meta.branchId)) {
        const branchKey = (meta.slug || meta.branchId || '').trim();
        if (branchKey) {
          const targetUrl = `/${encodeURIComponent(branchKey)}`;
          try {
            localStorage.setItem('pwa_installed_branch', branchKey.toLowerCase());
            window.history.replaceState({}, '', targetUrl);
            let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
            if (!canonical) {
              canonical = document.createElement('link');
              canonical.rel = 'canonical';
              document.head.appendChild(canonical);
            }
            canonical.href = window.location.origin + targetUrl;
          } catch (_e) {}
        }
      }
      setShowIosGuide(true);
      return;
    }

    setIsInstalling(true);

    try {
      // 4. الحصول على كائن التثبيت الأصلي لمتصفح كروم / أندرويد
      let promptObj = installPrompt || getDeferredInstallPrompt() || (typeof window !== 'undefined' ? (window as any).deferredInstallPrompt : null);

      // إذا لم يكن جاهزاً في تلك اللحظة (مثلاً تم النقر فور فتح الصفحة)، ننتظر حتى 2.5 ثانية لوصول الحدث
      if (!promptObj) {
        promptObj = await new Promise<any>((resolve) => {
          let resolved = false;
          const handler = (e: any) => {
            if (!resolved) {
              resolved = true;
              cleanup();
              resolve(e?.detail || e || getDeferredInstallPrompt() || (typeof window !== 'undefined' ? (window as any).deferredInstallPrompt : null));
            }
          };
          const timer = setTimeout(() => {
            if (!resolved) {
              resolved = true;
              cleanup();
              resolve(getDeferredInstallPrompt() || (typeof window !== 'undefined' ? (window as any).deferredInstallPrompt : null));
            }
          }, 2500);

          function cleanup() {
            clearTimeout(timer);
            window.removeEventListener('beforeinstallprompt', handler);
            window.removeEventListener('pwa_prompt_available', handler);
          }

          window.addEventListener('beforeinstallprompt', handler, { once: true });
          window.addEventListener('pwa_prompt_available', handler, { once: true });
        });
      }

      if (promptObj && typeof promptObj.prompt === 'function') {
        setInstallProgress(10);
        setInstallStageText('بانتظار تأكيد التثبيت...');

        // إظهار نافذة التثبيت الرسمية للنظام مباشرة
        await promptObj.prompt();

        // انتظار قرار المستخدم براحة تامة
        const choice = await promptObj.userChoice;

        if (choice?.outcome === 'accepted') {
          setDeferredInstallPrompt(null);
          setInstallPrompt(null);
          setShowInstallBanner(false);
          setInstallProgress(20);
          setInstallStageText('جاري تحميل حزمة التطبيق...');

          // تحريك شريط التقدم تدريجياً حتى يصل حدث appinstalled الحقيقي من المتصفح (لا يقفز لـ 100% أبداً قبل اكتمال التثبيت الفعلي)
          if (progressTimerRef.current) clearInterval(progressTimerRef.current);
          let current = 20;
          progressTimerRef.current = setInterval(() => {
            if (current < 50) current += 6;
            else if (current < 75) current += 4;
            else if (current < 90) current += 2;
            else if (current < 95) current += 1;

            setInstallProgress(current);
            if (current < 45) {
              setInstallStageText('جاري تحميل حزمة التطبيق...');
            } else if (current < 78) {
              setInstallStageText('جاري تثبيت التطبيق على جهازك...');
            } else {
              setInstallStageText('جاري إضافة أيقونة التطبيق على الشاشة الرئيسية...');
            }
          }, 700);

          // مهلة أمان طويلة (60 ثانية) فقط لو لم يُرسل المتصفح حدث appinstalled
          if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = setTimeout(() => {
            if (progressTimerRef.current) {
              clearInterval(progressTimerRef.current);
              progressTimerRef.current = null;
            }
            setIsInstalling(false);
            setIsInstalled(true);
            setInstallProgress(100);
            setInstallStageText('انتهى التثبيت — يمكنك فتح التطبيق الآن من الشاشة الرئيسية أو الزر أعلاه');
          }, 60000);
          return;
        } else {
          setInstallProgress(0);
          setInstallStageText('');
          setIsInstalling(false);
        }
      } else {
        // إذا كان النظام يعمل بالفعل كتطبيق
        if (isRunningInNativeApk()) {
          setIsInstalled(true);
          window.location.href = webTargetUrl;
          return;
        }

        // لا نفتح شاشة التعليمات اليدوية إطلاقاً عند النقر على التثبيت
        // نوجه المستخدم بلطف لفتح المنيو بالمتصفح أو التثبيت من شريط المتصفح
        console.info('Deferred install prompt not yet fired by browser engine.');
      }
    } catch (err) {
      console.warn('Install prompt error:', err);
    } finally {
      setIsInstalling(false);
    }
  };

  // نسخ رابط الصفحة
  const handleCopyLink = () => {
    const currentUrl = window.location.href;
    navigator.clipboard.writeText(currentUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }).catch(() => {});
  };

  // مشاركة الرابط عبر النظام
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: meta?.title || 'تطبيق UniFood',
          text: meta?.subtitle || 'ثبت التطبيق واطلب وجبتك فوراً',
          url: window.location.href,
        });
      } catch (_e) {}
    } else {
      setShowQrModal(true);
    }
  };

  // حالة التحميل
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center select-none" dir="rtl">
        <div className="relative">
          <div className="w-20 h-20 rounded-3xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center animate-pulse">
            <Smartphone className="w-10 h-10 text-indigo-400 animate-bounce" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center text-slate-950 font-bold text-xs">
            ⚡
          </div>
        </div>
        <h3 className="text-lg font-black mt-4">جاري تجهيز بيانات التطبيق...</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">يرجى الانتظار ثواني معدودة لتوليد رابط التثبيت المباشر</p>
      </div>
    );
  }

  // حالة الخطأ
  if (error || !meta) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center select-none" dir="rtl">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mb-4">
          <X className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-black text-white">{error || 'تعذر العثور على التطبيق المطلوب'}</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          تأكد من صحة الرابط أو تصفح باقي المطاعم المتاحة للطلب الآن
        </p>
        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={() => {
              setSlug(null);
            }}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all"
          >
            تثبيت تطبيق UniFood العام
          </button>
          <a
            href="/"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-1.5"
          >
            <span>الصفحة الرئيسية للمطاعم</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  const logoSrc = meta.logoUrl ? getFullImageUrl(meta.logoUrl) : '/logo.png';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${encodeURIComponent(window.location.href)}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-indigo-600 selection:text-white relative" dir="rtl">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="px-4 py-3 flex items-center justify-between max-w-2xl mx-auto w-full">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="UniFood" className="w-8 h-8 rounded-xl object-contain bg-indigo-50 border border-indigo-100 p-0.5" />
            <span className="text-sm font-black text-slate-900 tracking-tight">UniFood</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>
            <a
              href={webTargetUrl}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
            >
              <span>المتصفح</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 flex flex-col items-center px-4 py-6 sm:py-8 max-w-xl mx-auto w-full text-center space-y-5">
        {/* Primary Install Hero Card */}
        <div className="w-full bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm flex flex-col items-center">
          {/* App Icon */}
          <div className="relative mb-4">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white p-2 border border-slate-200 shadow-md overflow-hidden flex items-center justify-center">
              {meta.logoUrl ? (
                <img
                  src={logoSrc}
                  alt={meta.name}
                  className="w-full h-full object-contain object-center rounded-full"
                />
              ) : (
                <div className="w-full h-full bg-indigo-600 rounded-full flex flex-col items-center justify-center text-white p-2">
                  <Store className="w-9 h-9 mb-1" />
                  <span className="text-[10px] font-black">{meta.name}</span>
                </div>
              )}
            </div>
            <div className="absolute bottom-0.5 left-0.5 bg-emerald-600 text-white p-1.5 rounded-full shadow-md border-2 border-white">
              <Zap className="w-3.5 h-3.5 fill-white" />
            </div>
          </div>

          {/* Titles */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-black mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>{meta.isBranch ? 'التطبيق الرسمي للمطعم' : 'تطبيق طلب وتوصيل الطعام'}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-1.5">
            {meta.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md font-medium leading-relaxed mb-4">
            {meta.subtitle}
          </p>

          {/* Meta Stats Badges */}
          {meta.isBranch && (
            <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
              <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border ${
                meta.operationalStatus === 'OPEN'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}>
                <span className={`w-2 h-2 rounded-full ${meta.operationalStatus === 'OPEN' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                <span>{meta.operationalStatus === 'OPEN' ? 'يستقبل الطلبات الآن' : 'مغلق حالياً'}</span>
              </span>

              {meta.openingTime && meta.closingTime && (
                <span className="px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-600 flex items-center gap-1.5 whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span dir="ltr">{meta.openingTime} - {meta.closingTime}</span>
                </span>
              )}

              <span className="px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-100 text-[11px] font-bold text-indigo-700 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                <span>توصيل سريع</span>
              </span>
            </div>
          )}

          {/* Primary Action Area (Strict States: IDLE -> INSTALLING -> INSTALLED) */}
          <div className="w-full space-y-3">
            {/* شارة اختيارية أثناء بناء ملف APK التلقائي */}
            {meta?.apkStatus === 'BUILDING' && !isInstalled && !isInstalling && (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold flex items-center justify-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin shrink-0" />
                <span>جاري تجهيز ملف APK المباشر لهذا المطعم... يمكنك استخدام التثبيت السريع الآن أو الانتظار قليلاً</span>
              </div>
            )}

            {/* 1) حالة التثبيت لم يبدأ بعد: إظهار زر التثبيت فقط */}
            {!isInstalled && !isInstalling && installProgress === 0 && !apkDownloadDone && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full py-3.5 px-6 rounded-2xl font-black text-sm sm:text-base transition-all duration-200 shadow-lg flex items-center justify-center gap-2.5 active:scale-[0.98] cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/25"
              >
                <Download className="w-5 h-5" />
                <span>
                  {meta?.apkStatus === 'READY' && meta?.apkUrl
                    ? `تحميل وتثبيت تطبيق ${meta.name} (APK${meta.apkSizeBytes ? ` • ${(meta.apkSizeBytes / 1048576).toFixed(1)} MB` : ''})`
                    : `تثبيت تطبيق ${meta.name}`}
                </span>
              </button>
            )}

            {/* حالة اكتمال تحميل ملف APK المباشر */}
            {apkDownloadDone && !isInstalling && (
              <div className="space-y-3 animate-fadeIn">
                <div className="rounded-2xl p-4 space-y-2 text-right border bg-emerald-50 border-emerald-200">
                  <div className="flex items-center justify-between text-xs font-black gap-2">
                    <span className="text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>تم تحميل ملف التطبيق بنجاح! ✅</span>
                    </span>
                    <span className="font-mono text-emerald-700 shrink-0">100%</span>
                  </div>
                  <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-emerald-200/80">
                    <div className="h-full w-full rounded-full bg-emerald-600" />
                  </div>
                  {apkDownloadedMb && (
                    <span dir="ltr" className="text-[11px] font-mono text-emerald-700 block text-left">
                      {apkDownloadedMb}
                    </span>
                  )}
                  <p className="text-[11px] text-emerald-800 font-semibold leading-snug">
                    افتح ملف <strong>APK</strong> من إشعارات الجهاز أو مجلد التنزيلات (Downloads) لإتمام التثبيت فوراً.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDirectApkDownload}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20"
                >
                  <Download className="w-4 h-4" />
                  <span>إعادة تحميل ملف APK</span>
                </button>
              </div>
            )}

            {/* 2) حالة جاري التثبيت أو التحميل: إخفاء زر التثبيت وإخفاء زر الفتح تماماً وإظهار كارت التقدم فقط */}
            {(isInstalling || (installProgress > 0 && !isInstalled && !apkDownloadDone)) && (
              <div className="rounded-2xl p-4 space-y-2.5 text-right border bg-indigo-50/70 border-indigo-200 animate-fadeIn">
                <div className="flex items-center justify-between text-xs font-black gap-2">
                  <span className="text-indigo-900 flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin shrink-0" />
                    <span>{installStageText || 'جاري تثبيت التطبيق على جهازك...'}</span>
                  </span>
                  <span className="font-mono text-indigo-700 shrink-0">{installProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-slate-200/80">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out bg-indigo-600"
                    style={{ width: `${Math.min(100, Math.max(0, installProgress))}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-600 font-medium leading-snug">
                  {meta?.apkStatus === 'READY' && meta?.apkUrl
                    ? 'جاري تحميل ملف التطبيق المباشر (APK) — سيبدأ التثبيت فور اكتمال التحميل.'
                    : 'يقوم متصفح Android/Chrome الآن بتثبيت التطبيق في الخلفية — سيظهر لك زر «افتح التطبيق الآن» فور انتهاء التثبيت.'}
                </p>
                {meta?.apkStatus !== 'READY' && installProgress >= 85 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (progressTimerRef.current) {
                        clearInterval(progressTimerRef.current);
                        progressTimerRef.current = null;
                      }
                      if (fallbackTimerRef.current) {
                        clearTimeout(fallbackTimerRef.current);
                        fallbackTimerRef.current = null;
                      }
                      setInstallProgress(100);
                      setInstallStageText('تم تأكيد تثبيت التطبيق! ✅');
                      setIsInstalling(false);
                      setIsInstalled(true);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    ظهرت أيقونة {meta.name} على شاشتك الرئيسية؟ اضغط هنا لفتحه
                  </button>
                )}
              </div>
            )}

            {/* 3) حالة اكتمال تثبيت الـ PWA الفعلي (تظهر فقط لو لم يتم تحميل APK مباشر) */}
            {isInstalled && !isInstalling && !apkDownloadDone && (
              <div className="space-y-3 animate-fadeIn">
                <div className="rounded-2xl p-3.5 space-y-2 text-right border bg-emerald-50 border-emerald-200">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>تم تثبيت التطبيق بنجاح! ✅</span>
                    </span>
                    <span className="font-mono text-emerald-700">100%</span>
                  </div>
                  <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-emerald-200/80">
                    <div className="h-full w-full rounded-full bg-emerald-600" />
                  </div>
                  <p className="text-[11px] text-emerald-700 font-semibold leading-snug">
                    يمكنك الآن فتح التطبيق من الزر بالأسفل أو من أيقونة <strong>{meta.name}</strong> على شاشتك الرئيسية.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    try {
                      const fullTarget = webTargetUrl.startsWith('http')
                        ? new URL(webTargetUrl)
                        : new URL(webTargetUrl, window.location.origin);
                      const isAndroid = /android/i.test(navigator.userAgent);
                      if (isAndroid && !isRunningInNativeApk() && !window.matchMedia('(display-mode: standalone)').matches) {
                        const intentUrl = `intent://${fullTarget.host}${fullTarget.pathname}${fullTarget.search}#Intent;scheme=${fullTarget.protocol.replace(':', '')};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(fullTarget.toString())};end`;
                        window.location.href = intentUrl;
                        return;
                      }
                      window.location.href = fullTarget.toString();
                    } catch (_e) {
                      window.location.href = webTargetUrl;
                    }
                  }}
                  className="w-full py-3.5 px-6 rounded-2xl font-black text-sm sm:text-base transition-all duration-200 shadow-lg flex items-center justify-center gap-2.5 active:scale-[0.98] cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-100" />
                  <span>افتح التطبيق الآن 🚀</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 font-medium whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>تطبيق آمن وخفيف • يفتح بدون متصفح</span>
            </div>

            {/* Secondary Button (Browse in Web) */}
            <a
              href={webTargetUrl}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <span>أو تصفح المنيو عبر المتصفح</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>

            {/* Help Link */}
            <button
              type="button"
              onClick={() => setShowInstallHelpModal(true)}
              className="text-[11px] text-slate-500 hover:text-indigo-700 transition-colors inline-flex items-center gap-1 cursor-pointer pt-0.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>تواجه مشكلة في التثبيت؟ اضغط هنا للتعليمات</span>
            </button>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-right">
          {(meta.appFeatures || []).map((feat, idx) => (
            <div key={idx} className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center shrink-0 text-sm">
                {idx === 0 ? '🚀' : idx === 1 ? '⚡' : idx === 2 ? '🔥' : '🔔'}
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900">{feat.title}</h4>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">{feat.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Featured Items Preview (Teaser) */}
        {meta.isBranch && meta.featuredItems && meta.featuredItems.length > 0 && (
          <div className="w-full text-right bg-white border border-slate-200/90 rounded-3xl p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>أصناف مميزة في {meta.name}</span>
              </h3>
              <a href={webTargetUrl} className="text-[11px] font-bold text-indigo-600 hover:underline">
                عرض المنيو كامل ↗
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {meta.featuredItems.slice(0, 3).map((it) => (
                <div key={it.id} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-2 flex flex-col justify-between">
                  <div className="h-20 w-full rounded-xl bg-slate-200/60 overflow-hidden mb-2">
                    {it.imageUrl ? (
                      <img src={getFullImageUrl(it.imageUrl)} alt={it.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">🍔</div>
                    )}
                  </div>
                  <div>
                    <h5 className="text-[11px] font-black text-slate-900 truncate">{it.name}</h5>
                    <span className="text-xs font-black text-indigo-700 font-mono mt-0.5 block">
                      {it.basePrice} ج.م
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Share & QR Code Card */}
        <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
          <div>
            <span className="text-xs font-black text-slate-900 block">مشاركة كود تثبيت التطبيق</span>
            <span className="text-[11px] text-slate-500">شارك الرابط مع أصحابك أو اطبع كود الـ QR للمطعم</span>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => setShowQrModal(true)}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-indigo-600" />
              <span>كود QR</span>
            </button>
            <button
              onClick={handleCopyLink}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-200" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'تم النسخ!' : 'نسخ الرابط'}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 p-4 border-t border-slate-200/80 text-center text-[11px] text-slate-500 max-w-2xl mx-auto w-full mb-16 sm:mb-0">
        <span>UniFood منصة طلب وتوصيل الطعام أونلاين © {new Date().getFullYear()}</span>
      </footer>

      {/* Floating Notification / Install Action Toast (او يجي ليه اشعار ويدوس علي كلمة تثبيت) */}
      {showInstallBanner && !isInstalled && !isInstalling && installProgress === 0 && (
        <aside
          aria-label="تنبيه تثبيت التطبيق"
          className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96 z-40 animate-in fade-in slide-in-from-bottom-5 duration-500"
        >
          <div className="bg-slate-900/95 backdrop-blur-xl border border-indigo-500/50 rounded-2xl p-3.5 shadow-2xl shadow-indigo-950/60 flex items-center justify-between gap-3 text-right">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={logoSrc}
                  alt={meta.name}
                  className="w-11 h-11 rounded-xl object-cover border border-indigo-400/30 bg-slate-800"
                />
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center animate-ping" />
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-[7px] text-white">✓</span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-white truncate">{meta.name}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-amber-400/20 text-amber-300 font-bold shrink-0">تطبيق</span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  {isIos ? 'اضغط للمشاركة والإضافة للشاشة' : 'تثبيت فوري على شاشتك بنقرة واحدة'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={isInstalling}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-600 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white text-xs font-black shadow-lg shadow-indigo-600/40 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isInstalling ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>تثبيت</span>
              </button>

              <button
                type="button"
                onClick={() => setShowInstallBanner(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Modal: Quick Installation Instructions (Without any APK download) */}
      {showInstallHelpModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-5 text-right shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-white">تثبيت تطبيق {meta.name} للشاشة</h3>
              </div>
              <button
                onClick={() => setShowInstallHelpModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              لتثبيت التطبيق مباشرة على شاشة هاتفك الرئيسية ليفتح كأيقونة سريعة:
            </p>

            <div className="space-y-3">
              {/* Option: Open in Google Chrome (if inside in-app browser like WhatsApp) */}
              {isInAppBrowser && (
                <button
                  type="button"
                  onClick={handleOpenInChrome}
                  className="w-full p-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl flex items-center justify-between transition-all active:scale-98 cursor-pointer shadow-lg shadow-indigo-950/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                      <Compass className="w-5 h-5 text-white" />
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black block">فتح في متصفح Google Chrome</span>
                      <span className="text-[10px] text-indigo-100">لتفعيل التثبيت المباشر بنقرة واحدة وتخطي الواتساب</span>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-white" />
                </button>
              )}

              {/* Instructions */}
              <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800 text-xs text-slate-300 space-y-2">
                <div className="flex items-center gap-2 font-bold text-white text-xs">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">1</span>
                  <span>اضغط على قائمة الخيارات (⋮) بأعلى متصفح هاتفك</span>
                </div>
                <div className="flex items-center gap-2 font-bold text-white text-xs">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">2</span>
                  <span>اختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية"</span>
                </div>
                <p className="text-[11px] text-slate-400 pt-1 leading-relaxed">
                  سيتم إنشاء أيقونة التطبيق باسم وشعار {meta.name} على شاشتك فوراً وبدون أي استهلاك لمساحة الهاتف.
                </p>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInstallHelpModal(false)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                فهمت ذلك
              </button>
              <a
                href={webTargetUrl}
                className="py-2.5 px-4 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-xl text-xs font-bold transition-all text-center"
              >
                تصفح الويب
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal: iOS Installation Steps */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-5 text-right shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-white">طريقة التثبيت على أجهزة iPhone / iPad</h3>
              </div>
              <button
                onClick={() => setShowIosGuide(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-slate-300">
              <div className="flex items-start gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">1</span>
                <div>
                  <span className="font-bold text-white block">اضغط على زر المشاركة (Share) في متصفح Safari</span>
                  <span className="text-[11px] text-slate-400">تجد الأيقونة المربعة مع سهم لأعلى ⬆️ أسفل شاشة الهاتف.</span>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">2</span>
                <div>
                  <span className="font-bold text-white block">اختر "إضافة إلى الشاشة الرئيسية"</span>
                  <span className="text-[11px] text-slate-400">مرر للأسفل في القائمة واضغط على (Add to Home Screen ➕).</span>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">3</span>
                <div>
                  <span className="font-bold text-white block">اضغط على "إضافة" (Add) في الزاوية</span>
                  <span className="text-[11px] text-slate-400">سيظهر تطبيق {meta.name} فوراً على شاشتك بأيقونة المطعم الرسمية!</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-800 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all text-center cursor-pointer"
              >
                فهمت ذلك، تم!
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowIosGuide(false);
                  window.location.href = webTargetUrl;
                }}
                className="py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all text-center cursor-pointer shadow-md shadow-indigo-600/30"
              >
                تصفح المنيو الآن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: QR Code to Print or Share */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute left-4 top-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center mx-auto mb-3">
              <QrCode className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-white">كود QR لتثبيت التطبيق</h3>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              امسح الكود بكاميرا الموبايل لتثبيت تطبيق {meta.name} فوراً
            </p>

            <div className="bg-white p-3 rounded-2xl inline-block shadow-md mb-4">
              <img src={qrCodeUrl} alt="QR Code" className="w-48 h-48 object-contain" />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'تم النسخ!' : 'نسخ الرابط'}</span>
              </button>

              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20"
              >
                طباعة الكود
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
