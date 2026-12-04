export interface OrderItemPriceQty {
  unitPrice: number;
  quantity: number;
}

export interface PromoLike {
  discountType: string;
  value: number;
  minOrder: number;
}

export interface RecalculateOrderParams {
  items: OrderItemPriceQty[];
  deliveryFee: number;
  promo?: PromoLike | null;
  existingDiscount?: number;
  existingWalletDiscount?: number;
}

export interface RecalculatedOrderTotals {
  subtotal: number;
  discount: number;
  walletDiscount: number;
  walletRefundAmount: number;
  total: number;
}

function round2(n: number): number {
  return Number((Number.isFinite(n) ? n : 0).toFixed(2));
}

export function normalizeStockQuantity(raw: unknown): number | null {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return null;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.floor(num));
}

export function recalculateModifiedOrderTotals(
  params: RecalculateOrderParams
): RecalculatedOrderTotals {
  const subtotal = round2(
    params.items.reduce(
      (sum, it) => sum + Math.max(0, Number(it.unitPrice) || 0) * Math.max(0, Number(it.quantity) || 0),
      0
    )
  );
  const deliveryFee = Math.max(0, Number(params.deliveryFee) || 0);
  const promo = params.promo || null;
  const existingDiscount = Math.max(0, Number(params.existingDiscount) || 0);
  const existingWalletDiscount = Math.max(0, Number(params.existingWalletDiscount) || 0);

  let discount = 0;
  if (promo) {
    if (subtotal >= (promo.minOrder || 0)) {
      if (promo.discountType === "FREE_DELIVERY") {
        discount = deliveryFee;
      } else if (promo.discountType === "PERCENT" || promo.discountType === "PERCENTAGE") {
        discount = Math.round((subtotal * (promo.value || 0)) / 100);
      } else {
        discount = Math.min(subtotal, Math.max(0, promo.value || 0));
      }
    } else {
      discount = 0;
    }
  } else if (existingDiscount > 0) {
    discount = Math.min(subtotal, existingDiscount);
  }
  discount = round2(discount);

  const preWalletTotal = Math.max(0, round2(subtotal + deliveryFee - discount));
  const walletDiscount = round2(Math.min(preWalletTotal, existingWalletDiscount));
  const walletRefundAmount = round2(Math.max(0, existingWalletDiscount - walletDiscount));
  const total = round2(Math.max(0, preWalletTotal - walletDiscount));

  return {
    subtotal,
    discount,
    walletDiscount,
    walletRefundAmount,
    total,
  };
}

/**
 * استرجاع كمية المخزون للأصناف المقيدة في طلب تم إلغاؤه أو رفضه
 * ويعيد قائمة معرفات الأصناف التي أعيد تفعيلها تلقائياً من حالة النفاد
 */
export async function restoreOrderStock(orderId: string, tx: any): Promise<string[]> {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { menuItemId: true, quantity: true },
  });

  const qtyByItem = new Map<string, number>();
  for (const it of items) {
    if (!it.menuItemId || !it.quantity || it.quantity <= 0) continue;
    qtyByItem.set(it.menuItemId, (qtyByItem.get(it.menuItemId) || 0) + it.quantity);
  }

  const reEnabledIds: string[] = [];
  for (const [menuItemId, qty] of qtyByItem.entries()) {
    const item = await tx.menuItem.findUnique({
      where: { id: menuItemId },
      select: { id: true, stockQuantity: true, isAvailable: true, unavailableUntil: true },
    });
    if (!item || item.stockQuantity === null || item.stockQuantity === undefined) {
      continue;
    }

    const shouldReEnable = item.stockQuantity === 0 && !item.isAvailable && !item.unavailableUntil;
    await tx.menuItem.update({
      where: { id: menuItemId },
      data: {
        stockQuantity: { increment: qty },
        ...(shouldReEnable ? { isAvailable: true } : {}),
      },
    });
    if (shouldReEnable) {
      reEnabledIds.push(menuItemId);
    }
  }

  return reEnabledIds;
}
