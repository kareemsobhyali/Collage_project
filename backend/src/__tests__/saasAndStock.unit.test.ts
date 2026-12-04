import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeSubscriptionPlan,
  normalizeCommissionRate,
  computeSubscriptionStatus,
  shouldSendExpiryReminder,
  shouldAutoSuspendBranch,
  computeCommissionAmount,
  calculateRenewedExpiry,
} from "../services/subscription.helpers.js";
import {
  normalizeStockQuantity,
  recalculateModifiedOrderTotals,
} from "../services/orderModify.helpers.js";
import { parsePaginationParams } from "../utils/pagination.helpers.js";

describe("13. SaaS Store Subscription Helpers", () => {
  const now = new Date("2026-05-10T12:00:00.000Z");

  it("normalizes subscription plans and commission rates safely", () => {
    assert.equal(normalizeSubscriptionPlan("monthly"), "MONTHLY");
    assert.equal(normalizeSubscriptionPlan("invalid"), "FREE");
    assert.equal(normalizeCommissionRate(-5), 0);
    assert.equal(normalizeCommissionRate(12.5), 12.5);
    assert.equal(normalizeCommissionRate(150), 100);
  });

  it("computes UNLIMITED, ACTIVE, EXPIRING_SOON (<=3d), and EXPIRED statuses", () => {
    assert.equal(computeSubscriptionStatus({}, now).status, "UNLIMITED");

    const active = computeSubscriptionStatus(
      { subscriptionExpiresAt: new Date("2026-05-20T12:00:00.000Z") },
      now
    );
    assert.equal(active.status, "ACTIVE");
    assert.equal(active.daysRemaining, 10);
    assert.equal(active.isExpiringSoon, false);
    assert.equal(active.isExpired, false);

    const soon = computeSubscriptionStatus(
      { subscriptionExpiresAt: new Date("2026-05-12T12:00:00.000Z") },
      now
    );
    assert.equal(soon.status, "EXPIRING_SOON");
    assert.equal(soon.daysRemaining, 2);
    assert.equal(soon.isExpiringSoon, true);
    assert.equal(soon.isExpired, false);

    const expired = computeSubscriptionStatus(
      { subscriptionExpiresAt: new Date("2026-05-09T12:00:00.000Z") },
      now
    );
    assert.equal(expired.status, "EXPIRED");
    assert.equal(expired.daysRemaining, 0);
    assert.equal(expired.isExpired, true);
  });

  it("controls 3-day WhatsApp reminder deduplication and cycle reset", () => {
    const expiresIn2Days = new Date("2026-05-12T12:00:00.000Z");

    assert.equal(
      shouldSendExpiryReminder({ isActive: true, subscriptionExpiresAt: expiresIn2Days }, now),
      true
    );
    assert.equal(
      shouldSendExpiryReminder(
        {
          isActive: true,
          subscriptionExpiresAt: expiresIn2Days,
          subscriptionReminderSentAt: new Date("2026-05-10T08:00:00.000Z"),
        },
        now
      ),
      false
    );
    assert.equal(
      shouldSendExpiryReminder(
        {
          isActive: true,
          subscriptionExpiresAt: expiresIn2Days,
          subscriptionReminderSentAt: new Date("2026-04-08T08:00:00.000Z"),
        },
        now
      ),
      true
    );
    assert.equal(
      shouldSendExpiryReminder({ isActive: false, subscriptionExpiresAt: expiresIn2Days }, now),
      false
    );
  });

  it("triggers auto-suspend only for active expired branches with autoSuspend enabled", () => {
    const expiredAt = new Date("2026-05-09T12:00:00.000Z");
    assert.equal(
      shouldAutoSuspendBranch({ isActive: true, subscriptionAutoSuspend: true, subscriptionExpiresAt: expiredAt }, now),
      true
    );
    assert.equal(
      shouldAutoSuspendBranch({ isActive: true, subscriptionAutoSuspend: false, subscriptionExpiresAt: expiredAt }, now),
      false
    );
    assert.equal(
      shouldAutoSuspendBranch({ isActive: false, subscriptionAutoSuspend: true, subscriptionExpiresAt: expiredAt }, now),
      false
    );
  });

  it("extends active subscriptions from current expiry and expired ones from now", () => {
    const future = new Date("2026-05-20T12:00:00.000Z");
    const past = new Date("2026-05-01T12:00:00.000Z");

    const fromFuture = calculateRenewedExpiry(future, 30, now);
    assert.equal(fromFuture.toISOString(), "2026-06-19T12:00:00.000Z");

    const fromPast = calculateRenewedExpiry(past, 30, now);
    assert.equal(fromPast.toISOString(), "2026-06-09T12:00:00.000Z");

    assert.equal(computeCommissionAmount(250, 10), 25);
    assert.equal(computeCommissionAmount(199, 7.5), 14.93);
  });
});

describe("14. Supermarket Stock & Cashier Order Modification Helpers", () => {
  it("normalizes stockQuantity cleanly for unlimited vs tracked items", () => {
    assert.equal(normalizeStockQuantity(null), null);
    assert.equal(normalizeStockQuantity(undefined), null);
    assert.equal(normalizeStockQuantity(""), null);
    assert.equal(normalizeStockQuantity(0), 0);
    assert.equal(normalizeStockQuantity("15"), 15);
    assert.equal(normalizeStockQuantity(-3), 0);
  });

  it("recalculates totals with PERCENT/FIXED/FREE_DELIVERY promos and minOrder dropoff", () => {
    const percentRes = recalculateModifiedOrderTotals({
      items: [{ unitPrice: 100, quantity: 2 }],
      deliveryFee: 20,
      promo: { discountType: "PERCENT", value: 10, minOrder: 100 },
      existingWalletDiscount: 0,
    });
    assert.deepEqual(percentRes, {
      subtotal: 200,
      discount: 20,
      walletDiscount: 0,
      walletRefundAmount: 0,
      total: 200,
    });

    const minOrderDropped = recalculateModifiedOrderTotals({
      items: [{ unitPrice: 50, quantity: 1 }],
      deliveryFee: 20,
      promo: { discountType: "FIXED", value: 25, minOrder: 100 },
      existingWalletDiscount: 0,
    });
    assert.equal(minOrderDropped.discount, 0);
    assert.equal(minOrderDropped.total, 70);

    const freeDelivery = recalculateModifiedOrderTotals({
      items: [{ unitPrice: 80, quantity: 1 }],
      deliveryFee: 15,
      promo: { discountType: "FREE_DELIVERY", value: 15, minOrder: 50 },
      existingWalletDiscount: 0,
    });
    assert.equal(freeDelivery.discount, 15);
    assert.equal(freeDelivery.total, 80);
  });

  it("refunds excess wallet discount when modified order total drops below paid wallet balance", () => {
    const res = recalculateModifiedOrderTotals({
      items: [{ unitPrice: 40, quantity: 1 }],
      deliveryFee: 10,
      promo: null,
      existingDiscount: 0,
      existingWalletDiscount: 80,
    });
    assert.equal(res.subtotal, 40);
    assert.equal(res.walletDiscount, 50);
    assert.equal(res.walletRefundAmount, 30);
    assert.equal(res.total, 0);
  });
});

describe("15. Backwards-Compatible Pagination Helper", () => {
  it("disables pagination when page is omitted and clamps limit when provided", () => {
    const unpaginated = parsePaginationParams({});
    assert.equal(unpaginated.paginated, false);

    const paginated = parsePaginationParams({ page: "2", limit: "500", search: "  كباب  " });
    assert.equal(paginated.paginated, true);
    assert.equal(paginated.page, 2);
    assert.equal(paginated.limit, 200);
    assert.equal(paginated.skip, 200);
    assert.equal(paginated.search, "كباب");
  });
});
