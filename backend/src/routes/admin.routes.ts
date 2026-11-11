import { Router } from "express";
import branchesAdminRouter from "./admin/branches.admin.routes.js";
import operationsAdminRouter from "./admin/operations.admin.routes.js";
import marketingAdminRouter from "./admin/marketing.admin.routes.js";
import systemAdminRouter from "./admin/system.admin.routes.js";

const router = Router();

/**
 * Modular SuperAdmin API Router
 * Split from monolithic 3,264-line admin.routes.ts into domain-focused modules:
 * - branches.admin.routes.ts: Admin login, branches CRUD, credentials, bulk menu import/reorder, payment methods, blocked customers
 * - operations.admin.routes.ts: Stats, campus orders, customer reviews, users & wallet management, drivers CRUD, financial reports & Excel export
 * - marketing.admin.routes.ts: Promotional banners, promo codes, flash deals
 * - system.admin.routes.ts: WhatsApp multi-account bot, loyalty settings, contact channels, WhatsApp alerts, sound, location, shift reports, factory reset, support tickets
 */
router.use(branchesAdminRouter);
router.use(operationsAdminRouter);
router.use(marketingAdminRouter);
router.use(systemAdminRouter);

export default router;
