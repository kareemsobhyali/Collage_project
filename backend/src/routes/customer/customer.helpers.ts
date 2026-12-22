import { Request } from "express";
import jwt from "jsonwebtoken";
import prisma from "../../prisma.js";
import { JWT_SECRET, isTokenRevoked } from "../../middleware/auth.js";

// دوال مساعدة لفحص صلاحية الكوبونات وتخصيص العميل والتطبيق التلقائي
export function normalizeCustomerPromoPhone(phone?: string | null): string {
  if (!phone) return "";
  let cleaned = String(phone).replace(/\D/g, "");
  if (cleaned.startsWith("0020")) cleaned = "0" + cleaned.slice(4);
  else if (cleaned.startsWith("20") && cleaned.length === 12) cleaned = "0" + cleaned.slice(2);
  return cleaned;
}

export function sanitizeIncomingPromoCode(raw?: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "nan" || lower === "false") {
    return "";
  }
  return trimmed.toUpperCase();
}

export function isPromoBoundToSpecificCustomer(promo: any): boolean {
  return Boolean(
    (promo?.assignedUserId && String(promo.assignedUserId).trim()) ||
    (promo?.assignedUserPhone && String(promo.assignedUserPhone).trim())
  );
}

export function doesCustomerMatchBoundPromo(
  promo: any,
  user?: { id: string; phone?: string | null } | null
): boolean {
  if (!isPromoBoundToSpecificCustomer(promo)) return true;
  if (!user) return false;

  if (promo.assignedUserId && String(promo.assignedUserId).trim() === user.id) {
    return true;
  }

  const promoPhone = normalizeCustomerPromoPhone(promo.assignedUserPhone);
  const userPhone = normalizeCustomerPromoPhone(user.phone);
  if (promoPhone && userPhone && promoPhone === userPhone) {
    return true;
  }

  return false;
}

export function isPromoValidForBranch(
  promo: any,
  branchId?: string | null,
  branchSlug?: string | null
): boolean {
  if (!promo?.applicableBranchIds) return true;
  const targetId = branchId ? String(branchId).trim() : "";
  const targetSlug = branchSlug ? String(branchSlug).trim().toLowerCase() : "";

  try {
    const allowedBranches: string[] = JSON.parse(promo.applicableBranchIds);
    if (Array.isArray(allowedBranches) && allowedBranches.length > 0) {
      if (!targetId && !targetSlug) return false;
      return allowedBranches.some((b) => {
        const cleanB = String(b).trim();
        return (
          (targetId && cleanB === targetId) ||
          (targetId && cleanB.toLowerCase() === targetId.toLowerCase()) ||
          (targetSlug && cleanB.toLowerCase() === targetSlug)
        );
      });
    }
  } catch (_e) {
    const allowedBranches = String(promo.applicableBranchIds)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowedBranches.length > 0) {
      if (!targetId && !targetSlug) return false;
      return allowedBranches.some((cleanB) => {
        return (
          (targetId && cleanB === targetId) ||
          (targetId && cleanB.toLowerCase() === targetId.toLowerCase()) ||
          (targetSlug && cleanB.toLowerCase() === targetSlug)
        );
      });
    }
  }
  return true;
}

export async function extractOptionalCustomerUser(
  req: Request
): Promise<{ id: string; phone: string; name: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  try {
    const token = authHeader.split(" ")[1];
    const decoded: any = jwt.verify(token, JWT_SECRET);
    if (!decoded?.userId) return null;
    if (await isTokenRevoked(`user_${decoded.userId}`, decoded.iat)) return null;
    const u = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, phone: true, name: true, isBlocked: true },
    });
    if (!u || u.isBlocked) return null;
    return { id: u.id, phone: u.phone, name: u.name };
  } catch {
    return null;
  }
}

// دالة مساعدة لتحليل جدول مواعيد العمل الأسبوعي متعدد الفترات (مع دعم البريك والعمل لما بعد منتصف الليل)
export interface ShiftWindow {
  open: string;
  close: string;
}
export interface DaySchedule {
  closed: boolean;
  shifts: ShiftWindow[];
}
export interface WeeklySchedule {
  v: 2;
  days: Record<string, DaySchedule>;
}

export function parseWeeklySchedule(workingDays?: string | null): WeeklySchedule | null {
  if (!workingDays) return null;
  const trimmed = workingDays.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && parsed.v === 2 && parsed.days && typeof parsed.days === "object") {
      return parsed as WeeklySchedule;
    }
  } catch (_e) {}
  return null;
}

function parseTimeToMins(t?: string | null): number | null {
  if (!t || typeof t !== "string") return null;
  const parts = t.trim().split(":").map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;
  return parts[0] * 60 + (parts[1] || 0);
}

// دالة مساعدة للتحقق من وقوع التوقيت وأيام العمل (بتوقيت مصر) داخل مواعيد العمل الرسمية للفرع
export function isBranchWithinWorkingHours(
  openingTime?: string | null,
  closingTime?: string | null,
  targetDate?: Date,
  workingDays?: string | null
): boolean {
  const base = targetDate || new Date();
  const cairoDate = new Date(base.toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  const dayIndex = cairoDate.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  const currentMins = cairoDate.getHours() * 60 + cairoDate.getMinutes();

  // 1) النظام الجديد v2: جدول مستقل لكل يوم مع عدة فترات عمل/بريك ودعم العمل بعد منتصف الليل
  const schedule = parseWeeklySchedule(workingDays);
  if (schedule) {
    // أ) فحص فترات اليوم الحالي
    const today = schedule.days[String(dayIndex)];
    if (today && !today.closed && Array.isArray(today.shifts)) {
      for (const s of today.shifts) {
        const openMins = parseTimeToMins(s.open);
        const closeMins = parseTimeToMins(s.close);
        if (openMins === null || closeMins === null) continue;
        if (openMins === closeMins) return true; // 24 ساعة
        if (closeMins > openMins) {
          if (currentMins >= openMins && currentMins <= closeMins) return true;
        } else {
          // فترة ممتدة لبعد منتصف الليل (مثال: 19:00 -> 02:00)
          if (currentMins >= openMins) return true;
        }
      }
    }

    // ب) فحص الفترات الليلية الممتدة من يوم أمس (بعد 12 منتصف الليل)
    const prevDayIndex = (dayIndex + 6) % 7;
    const yesterday = schedule.days[String(prevDayIndex)];
    if (yesterday && !yesterday.closed && Array.isArray(yesterday.shifts)) {
      for (const s of yesterday.shifts) {
        const openMins = parseTimeToMins(s.open);
        const closeMins = parseTimeToMins(s.close);
        if (openMins === null || closeMins === null) continue;
        if (closeMins < openMins && currentMins <= closeMins) {
          return true;
        }
      }
    }

    return false;
  }

  // 2) النظام القديم للتوافق مع البيانات السابقة
  if (workingDays && workingDays.trim()) {
    const wd = workingDays.trim();
    if ((wd.includes("السبت - الخميس") || wd.includes("ماعدا الجمعة") || wd.includes("عدا الجمعة")) && dayIndex === 5) {
      return false;
    }
    const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const arabicAlt = ["الاحد", "الاثنين", "الثلاثاء", "الاربعاء", "الخميس", "الجمعة", "السبت"];
    if (!wd.includes("-") && !wd.includes("يوميا") && !wd.includes("يومياً") && !wd.includes("كل") && !wd.includes("طوال")) {
      const hasAnyDayName = arabicDays.some((d, idx) => wd.includes(d) || wd.includes(arabicAlt[idx]));
      if (hasAnyDayName && !wd.includes(arabicDays[dayIndex]) && !wd.includes(arabicAlt[dayIndex])) {
        return false;
      }
    }
  }

  if (!openingTime || !closingTime) return true;
  const openMins = parseTimeToMins(openingTime);
  const closeMins = parseTimeToMins(closingTime);
  if (openMins === null || closeMins === null) return true;
  if (openMins === closeMins) return true;

  if (closeMins > openMins) {
    return currentMins >= openMins && currentMins <= closeMins;
  } else {
    // في حال امتداد الدوام لما بعد منتصف الليل (مثال: 10:00 صباحاً حتى 02:00 فجراً)
    return currentMins >= openMins || currentMins <= closeMins;
  }
}

// دالة مساعدة للتحقق من صلاحية وقت وأيام عرض التوصيل المجاني
export function isFreeDeliveryTimeValid(
  daysStr?: string | null,
  startTime?: string | null,
  endTime?: string | null,
  targetDate?: Date
): boolean {
  const base = targetDate || new Date();
  const cairoDate = new Date(base.toLocaleString("en-US", { timeZone: "Africa/Cairo" }));

  // التحقق من أيام الأسبوع إذا تم تحديدها
  if (daysStr && daysStr.trim()) {
    const raw = daysStr.trim();
    // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
    const dayIndex = cairoDate.getDay();
    const dayCodes = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const currentCode = dayCodes[dayIndex];
    const arabicDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const arabicAlt = ["الاحد", "الاثنين", "الثلاثاء", "الاربعاء", "الخميس", "الجمعة", "السبت"];

    const upperRaw = raw.toUpperCase();
    const matchesCurrentDay =
      upperRaw.includes(currentCode) ||
      raw.includes(arabicDays[dayIndex]) ||
      raw.includes(arabicAlt[dayIndex]) ||
      raw.split(",").map((s) => s.trim()).includes(String(dayIndex));

    if (!matchesCurrentDay) {
      return false;
    }
  }

  // التحقق من نافذة الساعات اليومية إذا تم تحديدها
  if (startTime && endTime && startTime.trim() && endTime.trim()) {
    const sParts = startTime.trim().split(":").map(Number);
    const eParts = endTime.trim().split(":").map(Number);
    if (sParts.length >= 2 && eParts.length >= 2 && !isNaN(sParts[0]) && !isNaN(eParts[0])) {
      const sMins = sParts[0] * 60 + (sParts[1] || 0);
      const eMins = eParts[0] * 60 + (eParts[1] || 0);
      if (sMins !== eMins) {
        const currentMins = cairoDate.getHours() * 60 + cairoDate.getMinutes();
        if (eMins > sMins) {
          if (currentMins < sMins || currentMins > eMins) return false;
        } else {
          // امتداد بعد منتصف الليل
          if (currentMins < sMins && currentMins > eMins) return false;
        }
      }
    }
  }

  return true;
}

export function computeBranchCrowdInfo(activeKitchenOrders: number) {
  if (activeKitchenOrders >= 6) {
    return {
      activeKitchenOrders,
      crowdLevel: "HIGH" as const,
      crowdLabel: "ضغط عالي وقت البريك",
      estimatedPrepMins: "30-40 د",
    };
  }
  if (activeKitchenOrders >= 3) {
    return {
      activeKitchenOrders,
      crowdLevel: "MEDIUM" as const,
      crowdLabel: "متوسط الازدحام",
      estimatedPrepMins: "20-25 د",
    };
  }
  return {
    activeKitchenOrders,
    crowdLevel: "LOW" as const,
    crowdLabel: "هادئ الآن • تجهيز سريع",
    estimatedPrepMins: "10-15 د",
  };
}

export function sanitizeZoneNameForMatch(name?: string | null): string {
  return String(name || "").replace(/\s*\[GEO:[^\]]*\]/gi, "").trim();
}

export function isValidDeliveryZoneSelection(
  deliveryZoneName: unknown,
  branchZones: Array<{ name: string; fee: number }>
): { valid: boolean; matchedZone: { name: string; fee: number } | null } {
  if (typeof deliveryZoneName !== "string") {
    return { valid: false, matchedZone: null };
  }
  const cleanInput = sanitizeZoneNameForMatch(deliveryZoneName);
  if (!cleanInput || cleanInput.includes("برجاء اختيار") || cleanInput.includes("يرجى اختيار")) {
    return { valid: false, matchedZone: null };
  }
  const matchedZone =
    (branchZones || []).find(
      (z) => z.name.trim() === deliveryZoneName.trim() || sanitizeZoneNameForMatch(z.name) === cleanInput
    ) || null;
  return { valid: Boolean(matchedZone), matchedZone };
}

export function classifyIncomingOrderItem(itemInput: any): "VALID" | "SKIP_CUSTOM_ADDON" | "INVALID" {
  if (itemInput && typeof itemInput.menuItemId === "string" && itemInput.menuItemId.trim().length > 0) {
    return "VALID";
  }
  if (itemInput && typeof itemInput.notes === "string" && itemInput.notes.includes("إضافة خاصة")) {
    return "SKIP_CUSTOM_ADDON";
  }
  return "INVALID";
}

export const CUSTOM_DELIVERY_ZONE_PREFIX = "[منطقة مخصصة] ";

export function stripCustomDeliveryZonePrefix(name?: string | null): string {
  return String(name || "")
    .replace(/^\s*\[منطقة مخصصة\]\s*/g, "")
    .replace(/\s*\[GEO:[^\]]*\]/gi, "")
    .trim();
}

export function formatCustomDeliveryZoneName(rawName: unknown): string | null {
  if (typeof rawName !== "string") return null;
  const clean = stripCustomDeliveryZonePrefix(rawName);
  if (clean.length < 2 || clean.includes("برجاء اختيار") || clean.includes("يرجى اختيار")) {
    return null;
  }
  return `${CUSTOM_DELIVERY_ZONE_PREFIX}${clean.slice(0, 120)}`;
}

export function recalculateOrderTotalForDeliveryFee(
  order: {
    subtotal: number;
    discount: number;
    walletDiscount: number;
    isFreeDeliveryPromo?: boolean;
  },
  newDeliveryFee: number
): { deliveryFee: number; discount: number; total: number } {
  const safeFee = Math.max(0, Number(newDeliveryFee) || 0);
  const effectiveDiscount = order.isFreeDeliveryPromo ? safeFee : Math.max(0, Number(order.discount) || 0);
  const preWallet = Math.max(0, (Number(order.subtotal) || 0) + safeFee - effectiveDiscount);
  const total = Math.max(0, Number((preWallet - (Number(order.walletDiscount) || 0)).toFixed(2)));
  return {
    deliveryFee: Number(safeFee.toFixed(2)),
    discount: Number(effectiveDiscount.toFixed(2)),
    total,
  };
}
