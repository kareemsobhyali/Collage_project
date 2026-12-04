export type PaymentProofMode = "BEFORE_ORDER" | "AFTER_ORDER" | "WITH_DRIVER";

/**
 * تطبيع وضع إثبات الدفع الإلكتروني للفرع:
 * - BEFORE_ORDER: إلزام الدفع ورفع الإيصال قبل إتمام الطلب
 * - AFTER_ORDER: إتمام الطلب أولاً ثم رفع إيصال التحويل من شاشة المتابعة
 * - WITH_DRIVER: الدفع/التحويل عند الاستلام مع الطيار بدون رفع إيصال
 */
export function normalizePaymentProofMode(
  mode?: unknown,
  legacyRequireProof?: unknown
): PaymentProofMode {
  if (typeof mode === "string") {
    const upper = mode.trim().toUpperCase();
    if (upper === "BEFORE_ORDER" || upper === "AFTER_ORDER" || upper === "WITH_DRIVER") {
      return upper;
    }
  }
  if (legacyRequireProof === false) {
    return "WITH_DRIVER";
  }
  return "BEFORE_ORDER";
}

/**
 * استنتاج وضع الدفع الفعلي من إعدادات BranchPaymentConfig مع التوافق مع السجلات القديمة
 */
export function resolvePaymentProofMode(
  paymentConfig?: { paymentProofMode?: string | null; requirePaymentProof?: boolean | null } | null
): PaymentProofMode {
  if (!paymentConfig) return "BEFORE_ORDER";
  return normalizePaymentProofMode(
    paymentConfig.paymentProofMode,
    paymentConfig.requirePaymentProof
  );
}
