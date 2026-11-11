import { Router } from "express";
import profileBranchRouter from "./branch/profile.branch.routes.js";
import menuBranchRouter from "./branch/menu.branch.routes.js";
import ordersBranchRouter from "./branch/orders.branch.routes.js";
import operationsBranchRouter from "./branch/operations.branch.routes.js";

const router = Router();

/**
 * Modular Branch API Router
 * Split from monolithic 3,529-line branch.routes.ts into domain-focused modules:
 * - profile.branch.routes.ts: Login, printers, profile, settings password, operational status, details, delivery zones, payment methods, working hours
 * - menu.branch.routes.ts: Menu, categories, items, bulk import/update, modifier groups & options, stock toggles
 * - orders.branch.routes.ts: Branch orders list, status updates, custom addon proposals, driver assignment, return PIN
 * - operations.branch.routes.ts: Customer CRM & blocking, drivers CRUD, support tickets, stats, flash deals, reviews
 */
router.use(profileBranchRouter);
router.use(menuBranchRouter);
router.use(ordersBranchRouter);
router.use(operationsBranchRouter);

export default router;
