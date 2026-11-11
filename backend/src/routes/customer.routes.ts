import { Router } from "express";
import { authenticateUser } from "../middleware/auth.js";
import publicCustomerRoutes from "./customer/public.customer.routes.js";
import groupCartCustomerRoutes from "./customer/groupCart.customer.routes.js";
import ordersCustomerRoutes from "./customer/orders.customer.routes.js";
import profileCustomerRoutes from "./customer/profile.customer.routes.js";

const router = Router();

// 1. المسارات العامة للعملاء (الفروع، المنيو، الكوبونات، عروض الفلاش، البانرات، ومعلومات التثبيت)
router.use(publicCustomerRoutes);

// 2. مسارات السلة التشاركية (سلة الشلة)
router.use(groupCartCustomerRoutes);

// 3. المسارات المحمية بتسجيل دخول العميل (الطلبات، عجلة الحظ، المحفظة، العناوين، والشكاوى)
router.use(authenticateUser);
router.use(ordersCustomerRoutes);
router.use(profileCustomerRoutes);

export default router;
