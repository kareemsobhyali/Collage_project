// إدارة إشعارات الويب في الخلفية والـ PWA Service Worker

let swRegistration: ServiceWorkerRegistration | null = null;
let deferredInstallPrompt: any = null;

if (typeof window !== 'undefined') {
  const isAdminUrl =
    (window as any).AndroidBridge?.getFlavor?.() === 'admin' ||
    window.location.pathname.startsWith('/admin') ||
    window.location.search.includes('admin') ||
    window.location.hash.includes('admin');

  const isDriverUrl =
    (window as any).AndroidBridge?.getFlavor?.() === 'driver' ||
    window.location.pathname.startsWith('/driver') ||
    window.location.pathname.startsWith('/delivery') ||
    window.location.search.includes('driver');

  if (isAdminUrl) {
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
      manifestLink.setAttribute('href', '/manifest-admin.json');
    }
    document.title = 'UniFood Admin | لوحة الإدارة المركزية';
  } else if (isDriverUrl) {
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
      manifestLink.setAttribute('href', '/manifest-driver.json');
    }
    document.title = 'UniFood Driver | كابتن التوصيل';
  }

  window.addEventListener('beforeinstallprompt', (e: any) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    try {
      (window as any).deferredInstallPrompt = e;
      window.dispatchEvent(new CustomEvent('pwa_prompt_available', { detail: e }));
    } catch (_e) {}
  });
}

export function getDeferredInstallPrompt(): any {
  if (typeof window === 'undefined') return null;
  return (window as any).deferredInstallPrompt || deferredInstallPrompt || null;
}

export function setDeferredInstallPrompt(prompt: any): void {
  deferredInstallPrompt = prompt;
  if (typeof window !== 'undefined') {
    (window as any).deferredInstallPrompt = prompt;
  }
}

export async function triggerInstallApp(fallbackApkUrl: string): Promise<void> {
  const prompt = getDeferredInstallPrompt();
  if (prompt) {
    try {
      prompt.prompt();
      const choiceResult = await prompt.userChoice;
      setDeferredInstallPrompt(null);
      if (choiceResult?.outcome === 'accepted') {
        return;
      }
    } catch (_e) {
      // Fallback to APK download
    }
  }
  window.open(fallbackApkUrl, '_blank', 'noopener,noreferrer');
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    swRegistration = reg;
    return reg;
  } catch (err) {
    console.warn('Service Worker registration failed:', err);
    return null;
  }
}

export function isRunningInNativeApk(): boolean {
  if (typeof window === 'undefined') return false;
  if ((window as any).AndroidBridge) return true;
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
  if ((window.navigator as any).standalone === true) return true;
  return false;
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (isRunningInNativeApk()) {
    return 'granted';
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestPushPermission(): Promise<boolean> {
  if (isRunningInNativeApk()) {
    return true;
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'granted') {
    return true;
  }
  try {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (err) {
    return false;
  }
}

const NOTIFIED_STATUS_STORAGE_KEY = 'unifood_notified_order_statuses';

function getStoredNotifiedStatuses(): Map<string, string> {
  const map = new Map<string, string>();
  if (typeof window === 'undefined') return map;
  try {
    const raw = localStorage.getItem(NOTIFIED_STATUS_STORAGE_KEY) || sessionStorage.getItem(NOTIFIED_STATUS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string') map.set(k, v);
        }
      }
    }
  } catch (_e) {}
  return map;
}

export function saveNotifiedStatus(orderId: string, status: string) {
  if (typeof window === 'undefined' || !orderId) return;
  try {
    const map = getStoredNotifiedStatuses();
    map.set(orderId, status);
    const obj: Record<string, string> = {};
    const entries = Array.from(map.entries()).slice(-100);
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    const serialized = JSON.stringify(obj);
    localStorage.setItem(NOTIFIED_STATUS_STORAGE_KEY, serialized);
    sessionStorage.setItem(NOTIFIED_STATUS_STORAGE_KEY, serialized);
  } catch (_e) {}
}

export async function sendWebNotification(
  title: string,
  body: string,
  url: string = '/',
  tag?: string
): Promise<void> {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('unifood-inapp-notify', {
        detail: { title, message: body },
      })
    );
  }

  const safeTag = tag || 'unifood_notification';

  // إذا كان التطبيق مفتوحاً وشغالاً أمام المستخدم في الواجهة، لا نرسل إشعار للنظام منعاً لأي إزعاج أو تكرار
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    return;
  }

  // في تطبيق الأندرويد الناتيف (APK):
  // خدمة الخلفية UniFoodNotificationService هي المسؤولة حصرياً عن إشعارات النظام في الخلفية
  // لتجنب تكرار الإشعار مرتين (مرة من الخدمة الناتيف ومرة من كود الويب)
  if (isRunningInNativeApk()) {
    return;
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }

  if (Notification.permission !== 'granted') {
    return;
  }

  const options: any = {
    body,
    icon: '/logo.png',
    badge: '/logo.png',
    dir: 'rtl',
    lang: 'ar',
    vibrate: [250, 100, 250, 100, 400],
    data: { url },
    tag: safeTag,
    renotify: true,
  };

  try {
    if (swRegistration && swRegistration.showNotification) {
      await swRegistration.showNotification(title, options);
      return;
    }

    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg && reg.showNotification) {
      await reg.showNotification(title, options);
      return;
    }

    new Notification(title, options);
  } catch (err) {
    try {
      new Notification(title, { body, icon: '/logo.png', dir: 'rtl', tag: safeTag });
    } catch (_e) {
      // Fallback ignored
    }
  }
}

export function playProposalChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const playTone = (freq: number, start: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.28, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur);
      };
      playTone(784, now, 0.15); // G5
      playTone(1046.5, now + 0.12, 0.35); // C6
    }
  } catch (_e) {}

  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([200, 100, 300]);
    }
  } catch (_e) {}
}

export function notifyOrderStatusPush(order: any, options?: { isRealtimeSocket?: boolean }): void {
  if (!order || !order.id) return;

  const storedStatuses = getStoredNotifiedStatuses();
  const orderNum = order.orderNumber || '';
  const branchName = order.branch?.name || 'المطعم';
  const isPreviouslyKnown = storedStatuses.has(order.id);
  const previousStatus = storedStatuses.get(order.id);

  // 1. فحص وجود اقتراح إضافة خاصة معلق للعميل (Add-on Proposal)
  if (order.customAddonProposal) {
    try {
      const proposal = typeof order.customAddonProposal === 'string' ? JSON.parse(order.customAddonProposal) : order.customAddonProposal;
      if (proposal && proposal.status === 'PENDING') {
        const proposalKey = `addon_prop_${proposal.id || proposal.name}_${proposal.price}`;
        if (storedStatuses.get(order.id) !== proposalKey) {
          saveNotifiedStatus(order.id, proposalKey);
          playProposalChime();
          const pTitle = `🛎️ اقتراح إضافة خاصة من (${branchName})`;
          const pMsg = `يقترح المطعم إضافة "${proposal.name}" بسعر (+${proposal.price} ج.م) للطلب #${orderNum} - اضغط للموافقة أو الرفض`;
          sendWebNotification(pTitle, pMsg, `/?openOrder=${order.id}&focus=addonProposal`, `addon_${order.id}`);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('unifood-addon-proposal-received', {
                detail: { order, proposal },
              })
            );
          }
          return;
        }
      }
    } catch (_e) {}
  }

  // 2. إذا كانت حالة الطلب مطابقة للحالة المسجلة مسبقاً، لا داعي لتكرار الإشعار نهائياً
  if (!order.status || previousStatus === order.status) {
    return;
  }

  // 3. إذا لم تكن حالة هذا الطلب مسجلة من قبل (أول مرة يراه التطبيق عند الفتح أو استرجاع قائمة الطلبات):
  if (!isPreviouslyKnown) {
    // نسجل حالته فوراً حتى لا تتكرر
    saveNotifiedStatus(order.id, order.status);

    const isTerminal = order.status === 'COMPLETED' || order.status === 'REJECTED' || order.status === 'CANCELLED';
    const orderCreatedAt = order.createdAt ? new Date(order.createdAt).getTime() : 0;
    const isVeryRecent = orderCreatedAt > 0 && Date.now() - orderCreatedAt < 3 * 60 * 1000;

    // إذا كان الطلب مكتملاً/ملغياً بالفعل، أو لم يكن التحديث حدثاً لحظياً من السوكت وكان الطلب منشأً من فترة:
    // نسجله بصمت دون إزعاج العميل بإشعارات قديمة متراكمة
    if (isTerminal || (!options?.isRealtimeSocket && !isVeryRecent)) {
      return;
    }
  }

  // حفظ الحالة الجديدة
  saveNotifiedStatus(order.id, order.status);

  let title = '';
  let msg = '';

  switch (order.status) {
    case 'ACCEPTED':
      title = `✅ تم قبول طلبك #${orderNum}`;
      msg = `استلم مطعم (${branchName}) طلبك وجاري البدء في تجهيزه!`;
      break;
    case 'PREPARING':
      title = `👨‍🍳 طلبك #${orderNum} قيد التحضير`;
      msg = `الشيف يجهز وجبتك الآن في (${branchName})!`;
      break;
    case 'READY':
      title = order.orderType === 'DELIVERY' ? `🛵 طلبك #${orderNum} في الطريق إليك!` : `🎉 طلبك #${orderNum} جاهز للاستلام!`;
      msg = order.orderType === 'DELIVERY'
        ? `خرج كابتن التوصيل بالطلب الآن، رمز الاستلام PIN: (${order.pickupPin || '----'})`
        : `توجه لفرع (${branchName}) لاستلام وجبتك، رمز الاستلام: (${order.pickupPin || '----'})`;
      break;
    case 'COMPLETED':
      title = `🥳 اكتمل طلبك #${orderNum}`;
      msg = `تم تسليم الطلب بنجاح وإضافة نقاط الولاء لمحفظتك!`;
      break;
    case 'REJECTED':
      const isSelfCancelled = Boolean(
        order.notes?.includes('من قِبل الطالب') ||
        order.notes?.includes('من قِبل العميل') ||
        order.notes?.includes('بواسطة الطالب') ||
        order.notes?.includes('بواسطة العميل')
      );
      if (isSelfCancelled) {
        title = `تم إلغاء الطلب #${orderNum}`;
        msg = `تم إلغاء طلبك بنجاح بناءً على رغبتك قبل بدء التجهيز.`;
      } else {
        title = `⚠️ تم الاعتذار عن الطلب #${orderNum}`;
        msg = `نعتذر، تعذر تنفيذ الطلب من (${branchName}).`;
      }
      break;
  }

  if (title && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('unifood-inapp-notify', {
        detail: { title, message: msg },
      })
    );
  }
}

/**
 * فتح الروابط الخارجية (مثل خرائط Google أو روابط الدفع أو واتساب)
 * بأمان تام: إذا كان يعمل داخل تطبيق الأندرويد الأصلي يستدعي الـ AndroidBridge
 * ليفتح تطبيق الخرائط أو المتصفح الخارجي فورياً بدلاً من شاشات الخطأ بالـ WebView
 */
export function openExternalLink(url: string): void {
  if (typeof window === 'undefined') return;

  try {
    const bridge = (window as any).AndroidBridge;
    if (bridge && typeof bridge.openExternalUrl === 'function') {
      bridge.openExternalUrl(url);
      return;
    }
  } catch (_e) {
    // ignore bridge invocation error and fallback to window.open
  }

  try {
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch (_e) {
    window.location.href = url;
  }
}

/**
 * تسجيل جلسة المستخدم في خدمة الأندرويد الأصلية بالخلفية
 * لضمان وصول الإشعارات والرنين حتى لو التطبيق مقفول تماماً
 */
export function registerNativeBackgroundSession(
  token: string,
  role: 'STUDENT' | 'DRIVER' | 'BRANCH' | 'ADMIN',
  userId: string
): void {
  if (typeof window === 'undefined') return;
  try {
    const bridge = (window as any).AndroidBridge;
    if (bridge && typeof bridge.registerBackgroundSession === 'function') {
      bridge.registerBackgroundSession(token, role, userId);
    }
  } catch (_e) {
  }
}

/**
 * إلغاء خدمة الخلفية عند تسجيل الخروج
 */
export function clearNativeBackgroundSession(): void {
  if (typeof window === 'undefined') return;
  try {
    const bridge = (window as any).AndroidBridge;
    if (bridge && typeof bridge.clearBackgroundSession === 'function') {
      bridge.clearBackgroundSession();
    }
  } catch (_e) {
  }
}


