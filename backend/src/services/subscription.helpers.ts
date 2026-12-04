export const SUBSCRIPTION_PLANS = [
  "FREE",
  "MONTHLY",
  "QUARTERLY",
  "YEARLY",
  "COMMISSION",
  "CUSTOM",
] as const;

export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];

export interface BranchSubscriptionFields {
  isActive?: boolean;
  subscriptionPlan?: string | null;
  subscriptionPrice?: number | null;
  commissionRate?: number | null;
  subscriptionStartsAt?: Date | string | null;
  subscriptionExpiresAt?: Date | string | null;
  subscriptionAutoSuspend?: boolean | null;
  subscriptionReminderSentAt?: Date | string | null;
}

export interface ComputedSubscriptionStatus {
  status: "UNLIMITED" | "ACTIVE" | "EXPIRING_SOON" | "EXPIRED";
  daysRemaining: number | null;
  isExpiringSoon: boolean;
  isExpired: boolean;
}

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function normalizeSubscriptionPlan(raw: unknown): SubscriptionPlan {
  const upper = String(raw || "FREE").trim().toUpperCase();
  if ((SUBSCRIPTION_PLANS as readonly string[]).includes(upper)) {
    return upper as SubscriptionPlan;
  }
  return "FREE";
}

export function normalizeCommissionRate(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Number(Math.min(100, Math.max(0, num)).toFixed(2));
}

function toValidDate(val: Date | string | null | undefined): Date | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

export function computeSubscriptionStatus(
  branch: BranchSubscriptionFields,
  now: Date = new Date()
): ComputedSubscriptionStatus {
  const expiresAt = toValidDate(branch.subscriptionExpiresAt);
  if (!expiresAt) {
    return {
      status: "UNLIMITED",
      daysRemaining: null,
      isExpiringSoon: false,
      isExpired: false,
    };
  }

  const diffMs = expiresAt.getTime() - now.getTime();
  if (diffMs <= 0) {
    return {
      status: "EXPIRED",
      daysRemaining: 0,
      isExpiringSoon: false,
      isExpired: true,
    };
  }

  const daysRemaining = Math.ceil(diffMs / DAY_MS);
  const isExpiringSoon = diffMs <= THREE_DAYS_MS;

  return {
    status: isExpiringSoon ? "EXPIRING_SOON" : "ACTIVE",
    daysRemaining,
    isExpiringSoon,
    isExpired: false,
  };
}

export function shouldSendExpiryReminder(
  branch: BranchSubscriptionFields,
  now: Date = new Date()
): boolean {
  if (branch.isActive === false) return false;
  const expiresAt = toValidDate(branch.subscriptionExpiresAt);
  if (!expiresAt) return false;

  const subStatus = computeSubscriptionStatus(branch, now);
  if (!subStatus.isExpiringSoon || subStatus.isExpired) return false;

  const sentAt = toValidDate(branch.subscriptionReminderSentAt);
  if (!sentAt) return true;

  // إرسال تنبيه جديد فقط إذا كان التنبيه السابق لدورة اشتراك أقدم
  const currentCycleWindowStart = new Date(expiresAt.getTime() - FOUR_DAYS_MS);
  return sentAt.getTime() < currentCycleWindowStart.getTime();
}

export function shouldAutoSuspendBranch(
  branch: BranchSubscriptionFields,
  now: Date = new Date()
): boolean {
  if (branch.isActive === false) return false;
  if (branch.subscriptionAutoSuspend === false) return false;
  const subStatus = computeSubscriptionStatus(branch, now);
  return subStatus.isExpired;
}

export function computeCommissionAmount(revenue: number, commissionRate: number): number {
  const safeRev = Math.max(0, Number(revenue) || 0);
  const safeRate = normalizeCommissionRate(commissionRate);
  return Number(((safeRev * safeRate) / 100).toFixed(2));
}

export function calculateRenewedExpiry(
  currentExpiresAt: Date | string | null | undefined,
  durationDays: number,
  now: Date = new Date()
): Date {
  const safeDays = Math.max(1, Math.floor(Number(durationDays) || 30));
  const current = toValidDate(currentExpiresAt);
  const baseDate = current && current.getTime() > now.getTime() ? current : now;
  return new Date(baseDate.getTime() + safeDays * DAY_MS);
}
