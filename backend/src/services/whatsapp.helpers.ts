export interface SendMessageOptions {
  branchId?: string;
  type?: 'OTP' | 'ADMIN_ALERT' | 'ORDER';
  accountId?: string;
}

export interface WhatsAppRoutingSession {
  account: {
    id: string;
    name?: string;
    branchId?: string | null;
    isDefault?: boolean;
    isActive?: boolean;
    sendOtp?: boolean;
    sendAdminAlerts?: boolean;
    sendCustomerOrders?: boolean;
  };
  isConnected: boolean;
}

/**
 * فحص وجود رقم واتساب متصل ومفعل لإرسال أكواد التفعيل لنطاق محدد (متجر أو منصة)
 * مع ضمان عدم استخدام رقم خاص بمتجر آخر خارج نطاقه
 */
export function hasConnectedWhatsAppOtpSession<T extends WhatsAppRoutingSession>(
  sessions: Iterable<T>,
  branchId?: string | null
): boolean {
  const connected = Array.from(sessions).filter(
    (s) => s.isConnected && s.account.isActive !== false
  );
  if (branchId) {
    const branchSession = connected.find((s) => s.account.branchId === branchId && s.account.sendOtp);
    if (branchSession) return true;
  }
  return connected.some((s) => !s.account.branchId && (s.account.sendOtp || s.account.isDefault));
}

/**
 * الموجه الذكي لاختيار حساب الواتساب المناسب بناءً على الدور أو المطعم المخصص مع عزل أرقام المطاعم
 */
export function selectWhatsAppSessionForMessage<T extends WhatsAppRoutingSession>(
  sessions: Map<string, T> | Iterable<T>,
  options?: SendMessageOptions
): T | null {
  const sessionList = sessions instanceof Map ? Array.from(sessions.values()) : Array.from(sessions);
  const activeConnected = sessionList.filter(
    (s) => s.isConnected && s.account.isActive !== false
  );
  if (activeConnected.length === 0) return null;

  if (!options) {
    const globalOnly = activeConnected.filter((s) => !s.account.branchId);
    return globalOnly.find((s) => s.account.isDefault) || globalOnly[0] || null;
  }

  // 1. إذا تم تحديد accountId بعينه
  if (options.accountId) {
    const s = sessions instanceof Map
      ? sessions.get(options.accountId)
      : activeConnected.find((item) => item.account.id === options.accountId);
    if (s && s.isConnected && s.account.isActive !== false) return s;
  }

  // 2. إذا كانت الرسالة متعلقة بمطعم محدد (branchId)، نُعطي الأولوية الكاملة لحساب الواتساب المرتبط بهذا المطعم
  if (options.branchId) {
    const branchSessions = activeConnected.filter((s) => s.account.branchId === options.branchId);
    if (branchSessions.length > 0) {
      if (options.type === 'OTP') {
        const otpBranchAcc = branchSessions.find((s) => s.account.sendOtp);
        if (otpBranchAcc) return otpBranchAcc;
      }
      if (options.type === 'ORDER') {
        const orderBranchAcc = branchSessions.find((s) => s.account.sendCustomerOrders);
        if (orderBranchAcc) return orderBranchAcc;
      }
      if (options.type === 'ADMIN_ALERT') {
        const alertBranchAcc = branchSessions.find((s) => s.account.sendAdminAlerts);
        if (alertBranchAcc) return alertBranchAcc;
      }
      if (!options.type) {
        return branchSessions[0];
      }
    }
  }

  // 3. لا يُسمح نهائياً باستخدام أرقام متاجر أخرى كبديل — البديل فقط من الحسابات العامة للمنصة (branchId == null)
  const platformSessions = activeConnected.filter((s) => !s.account.branchId);

  // مطابقة نوع الرسالة ضمن حسابات المنصة العامة
  if (options.type === 'OTP') {
    const match = platformSessions.find((s) => s.account.sendOtp);
    if (match) return match;
  }

  if (options.type === 'ADMIN_ALERT') {
    const match = platformSessions.find((s) => s.account.sendAdminAlerts);
    if (match) return match;
  }

  if (options.type === 'ORDER') {
    const match = platformSessions.find((s) => s.account.sendCustomerOrders);
    if (match) return match;
  }

  // الاحتياطي: الحساب الافتراضي العام للمنصة
  const defaultPlatform = platformSessions.find((s) => s.account.isDefault);
  if (defaultPlatform) return defaultPlatform;

  return platformSessions[0] || null;
}
