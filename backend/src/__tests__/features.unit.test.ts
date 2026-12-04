import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  generateToken,
  verifyToken,
  revokeTokensForPrincipal,
  isTokenRevoked,
  authenticateUser,
} from "../middleware/auth.js";
import {
  isFlashDealCurrentlyActive,
  getDealStockInfo,
} from "../services/flashDeal.service.js";
import {
  parseBranchCoords,
  calcHaversineKm,
} from "../services/dispatch.service.js";
import { isPrivateOrReservedIp, validateSafeExternalUrl } from "../utils/safeFetch.js";
import {
  normalizePaymentProofMode,
  resolvePaymentProofMode,
} from "../services/paymentMode.helpers.js";
import {
  normalizeCustomerPromoPhone,
  sanitizeIncomingPromoCode,
  isPromoBoundToSpecificCustomer,
  doesCustomerMatchBoundPromo,
  isPromoValidForBranch,
  isBranchWithinWorkingHours,
  isFreeDeliveryTimeValid,
  computeBranchCrowdInfo,
  sanitizeZoneNameForMatch,
  isValidDeliveryZoneSelection,
  classifyIncomingOrderItem,
  CUSTOM_DELIVERY_ZONE_PREFIX,
  stripCustomDeliveryZonePrefix,
  formatCustomDeliveryZoneName,
  recalculateOrderTotalForDeliveryFee,
} from "../routes/customer/customer.helpers.js";
import prisma from "../prisma.js";
import {
  parseBranchVerificationSetting,
  resolveEffectiveCustomerVerification,
} from "../services/settings.service.js";
import {
  hasConnectedWhatsAppOtpSession,
  selectWhatsAppSessionForMessage,
  WhatsAppRoutingSession,
} from "../services/whatsapp.helpers.js";
import {
  normalizeStoreDisplayMode,
  validateCategoryParentAssignment,
  buildMarketCategoryTree,
} from "../services/menuHierarchy.helpers.js";

describe("1. Per-Branch Isolated Customer Auth & Session Security", () => {
  it("generates and verifies isolated JWT tokens per branch for the same phone number", () => {
    const phone = "01012345678";

    const tokenBranchA = generateToken({
      userId: "user-branch-a",
      phone,
      role: "CUSTOMER",
      branchId: "branch-a",
      scopeKey: "branch-a",
    });

    const tokenBranchB = generateToken({
      userId: "user-branch-b",
      phone,
      role: "CUSTOMER",
      branchId: "branch-b",
      scopeKey: "branch-b",
    });

    const decodedA = verifyToken(tokenBranchA);
    const decodedB = verifyToken(tokenBranchB);

    assert.equal(decodedA.userId, "user-branch-a");
    assert.equal(decodedA.branchId, "branch-a");
    assert.equal(decodedA.scopeKey, "branch-a");

    assert.equal(decodedB.userId, "user-branch-b");
    assert.equal(decodedB.branchId, "branch-b");
    assert.equal(decodedB.scopeKey, "branch-b");
    assert.notEqual(decodedA.userId, decodedB.userId);
  });

  it("revoking a customer's session in Branch A does not revoke their independent account in Branch B", async () => {
    const pastIatSeconds = Math.floor(Date.now() / 1000) - 5;

    await revokeTokensForPrincipal("user_isolated-user-a");

    assert.equal(await isTokenRevoked("user_isolated-user-a", pastIatSeconds), true);
    assert.equal(await isTokenRevoked("user_isolated-user-b", pastIatSeconds), false);
  });

  it("rejects missing or malformed authorization headers in authenticateUser middleware", async () => {
    const req: any = {
      headers: {},
    };
    let statusCode = 200;
    let nextCalled = false;
    const res: any = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json() {
        return this;
      },
    };

    await authenticateUser(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(statusCode, 401);
  });
});

describe("2. Flash Deals Scheduling & Stock Management", () => {
  it("correctly evaluates active and expired one-time flash deals", () => {
    const now = new Date("2026-11-10T12:00:00Z");

    const activeDeal = {
      isActive: true,
      isRecurring: false,
      startsAt: "2026-11-10T10:00:00Z",
      expiresAt: "2026-11-10T15:00:00Z",
    };
    const expiredDeal = {
      isActive: true,
      isRecurring: false,
      startsAt: "2026-11-10T08:00:00Z",
      expiresAt: "2026-11-10T11:00:00Z",
    };
    const disabledDeal = {
      isActive: false,
      isRecurring: false,
      startsAt: "2026-11-10T10:00:00Z",
      expiresAt: "2026-11-10T15:00:00Z",
    };

    assert.equal(isFlashDealCurrentlyActive(activeDeal, now), true);
    assert.equal(isFlashDealCurrentlyActive(expiredDeal, now), false);
    assert.equal(isFlashDealCurrentlyActive(disabledDeal, now), false);
  });

  it("calculates limited and unlimited flash deal stock accurately", () => {
    const unlimited = getDealStockInfo({ isUnlimited: true, maxQuantity: 0, soldQuantity: 25 });
    assert.equal(unlimited.isUnlimited, true);
    assert.equal(unlimited.isStockAvailable, true);

    const availableLimited = getDealStockInfo({ isUnlimited: false, maxQuantity: 20, soldQuantity: 12 });
    assert.equal(availableLimited.isUnlimited, false);
    assert.equal(availableLimited.isStockAvailable, true);
    assert.equal(availableLimited.remainingQuantity, 8);

    const soldOut = getDealStockInfo({ isUnlimited: false, maxQuantity: 10, soldQuantity: 10 });
    assert.equal(soldOut.isStockAvailable, false);
    assert.equal(soldOut.remainingQuantity, 0);
  });
});

describe("3. Spin-The-Wheel Pointer Alignment & Promo Discount Calculation", () => {
  function computeTargetWheelRotation(currentRotation: number, winningIndex: number, totalSlices: number): number {
    const segmentAngle = 360 / totalSlices;
    const targetSliceCenter = winningIndex * segmentAngle + segmentAngle / 2;
    const desiredFinalAngleMod360 = (360 - targetSliceCenter + 360) % 360;
    const currentMod360 = ((currentRotation % 360) + 360) % 360;
    const deltaAngle = (desiredFinalAngleMod360 - currentMod360 + 360) % 360;
    return currentRotation + 360 * 6 + deltaAngle;
  }

  it("aligns the top pointer (0 deg) with the exact center of the winning slice for any slice count", () => {
    for (const totalSlices of [4, 6, 8]) {
      const segmentAngle = 360 / totalSlices;
      let rotation = 0;
      for (let winningIndex = 0; winningIndex < totalSlices; winningIndex++) {
        rotation = computeTargetWheelRotation(rotation, winningIndex, totalSlices);
        // Slice center after rotating wheel clockwise by `rotation`:
        const sliceCenterAtTop = (winningIndex * segmentAngle + segmentAngle / 2 + rotation) % 360;
        assert.ok(
          Math.abs(sliceCenterAtTop) < 1e-6 || Math.abs(sliceCenterAtTop - 360) < 1e-6,
          `Expected slice ${winningIndex}/${totalSlices} center to land at 0 deg, got ${sliceCenterAtTop}`
        );
      }
    }
  });

  it("calculates promo discounts accurately for PERCENT, FIXED, and FREE_DELIVERY", () => {
    function calcPromoDiscount(
      subtotal: number,
      deliveryFee: number,
      promo: { discountType: string; value: number; minOrder?: number }
    ): number {
      if (promo.minOrder && subtotal < promo.minOrder) return 0;
      if (promo.discountType === "FREE_DELIVERY") return deliveryFee;
      if (promo.discountType === "PERCENT" || promo.discountType === "PERCENTAGE") {
        return Math.round((subtotal * promo.value) / 100);
      }
      return Math.min(subtotal, promo.value);
    }

    // 1. FREE_DELIVERY should only discount the delivery fee (75 EGP), not 100% of food subtotal (300 EGP)
    assert.equal(
      calcPromoDiscount(300, 75, { discountType: "FREE_DELIVERY", value: 75 }),
      75
    );
    // 2. PERCENT discount (15% of 200 = 30)
    assert.equal(
      calcPromoDiscount(200, 50, { discountType: "PERCENT", value: 15 }),
      30
    );
    // 3. FIXED discount capped at subtotal
    assert.equal(
      calcPromoDiscount(110, 75, { discountType: "FIXED", value: 15 }),
      15
    );
    assert.equal(
      calcPromoDiscount(40, 20, { discountType: "FIXED", value: 100 }),
      40
    );
  });
});

describe("4. Branch Cashback & Loyalty Points Calculation", () => {
  function calculateOrderPoints(
    subtotal: number,
    branch: { cashbackEnabled?: boolean | null; cashbackPercentage?: number | null },
    globalLoyalty: { enabled: boolean; pointsPerPound: number }
  ): number {
    if (!globalLoyalty.enabled) return 0;
    if (branch && branch.cashbackEnabled && (branch.cashbackPercentage ?? 0) > 0) {
      return Math.max(0, Math.floor(subtotal * ((branch.cashbackPercentage ?? 0) / 100)));
    }
    if (!branch || (branch.cashbackEnabled === undefined && branch.cashbackEnabled === null)) {
      return Math.max(0, Math.floor(subtotal * globalLoyalty.pointsPerPound));
    }
    return 0;
  }

  it("awards branch-specific cashback percentage when enabled on branch", () => {
    const pts = calculateOrderPoints(
      110,
      { cashbackEnabled: true, cashbackPercentage: 10 },
      { enabled: true, pointsPerPound: 0.05 }
    );
    assert.equal(pts, 11);
  });

  it("awards 0 points when branch explicitly disables cashback", () => {
    const pts = calculateOrderPoints(
      250,
      { cashbackEnabled: false, cashbackPercentage: 10 },
      { enabled: true, pointsPerPound: 0.1 }
    );
    assert.equal(pts, 0);
  });

  it("awards 0 points when global loyalty system is disabled even if branch cashback is enabled", () => {
    const pts = calculateOrderPoints(
      300,
      { cashbackEnabled: true, cashbackPercentage: 15 },
      { enabled: false, pointsPerPound: 0.1 }
    );
    assert.equal(pts, 0);
  });
});

describe("5. Smart Driver Dispatch & Geolocation Math", () => {
  it("parses branch coordinates from explicit fields or GPS address string", () => {
    const fromFields = parseBranchCoords({ latitude: 30.0444, longitude: 31.2357 });
    assert.deepEqual(fromFields, { lat: 30.0444, lng: 31.2357 });

    const fromAddress = parseBranchCoords({ address: "شارع الجامعة [GPS: 30.0277, 31.2105]" });
    assert.deepEqual(fromAddress, { lat: 30.0277, lng: 31.2105 });
  });

  it("calculates Haversine distance in kilometers accurately", () => {
    const zeroDist = calcHaversineKm({ lat: 30.0277, lng: 31.2105 }, { lat: 30.0277, lng: 31.2105 });
    assert.equal(zeroDist, 0);

    const dist = calcHaversineKm({ lat: 30.0277, lng: 31.2105 }, { lat: 30.0444, lng: 31.2357 });
    assert.ok(dist > 2.5 && dist < 3.5, `Expected ~3km distance, got ${dist}`);
  });
});

describe("6. SSRF & Network Security Protections", () => {
  it("blocks private, loopback, link-local, and IPv4-mapped IPv6 addresses", () => {
    assert.equal(isPrivateOrReservedIp("127.0.0.1"), true);
    assert.equal(isPrivateOrReservedIp("10.0.0.1"), true);
    assert.equal(isPrivateOrReservedIp("192.168.1.50"), true);
    assert.equal(isPrivateOrReservedIp("172.16.5.4"), true);
    assert.equal(isPrivateOrReservedIp("169.254.169.254"), true);
    assert.equal(isPrivateOrReservedIp("::1"), true);
    assert.equal(isPrivateOrReservedIp("::ffff:127.0.0.1"), true);
    assert.equal(isPrivateOrReservedIp("8.8.8.8"), false);
    assert.equal(isPrivateOrReservedIp("1.1.1.1"), false);
  });

  it("rejects unsafe localhost or internal URLs in validateSafeExternalUrl", async () => {
    assert.equal(await validateSafeExternalUrl("http://localhost:5000/api/health"), null);
    assert.equal(await validateSafeExternalUrl("http://127.0.0.1:5000/"), null);
    assert.equal(await validateSafeExternalUrl("http://169.254.169.254/latest/meta-data/"), null);
    assert.equal(await validateSafeExternalUrl("ftp://8.8.8.8/image.png"), null);
  });
});

describe("7. Modular Customer Route Helpers (Promo Validation, Working Hours, Free Delivery & Crowd Radar)", () => {
  it("normalizes Egyptian phone numbers and sanitizes promo code strings", () => {
    assert.equal(normalizeCustomerPromoPhone("+201012345678"), "01012345678");
    assert.equal(normalizeCustomerPromoPhone("00201012345678"), "01012345678");
    assert.equal(normalizeCustomerPromoPhone("010-1234-5678"), "01012345678");

    assert.equal(sanitizeIncomingPromoCode("  unifood10 "), "UNIFOOD10");
    assert.equal(sanitizeIncomingPromoCode("null"), "");
    assert.equal(sanitizeIncomingPromoCode("undefined"), "");
    assert.equal(sanitizeIncomingPromoCode(null), "");
  });

  it("enforces customer-bound and branch-scoped promo rules accurately", () => {
    const publicPromo = { code: "WELCOME10" };
    assert.equal(isPromoBoundToSpecificCustomer(publicPromo), false);
    assert.equal(doesCustomerMatchBoundPromo(publicPromo, null), true);

    const boundPromo = { code: "VIP50", assignedUserPhone: "+201099887766" };
    assert.equal(isPromoBoundToSpecificCustomer(boundPromo), true);
    assert.equal(doesCustomerMatchBoundPromo(boundPromo, { id: "u1", phone: "01099887766" }), true);
    assert.equal(doesCustomerMatchBoundPromo(boundPromo, { id: "u2", phone: "01011223344" }), false);

    const branchScopedPromo = {
      code: "BRANCH_ONLY",
      applicableBranchIds: JSON.stringify(["branch-1", "kfc-zayed"]),
    };
    assert.equal(isPromoValidForBranch(branchScopedPromo, "branch-1", null), true);
    assert.equal(isPromoValidForBranch(branchScopedPromo, "other-id", "kfc-zayed"), true);
    assert.equal(isPromoValidForBranch(branchScopedPromo, "branch-2", "other-slug"), false);
  });

  it("evaluates branch working hours including overnight shifts and free delivery windows", () => {
    // 14:00 Cairo time (12:00 UTC)
    const middayUtc = new Date("2026-11-11T12:00:00Z");
    assert.equal(isBranchWithinWorkingHours("09:00", "23:00", middayUtc, "يومياً"), true);
    assert.equal(isBranchWithinWorkingHours("16:00", "23:00", middayUtc, "يومياً"), false);

    // Overnight shift: 18:00 to 03:00 at 01:30 Cairo time (23:30 UTC previous day)
    const lateNightUtc = new Date("2026-11-10T23:30:00Z");
    assert.equal(isBranchWithinWorkingHours("18:00", "03:00", lateNightUtc, "يومياً"), true);

    assert.equal(isFreeDeliveryTimeValid(null, "10:00", "18:00", middayUtc), true);
    assert.equal(isFreeDeliveryTimeValid(null, "18:00", "22:00", middayUtc), false);
  });

  it("computes kitchen crowd radar levels from active order counts", () => {
    assert.equal(computeBranchCrowdInfo(1).crowdLevel, "LOW");
    assert.equal(computeBranchCrowdInfo(4).crowdLevel, "MEDIUM");
    assert.equal(computeBranchCrowdInfo(7).crowdLevel, "HIGH");
  });
});

describe("8. Customer Verification Policy & Store WhatsApp Isolation", () => {
  it("parses tri-state per-store verification settings consistently", () => {
    assert.equal(parseBranchVerificationSetting(true), true);
    assert.equal(parseBranchVerificationSetting("true"), true);
    assert.equal(parseBranchVerificationSetting("ENABLED"), true);

    assert.equal(parseBranchVerificationSetting(false), false);
    assert.equal(parseBranchVerificationSetting("false"), false);
    assert.equal(parseBranchVerificationSetting("DISABLED"), false);

    assert.equal(parseBranchVerificationSetting(null), null);
    assert.equal(parseBranchVerificationSetting(undefined), null);
    assert.equal(parseBranchVerificationSetting(""), null);
    assert.equal(parseBranchVerificationSetting("INHERIT"), null);
  });

  it("resolves effective signup verification across global setting and independent store overrides", async () => {
    const origSystemFindUnique = (prisma.systemSetting as any).findUnique;
    const origBranchFindUnique = (prisma.branch as any).findUnique;

    let globalEnabled = false;
    const branchOverrides: Record<string, boolean | null> = {
      "branch-enabled": true,
      "branch-disabled": false,
      "branch-inherit": null,
    };

    (prisma.systemSetting as any).findUnique = async () => ({
      key: "customer_verification_settings",
      value: JSON.stringify({ requireVerificationOnSignup: globalEnabled }),
    });
    (prisma.branch as any).findUnique = async (args: any) => {
      const id = args?.where?.id;
      if (!(id in branchOverrides)) return null;
      return { requireCustomerVerification: branchOverrides[id] };
    };

    try {
      // Global OFF + branch overrides
      assert.equal((await resolveEffectiveCustomerVerification(null)).effectiveRequired, false);
      assert.equal((await resolveEffectiveCustomerVerification("branch-inherit")).effectiveRequired, false);
      assert.equal((await resolveEffectiveCustomerVerification("branch-enabled")).effectiveRequired, true);
      assert.equal((await resolveEffectiveCustomerVerification("branch-disabled")).effectiveRequired, false);

      // Global ON + branch overrides
      globalEnabled = true;
      assert.equal((await resolveEffectiveCustomerVerification(null)).effectiveRequired, true);
      assert.equal((await resolveEffectiveCustomerVerification("branch-inherit")).effectiveRequired, true);
      assert.equal((await resolveEffectiveCustomerVerification("branch-disabled")).effectiveRequired, false);
      assert.equal((await resolveEffectiveCustomerVerification("branch-enabled")).effectiveRequired, true);
    } finally {
      (prisma.systemSetting as any).findUnique = origSystemFindUnique;
      (prisma.branch as any).findUnique = origBranchFindUnique;
    }
  });

  it("enforces strict WhatsApp session isolation between stores and platform", () => {
    const sessionsMap = new Map<string, WhatsAppRoutingSession>();

    const makeSession = (overrides: {
      id: string;
      branchId: string | null;
      isDefault?: boolean;
      isActive?: boolean;
      sendOtp?: boolean;
      sendCustomerOrders?: boolean;
      isConnected?: boolean;
    }): WhatsAppRoutingSession => ({
      account: {
        id: overrides.id,
        name: overrides.id,
        branchId: overrides.branchId,
        isDefault: overrides.isDefault ?? false,
        isActive: overrides.isActive ?? true,
        sendOtp: overrides.sendOtp ?? true,
        sendAdminAlerts: false,
        sendCustomerOrders: overrides.sendCustomerOrders ?? true,
      },
      isConnected: overrides.isConnected ?? true,
    });

    // Only Store A is connected — platform and Store B have no connected WhatsApp
    sessionsMap.set(
      "store-a-wa",
      makeSession({ id: "store-a-wa", branchId: "store-a", sendOtp: true, sendCustomerOrders: true })
    );

    // Store A uses its own WhatsApp
    assert.equal(hasConnectedWhatsAppOtpSession(sessionsMap.values(), "store-a"), true);
    assert.equal(
      selectWhatsAppSessionForMessage(sessionsMap, { type: "OTP", branchId: "store-a" })?.account.id,
      "store-a-wa"
    );

    // Global platform signup and Store B MUST NOT leak/use Store A's WhatsApp
    assert.equal(hasConnectedWhatsAppOtpSession(sessionsMap.values(), null), false);
    assert.equal(selectWhatsAppSessionForMessage(sessionsMap, { type: "OTP" }), null);
    assert.equal(hasConnectedWhatsAppOtpSession(sessionsMap.values(), "store-b"), false);
    assert.equal(selectWhatsAppSessionForMessage(sessionsMap, { type: "OTP", branchId: "store-b" }), null);

    // Add a global platform WhatsApp — Store B falls back to platform, while Store A keeps its own
    sessionsMap.set(
      "platform-wa",
      makeSession({ id: "platform-wa", branchId: null, isDefault: true, sendOtp: true })
    );
    assert.equal(hasConnectedWhatsAppOtpSession(sessionsMap.values(), null), true);
    assert.equal(
      selectWhatsAppSessionForMessage(sessionsMap, { type: "OTP", branchId: "store-b" })?.account.id,
      "platform-wa"
    );
    assert.equal(
      selectWhatsAppSessionForMessage(sessionsMap, { type: "OTP", branchId: "store-a" })?.account.id,
      "store-a-wa"
    );

    // Store C disables sendOtp on its own WhatsApp -> OTP falls back to platform, ORDER still uses Store C
    sessionsMap.set(
      "store-c-wa",
      makeSession({ id: "store-c-wa", branchId: "store-c", sendOtp: false, sendCustomerOrders: true })
    );
    assert.equal(
      selectWhatsAppSessionForMessage(sessionsMap, { type: "OTP", branchId: "store-c" })?.account.id,
      "platform-wa"
    );
    assert.equal(
      selectWhatsAppSessionForMessage(sessionsMap, { type: "ORDER", branchId: "store-c" })?.account.id,
      "store-c-wa"
    );
  });
});

describe("9. Store Display Mode & Market Category Hierarchy", () => {
  it("normalizes store display modes between RESTAURANT and MARKET safely", () => {
    assert.equal(normalizeStoreDisplayMode("MARKET"), "MARKET");
    assert.equal(normalizeStoreDisplayMode(" market "), "MARKET");
    assert.equal(normalizeStoreDisplayMode("RESTAURANT"), "RESTAURANT");
    assert.equal(normalizeStoreDisplayMode(null), "RESTAURANT");
    assert.equal(normalizeStoreDisplayMode(undefined), "RESTAURANT");
    assert.equal(normalizeStoreDisplayMode("CAFE"), "RESTAURANT");
  });

  it("enforces two-level category parent assignment rules", () => {
    const existingCats = [
      { id: "cat-main-1", parentId: null },
      { id: "cat-main-2", parentId: null },
      { id: "cat-sub-1", parentId: "cat-main-1" },
    ];

    // Valid main category (no parent) and valid child under main category
    assert.deepEqual(validateCategoryParentAssignment(null, null, existingCats), {
      valid: true,
      normalizedParentId: null,
    });
    assert.deepEqual(validateCategoryParentAssignment("cat-new", "cat-main-2", existingCats), {
      valid: true,
      normalizedParentId: "cat-main-2",
    });

    // Reject self-parenting
    assert.equal(validateCategoryParentAssignment("cat-main-2", "cat-main-2", existingCats).valid, false);

    // Reject foreign branch parent
    assert.equal(validateCategoryParentAssignment("cat-new", "other-branch-cat", existingCats).valid, false);

    // Reject 3rd-level nesting (parent is already a subcategory)
    assert.equal(validateCategoryParentAssignment("cat-new", "cat-sub-1", existingCats).valid, false);

    // Reject demoting a main category that already has children
    assert.equal(validateCategoryParentAssignment("cat-main-1", "cat-main-2", existingCats).valid, false);
  });

  it("builds a two-level supermarket category tree with counts and fallback cover images", () => {
    const rawCats = [
      {
        id: "main-dairy",
        name: "ألبان وأجبان",
        parentId: null,
        imageUrl: null,
        isAvailable: true,
        items: [],
      },
      {
        id: "sub-cheese",
        name: "أجبان",
        parentId: "main-dairy",
        imageUrl: "/uploads/cheese-card.jpg",
        isAvailable: true,
        items: [
          { id: "p1", name: "جبنة بيضاء", imageUrl: "/uploads/white-cheese.jpg" },
          { id: "p2", name: "جبنة شيدر", imageUrl: null },
        ],
      },
      {
        id: "sub-milk",
        name: "حليب وزبادي",
        parentId: "main-dairy",
        imageUrl: null,
        isAvailable: true,
        items: [{ id: "p3", name: "لبن كامل الدسم", imageUrl: "/uploads/milk.jpg" }],
      },
      {
        id: "main-empty",
        name: "قسم فارغ",
        parentId: null,
        imageUrl: null,
        isAvailable: true,
        items: [],
      },
      {
        id: "orphan-sub",
        name: "مستلزمات متفرقة",
        parentId: "non-existent-parent",
        imageUrl: "/uploads/misc.jpg",
        isAvailable: true,
        items: [{ id: "p4", name: "مناديل", imageUrl: null }],
      },
    ];

    const tree = buildMarketCategoryTree(rawCats);
    assert.equal(tree.length, 2);

    const dairy = tree[0];
    assert.equal(dairy.id, "main-dairy");
    assert.equal(dairy.totalItemsCount, 3);
    assert.equal(dairy.subCategories.length, 2);
    assert.equal(dairy.coverImage, "/uploads/cheese-card.jpg");

    const orphanAsMain = tree[1];
    assert.equal(orphanAsMain.id, "orphan-sub");
    assert.equal(orphanAsMain.totalItemsCount, 1);
  });
});

describe("11. Order Reorder Safety & Delivery Zone Selection Validation", () => {
  it("classifies valid menu items, skippable custom addon items, and invalid items", () => {
    assert.equal(classifyIncomingOrderItem({ menuItemId: "item-123", quantity: 2 }), "VALID");
    assert.equal(
      classifyIncomingOrderItem({
        menuItemId: null,
        notes: "إضافة خاصة معتمدة من العميل (جبنة إضافية)",
      }),
      "SKIP_CUSTOM_ADDON"
    );
    assert.equal(classifyIncomingOrderItem({ menuItemId: null, notes: "" }), "INVALID");
    assert.equal(classifyIncomingOrderItem(null), "INVALID");
  });

  it("strips [GEO:...] metadata and enforces explicit delivery zone selection", () => {
    const zones = [
      { name: "مدينة نصر [GEO:30.05,31.33,5]", fee: 20 },
      { name: "المعادي", fee: 25 },
    ];

    assert.equal(sanitizeZoneNameForMatch("مدينة نصر [GEO:30.05,31.33,5]"), "مدينة نصر");

    assert.equal(isValidDeliveryZoneSelection("", zones).valid, false);
    assert.equal(isValidDeliveryZoneSelection("يرجى اختيار المنطقة", zones).valid, false);
    assert.equal(isValidDeliveryZoneSelection("⚠️ -- برجاء اختيار المنطقة * --", zones).valid, false);
    assert.equal(isValidDeliveryZoneSelection("منطقة غير موجودة", zones).valid, false);

    const matchedClean = isValidDeliveryZoneSelection("مدينة نصر", zones);
    assert.equal(matchedClean.valid, true);
    assert.equal(matchedClean.matchedZone?.fee, 20);

    const matchedExact = isValidDeliveryZoneSelection("المعادي", zones);
    assert.equal(matchedExact.valid, true);
    assert.equal(matchedExact.matchedZone?.fee, 25);
  });

  it("formats custom unlisted zone names safely and recalculates order totals when branch sets fee", () => {
    assert.equal(formatCustomDeliveryZoneName(""), null);
    assert.equal(formatCustomDeliveryZoneName("أ"), null);
    assert.equal(formatCustomDeliveryZoneName("يرجى اختيار المنطقة"), null);
    assert.equal(
      formatCustomDeliveryZoneName("الحي الثامن - التجمع"),
      `${CUSTOM_DELIVERY_ZONE_PREFIX}الحي الثامن - التجمع`
    );
    assert.equal(
      stripCustomDeliveryZonePrefix(`${CUSTOM_DELIVERY_ZONE_PREFIX}الحي الثامن [GEO:30,31,3]`),
      "الحي الثامن"
    );

    const standardRecalc = recalculateOrderTotalForDeliveryFee(
      { subtotal: 120, discount: 20, walletDiscount: 10, isFreeDeliveryPromo: false },
      25
    );
    assert.deepEqual(standardRecalc, { deliveryFee: 25, discount: 20, total: 115 });

    const freeDelivRecalc = recalculateOrderTotalForDeliveryFee(
      { subtotal: 120, discount: 0, walletDiscount: 0, isFreeDeliveryPromo: true },
      30
    );
    assert.deepEqual(freeDelivRecalc, { deliveryFee: 30, discount: 30, total: 120 });
  });
});

describe("12. Electronic Payment Proof Mode Helpers", () => {
  it("normalizes 3-state payment proof modes and preserves legacy boolean fallback", () => {
    assert.equal(normalizePaymentProofMode("BEFORE_ORDER", false), "BEFORE_ORDER");
    assert.equal(normalizePaymentProofMode("after_order", true), "AFTER_ORDER");
    assert.equal(normalizePaymentProofMode("WITH_DRIVER", true), "WITH_DRIVER");
    assert.equal(normalizePaymentProofMode(undefined, false), "WITH_DRIVER");
    assert.equal(normalizePaymentProofMode(undefined, true), "BEFORE_ORDER");
    assert.equal(normalizePaymentProofMode("UNKNOWN_VALUE", false), "WITH_DRIVER");
  });

  it("resolves effective branch payment proof mode from paymentConfig records", () => {
    assert.equal(resolvePaymentProofMode(null), "BEFORE_ORDER");
    assert.equal(
      resolvePaymentProofMode({ paymentProofMode: "AFTER_ORDER", requirePaymentProof: false }),
      "AFTER_ORDER"
    );
    assert.equal(
      resolvePaymentProofMode({ paymentProofMode: null, requirePaymentProof: false }),
      "WITH_DRIVER"
    );
    assert.equal(
      resolvePaymentProofMode({ paymentProofMode: null, requirePaymentProof: true }),
      "BEFORE_ORDER"
    );
  });
});
