import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import prisma from "../prisma.js";
import { generateToken, authenticateUser, AuthRequest, revokeTokensForPrincipal } from "../middleware/auth.js";
import { getTrustedAppBaseUrl } from "../utils/safeFetch.js";

const router = Router();
const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;

// نظام تتبع المحاولات الخاطئة لأكواد OTP لمنع هجمات التخمين والقوة الغاشمة (Brute-Force & PIN Spraying Defense)
interface OtpAttemptState {
  count: number;
  lockedUntil: number;
}
const failedOtpAttempts = new Map<string, OtpAttemptState>();

function checkOtpAttemptLock(key: string): { locked: boolean; retryAfterSeconds: number } {
  const entry = failedOtpAttempts.get(key);
  if (!entry) return { locked: false, retryAfterSeconds: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return { locked: true, retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

function recordOtpFailure(key: string, maxAttempts = 5): { locked: boolean; remaining: number } {
  const now = Date.now();
  const entry = failedOtpAttempts.get(key) || { count: 0, lockedUntil: 0 };
  if (entry.lockedUntil > now) {
    return { locked: true, remaining: 0 };
  }
  entry.count += 1;
  if (entry.count >= maxAttempts) {
    entry.lockedUntil = now + 15 * 60 * 1000; // حظر مؤقت لمدة 15 دقيقة
    failedOtpAttempts.set(key, entry);
    return { locked: true, remaining: 0 };
  }
  failedOtpAttempts.set(key, entry);
  return { locked: false, remaining: maxAttempts - entry.count };
}

function clearOtpFailures(key: string) {
  failedOtpAttempts.delete(key);
}

interface CustomerAuthScope {
  branchId: string | null;
  scopeKey: string;
  branchName: string | null;
  branchSlug: string | null;
}

/**
 * تحديد نطاق الفرع لحساب العميل (معزول لكل فرع على حدة أو عام للمنصة)
 */
async function resolveCustomerAuthScope(req: Request): Promise<CustomerAuthScope> {
  const rawBranch = (req.body?.branchId || req.body?.branchSlug || req.headers["x-branch-id"] || "").toString().trim();
  if (!rawBranch || rawBranch.toUpperCase() === "GLOBAL") {
    return { branchId: null, scopeKey: "GLOBAL", branchName: null, branchSlug: null };
  }

  const branch = await prisma.branch.findFirst({
    where: {
      OR: [
        { id: rawBranch },
        { slug: { equals: rawBranch, mode: "insensitive" } },
      ],
    },
    select: { id: true, name: true, slug: true, isActive: true },
  });

  if (!branch) {
    const err: any = new Error("المطعم أو الفرع المحدد غير موجود");
    err.status = 404;
    throw err;
  }

  if (!branch.isActive) {
    const err: any = new Error("عذراً، هذا المطعم غير متاح أو موقوف حالياً");
    err.status = 403;
    throw err;
  }

  return {
    branchId: branch.id,
    scopeKey: branch.id,
    branchName: branch.name,
    branchSlug: branch.slug || branch.id,
  };
}

function buildMagicVerifyUrl(baseUrl: string, magicToken: string, branchSlug?: string | null): string {
  if (branchSlug) {
    return `${baseUrl}/${encodeURIComponent(branchSlug)}?verifyToken=${magicToken}`;
  }
  return `${baseUrl}/?verifyToken=${magicToken}`;
}

/**
 * دالة موحدة لإرسال كود التفعيل عبر الواتساب حصرياً
 * في حال كان الواتساب غير متصل أو واجه تعذراً، يتم تفعيل الحساب تلقائياً فوراً (Auto-Verify)
 * لتفادي تعليق العميل أو منعه من إتمام طلبه
 */
async function dispatchVerificationOtp(
  phone: string,
  code: string,
  magicLink: string,
  name?: string,
  _preferredChannel?: string,
  scope?: CustomerAuthScope
): Promise<{ channel: "WHATSAPP"; message: string; autoVerified?: boolean }> {
  const { whatsappService } = await import("../services/whatsapp.service.js");

  let isWaOnline = false;
  try {
    isWaOnline = whatsappService.hasConnectedOtpSession(scope?.branchId);
  } catch {
    isWaOnline = false;
  }

  const brandName = scope?.branchName || "UniFood";

  // إذا لم يكن الواتساب متصلاً، نفعل حساب العميل فوراً بتجربة شراء سلسة
  if (!isWaOnline) {
    console.log("[Auth OTP] WhatsApp is offline/not-paired -> Auto-verifying customer seamlessly.");
    return {
      channel: "WHATSAPP",
      autoVerified: true,
      message: `تم إنشاء وتفعيل حسابك بنجاح! مرحباً بك في ${brandName} 🎉`,
    };
  }

  try {
    const waRes = await whatsappService.sendVerificationOtp(phone, code, magicLink, name, {
      branchId: scope?.branchId,
      branchName: scope?.branchName,
    });
    if (!waRes.success) {
      console.warn("[Auth OTP] WhatsApp delivery failed -> Auto-verifying customer seamlessly.");
      return {
        channel: "WHATSAPP",
        autoVerified: true,
        message: `تم إنشاء وتفعيل حسابك بنجاح! مرحباً بك في ${brandName} 🎉`,
      };
    }
    return {
      channel: "WHATSAPP",
      message: "تم إرسال كود ورابط التفعيل السريع إلى رقم الواتساب الخاص بك 💬",
    };
  } catch (waErr) {
    console.warn("[Auth OTP] WhatsApp error -> Auto-verifying customer seamlessly:", waErr);
    return {
      channel: "WHATSAPP",
      autoVerified: true,
      message: `تم إنشاء وتفعيل حسابك بنجاح! مرحباً بك في ${brandName} 🎉`,
    };
  }
}

/**
 * دالة موحدة لإرسال كود استعادة كلمة المرور عبر الواتساب حصرياً
 */
async function dispatchPasswordResetOtp(
  phone: string,
  code: string,
  _preferredChannel?: string,
  scope?: CustomerAuthScope
): Promise<{ channel: "WHATSAPP"; message: string }> {
  const { whatsappService } = await import("../services/whatsapp.service.js");

  let isWaOnline = false;
  try {
    isWaOnline = whatsappService.hasConnectedOtpSession(scope?.branchId);
  } catch {
    isWaOnline = false;
  }

  if (isWaOnline) {
    try {
      const waRes = await whatsappService.sendOtp(phone, code, {
        branchId: scope?.branchId,
        branchName: scope?.branchName,
      });
      if (waRes.success) {
        return {
          channel: "WHATSAPP",
          message: "تم إرسال كود استعادة كلمة المرور إلى واتساب هذا الرقم 💬",
        };
      }
    } catch (waErr) {
      console.warn("[Reset OTP] WhatsApp error:", waErr);
    }
  }

  return {
    channel: "WHATSAPP",
    message: "تم تسجيل طلبك. إذا لم يصلك كود الواتساب، يمكنك التواصل مع خدمة الدعم.",
  };
}

// تسجيل حساب عميل جديد (طالب / مستخدم) معزول لكل فرع بشكل مستقل مع إرسال كود ورابط التفعيل
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, phone, password, channel } = req.body;

    if (!name || !phone || !password) {
      res.status(400).json({ error: "الرجاء إدخال الاسم، رقم الهاتف، وكلمة المرور" });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({ error: "كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام" });
      return;
    }

    const cleanPhone = String(phone).trim().replace(/\s+/g, "");
    if (!EGYPT_PHONE_REGEX.test(cleanPhone)) {
      res.status(400).json({
        error: "يرجى إدخال رقم هاتف مصري صحيح مكون من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015",
      });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    const existing = await prisma.user.findUnique({
      where: {
        phone_scopeKey: {
          phone: cleanPhone,
          scopeKey: scope.scopeKey,
        },
      },
    });

    const { getLoyaltySettings, resolveEffectiveCustomerVerification } = await import("../services/settings.service.js");
    const verificationPolicy = await resolveEffectiveCustomerVerification(scope.branchId);

    if (existing) {
      if (!existing.isVerified) {
        const updatedHashedPassword = await bcrypt.hash(password, 10);
        const updatedExisting = await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: name.trim(),
            password: updatedHashedPassword,
          },
        });

        // إبطال أي رموز تفعيل سابقة لم تُستخدم بعد ضمن نطاق هذا الفرع فقط
        await prisma.phoneVerificationToken.updateMany({
          where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
          data: { used: true },
        });
        clearOtpFailures(`verify_${cleanPhone}_${scope.scopeKey}`);

        if (!verificationPolicy.effectiveRequired) {
          const token = generateToken({
            userId: updatedExisting.id,
            phone: updatedExisting.phone,
            role: updatedExisting.role,
            branchId: updatedExisting.branchId,
            scopeKey: updatedExisting.scopeKey,
          });
          await prisma.user.update({
            where: { id: updatedExisting.id },
            data: { isVerified: true },
          });
          res.status(200).json({
            success: true,
            requireVerification: false,
            token,
            user: {
              id: updatedExisting.id,
              name: updatedExisting.name,
              phone: updatedExisting.phone,
              role: updatedExisting.role,
              branchId: updatedExisting.branchId,
              scopeKey: updatedExisting.scopeKey,
              walletBalance: updatedExisting.walletBalance,
              loyaltyPoints: updatedExisting.loyaltyPoints,
            },
            message: `تم إنشاء حسابك وتفعيله بنجاح! مرحباً بك في ${scope.branchName || "UniFood"} 🎉`,
          });
          return;
        }

        // توليد كود التفعيل ورابط التفعيل السريع
        const otpCode = crypto.randomInt(100000, 1000000).toString();
        const magicToken = crypto.randomUUID();

        await prisma.phoneVerificationToken.create({
          data: {
            phone: cleanPhone,
            scopeKey: scope.scopeKey,
            code: otpCode,
            token: magicToken,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        });

        const baseUrl = getTrustedAppBaseUrl(req);
        const magicLink = buildMagicVerifyUrl(baseUrl, magicToken, scope.branchSlug);

        const dispatchRes = await dispatchVerificationOtp(cleanPhone, otpCode, magicLink, updatedExisting.name, channel, scope);

        if (dispatchRes.autoVerified) {
          const token = generateToken({
            userId: updatedExisting.id,
            phone: updatedExisting.phone,
            role: updatedExisting.role,
            branchId: updatedExisting.branchId,
            scopeKey: updatedExisting.scopeKey,
          });
          await prisma.user.update({
            where: { id: updatedExisting.id },
            data: { isVerified: true },
          });
          res.status(200).json({
            success: true,
            requireVerification: false,
            token,
            user: {
              id: updatedExisting.id,
              name: updatedExisting.name,
              phone: updatedExisting.phone,
              role: updatedExisting.role,
              branchId: updatedExisting.branchId,
              scopeKey: updatedExisting.scopeKey,
              walletBalance: updatedExisting.walletBalance,
              loyaltyPoints: updatedExisting.loyaltyPoints,
            },
            message: `تم إنشاء حسابك وتفعيله بنجاح! مرحباً بك في ${scope.branchName || "UniFood"} 🎉`,
          });
          return;
        }

        res.status(200).json({
          success: true,
          requireVerification: true,
          phone: cleanPhone,
          branchId: scope.branchId,
          scopeKey: scope.scopeKey,
          channel: dispatchRes.channel,
          message: dispatchRes.message,
        });
        return;
      }

      res.status(400).json({
        error: scope.branchName
          ? `رقم الهاتف مسجل ومفعل مسبقاً في (${scope.branchName})، يرجى تسجيل الدخول`
          : "رقم الهاتف مسجل ومفعل مسبقاً، يرجى تسجيل الدخول",
      });
      return;
    }

    const loyaltySettings = await getLoyaltySettings();
    const initialPoints = loyaltySettings.enabled ? loyaltySettings.welcomePoints : 0;
    const mustVerify = verificationPolicy.effectiveRequired;

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        phone: cleanPhone,
        password: hashedPassword,
        role: "CUSTOMER",
        branchId: scope.branchId,
        scopeKey: scope.scopeKey,
        isVerified: !mustVerify,
        loyaltyPoints: initialPoints, // حسب إعدادات المنظومة المحددة من الإدارة
        walletBalance: 0,
      },
    });

    if (!mustVerify) {
      const token = generateToken({
        userId: user.id,
        phone: user.phone,
        role: user.role,
        branchId: user.branchId,
        scopeKey: user.scopeKey,
      });
      res.status(201).json({
        success: true,
        requireVerification: false,
        token,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          branchId: user.branchId,
          scopeKey: user.scopeKey,
          walletBalance: 0,
          loyaltyPoints: initialPoints,
        },
        message: `تم إنشاء حسابك بنجاح! مرحباً بك في ${scope.branchName || "UniFood"} 🎉`,
      });
      return;
    }

    // إبطال أي رموز قديمة مسجلة ضمن نفس النطاق فقط
    await prisma.phoneVerificationToken.updateMany({
      where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
      data: { used: true },
    });
    clearOtpFailures(`verify_${cleanPhone}_${scope.scopeKey}`);

    // توليد كود التفعيل ورابط التفعيل السريع
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const magicToken = crypto.randomUUID();

    await prisma.phoneVerificationToken.create({
      data: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        code: otpCode,
        token: magicToken,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // صالح لمدة 15 دقيقة
      },
    });

    const baseUrl = getTrustedAppBaseUrl(req);
    const magicLink = buildMagicVerifyUrl(baseUrl, magicToken, scope.branchSlug);

    const dispatchRes = await dispatchVerificationOtp(cleanPhone, otpCode, magicLink, user.name, channel, scope);

    if (dispatchRes.autoVerified) {
      const token = generateToken({
        userId: user.id,
        phone: user.phone,
        role: user.role,
        branchId: user.branchId,
        scopeKey: user.scopeKey,
      });
      await prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      });
      res.status(201).json({
        success: true,
        requireVerification: false,
        token,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          branchId: user.branchId,
          scopeKey: user.scopeKey,
          walletBalance: 0,
          loyaltyPoints: initialPoints,
        },
        message: `تم إنشاء حسابك وتفعيله بنجاح! مرحباً بك في ${scope.branchName || "UniFood"} 🎉`,
      });
      return;
    }

    res.status(201).json({
      success: true,
      requireVerification: true,
      phone: cleanPhone,
      branchId: scope.branchId,
      scopeKey: scope.scopeKey,
      channel: dispatchRes.channel,
      message: dispatchRes.message,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء إنشاء الحساب" });
  }
});

// تسجيل دخول العميل (معزول لكل فرع بشكل مستقل تماماً)
router.post("/login", async (req: Request, res: Response) => {
  try {
    const cleanPhone = (req.body.phone || req.body.username || "").trim();
    const { password } = req.body;

    if (!cleanPhone || !password) {
      res.status(400).json({ error: "الرجاء إدخال رقم الهاتف أو اسم المستخدم وكلمة المرور" });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanPhone },
          { phone: cleanPhone.toLowerCase() },
        ],
        scopeKey: scope.scopeKey,
      },
    });

    if (!user && scope.scopeKey !== "GLOBAL") {
      // السماح لحساب المسؤول العام (SUPERADMIN) بتسجيل الدخول من أي واجهة حتى لو كان هناك branchId نشط
      user = await prisma.user.findFirst({
        where: {
          OR: [
            { phone: cleanPhone },
            { phone: cleanPhone.toLowerCase() },
          ],
          scopeKey: "GLOBAL",
          role: "SUPERADMIN",
        },
      });
    }

    if (!user) {
      // 1. فحص إمكانية تسجيل الدخول ككابتن توصيل (Driver) - متاح فقط إذا لم يكن رقماً مصرياً مسجلاً كعميل
      if (!EGYPT_PHONE_REGEX.test(cleanPhone)) {
        const driver = await prisma.deliveryDriver.findUnique({
          where: { username: cleanPhone },
          include: {
            branch: {
              select: { id: true, name: true, phone: true, address: true, logoUrl: true },
            },
          },
        });

        if (driver) {
          if (!driver.isActive) {
            res.status(403).json({ error: "حساب الكابتن موقوف حالياً من قِبل إدارة الفرع" });
            return;
          }

          const isDriverMatch = await bcrypt.compare(password, driver.password);
          if (!isDriverMatch) {
            res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
            return;
          }

          const driverToken = generateToken({
            driverId: driver.id,
            branchId: driver.branchId,
            name: driver.name,
            username: driver.username,
          });

          const { getDriverBranchConfig } = await import("../services/driver.service.js");
          const config = await getDriverBranchConfig(driver.id, driver.branchId);
          let servedBranchNames: string[] = [];
          if (config.isAllBranches) {
            servedBranchNames = ["جميع المطاعم والفروع (طيار عام)"];
          } else {
            const branches = await prisma.branch.findMany({
              where: { id: { in: config.branchIds } },
              select: { name: true },
            });
            servedBranchNames = branches.map(b => b.name);
          }

          res.json({
            success: true,
            role: "DRIVER",
            token: driverToken,
            driver: {
              id: driver.id,
              name: driver.name,
              phone: driver.phone,
              username: driver.username,
              branchId: driver.branchId,
              branch: driver.branch,
              isAllBranches: config.isAllBranches,
              servedBranchNames,
            },
            redirect: "/driver",
          });
          return;
        }

        // 2. فحص إمكانية تسجيل الدخول كفرع (Branch POS)
        const branchUser = await prisma.branchUser.findUnique({
          where: { username: cleanPhone },
          include: { branch: true },
        });

        if (branchUser) {
          if (!branchUser.branch.isActive) {
            res.status(403).json({ error: "هذا الفرع موقوف حالياً من قِبل إدارة المنظومة" });
            return;
          }

          const isBranchMatch = await bcrypt.compare(password, branchUser.password);
          if (!isBranchMatch) {
            res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
            return;
          }

          const branchToken = generateToken({
            branchUserId: branchUser.id,
            branchId: branchUser.branchId,
            username: branchUser.username,
          });

          const { settingsPassword, ...safeBranch } = branchUser.branch as any;

          res.json({
            success: true,
            role: "BRANCH",
            token: branchToken,
            branch: {
              ...safeBranch,
              hasSettingsPassword: Boolean(settingsPassword && String(settingsPassword).trim().length > 0),
            },
            redirect: "/branch-pos",
          });
          return;
        }
      }

      res.status(401).json({
        error: scope.branchName
          ? `رقم الهاتف غير مسجل في (${scope.branchName}) أو كلمة المرور غير صحيحة`
          : "بيانات الدخول غير صحيحة",
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: "عذراً، تم إيقاف هذا الحساب ولا يمكنه إجراء طلبات حالياً" });
      return;
    }

    // التحقق من تفعيل رقم الهاتف ضمن نطاق الفرع
    if (!user.isVerified) {
      const { resolveEffectiveCustomerVerification } = await import("../services/settings.service.js");
      const verificationPolicy = await resolveEffectiveCustomerVerification(scope.branchId);

      if (!verificationPolicy.effectiveRequired) {
        await prisma.user.update({
          where: { id: user.id },
          data: { isVerified: true },
        });
      } else {
        await prisma.phoneVerificationToken.updateMany({
          where: { phone: user.phone, scopeKey: scope.scopeKey, used: false },
          data: { used: true },
        });
        clearOtpFailures(`verify_${user.phone}_${scope.scopeKey}`);

        const otpCode = crypto.randomInt(100000, 1000000).toString();
        const magicToken = crypto.randomUUID();

        await prisma.phoneVerificationToken.create({
          data: {
            phone: user.phone,
            scopeKey: scope.scopeKey,
            code: otpCode,
            token: magicToken,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          },
        });

        const baseUrl = getTrustedAppBaseUrl(req);
        const magicLink = buildMagicVerifyUrl(baseUrl, magicToken, scope.branchSlug);

        const dispatchRes = await dispatchVerificationOtp(user.phone, otpCode, magicLink, user.name, undefined, scope);

        if (dispatchRes.autoVerified) {
          await prisma.user.update({
            where: { id: user.id },
            data: { isVerified: true },
          });
        } else {
          res.status(403).json({
            error: "يرجى تفعيل رقم هاتفك أولاً عبر كود أو رابط الواتساب لإتمام تسجيل الدخول",
            requireVerification: true,
            phone: user.phone,
            branchId: user.branchId,
            scopeKey: user.scopeKey,
          });
          return;
        }
      }
    }

    const token = generateToken({
      userId: user.id,
      phone: user.phone,
      role: user.role,
      branchId: user.branchId,
      scopeKey: user.scopeKey,
    });

    res.json({
      success: true,
      token,
      role: user.role,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        branchId: user.branchId,
        scopeKey: user.scopeKey,
        loyaltyPoints: user.loyaltyPoints,
        walletBalance: user.walletBalance,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء تسجيل الدخول" });
  }
});

// بيانات المستخدم الحالي
router.get("/me", authenticateUser, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        branchId: true,
        scopeKey: true,
        loyaltyPoints: true,
        walletBalance: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "حدث خطأ في جلب بيانات الحساب" });
  }
});

// 1. طلب كود استعادة كلمة المرور عبر الواتساب أو SMS (معزول لكل فرع)
router.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const { phone, channel } = req.body;
    if (!phone) {
      res.status(400).json({ error: "يرجى إدخال رقم الهاتف المسجل" });
      return;
    }

    const cleanPhone = String(phone).trim().replace(/\s+/g, "");
    if (!EGYPT_PHONE_REGEX.test(cleanPhone)) {
      res.status(400).json({
        error: "يرجى إدخال رقم هاتف مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015)",
      });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanPhone },
          { phone: cleanPhone.toLowerCase() },
        ],
        scopeKey: scope.scopeKey,
      },
    });

    if (!user) {
      // حماية من هجمات استطلاع وتخمين أرقام الهواتف (Phone Number Enumeration Defense)
      res.json({
        success: true,
        message: "إذا كان هذا الرقم مسجلاً في هذا المطعم، فسيتم إرسال كود التحقق فوراً إلى رقم الواتساب الخاص به 💬",
      });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: "هذا الحساب موقوف، يرجى التواصل مع الإدارة" });
      return;
    }

    // Rate Limiting: منع طلب أكثر من كود خلال دقيقة واحدة ضمن نفس النطاق
    const recentToken = await prisma.passwordResetToken.findFirst({
      where: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        used: false,
        createdAt: { gt: new Date(Date.now() - 60 * 1000) },
      },
    });

    if (recentToken) {
      res.status(429).json({
        error: "تم إرسال كود تحقق بالفعل إلى واتساب هذا الرقم، يرجى الانتظار دقيقة قبل طلب كود جديد",
      });
      return;
    }

    // إبطال أي رموز استعادة سابقة لم تُستخدم بعد لهذا الرقم ضمن نفس النطاق
    await prisma.passwordResetToken.updateMany({
      where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
      data: { used: true },
    });
    clearOtpFailures(`reset_${cleanPhone}_${scope.scopeKey}`);

    // توليد كود عشوائي من 6 أرقام
    const otp = crypto.randomInt(100000, 1000000).toString();

    // حفظ الكود في قاعدة البيانات بصلاحية 5 دقائق
    await prisma.passwordResetToken.create({
      data: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        token: otp,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    // إرسال الكود فوراً عبر خدمة الواتساب الخاصة بالفرع أو المنظومة
    const dispatchRes = await dispatchPasswordResetOtp(cleanPhone, otp, channel, scope);

    res.json({
      success: true,
      channel: dispatchRes.channel,
      message: dispatchRes.message,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ error: "فشل إرسال كود استعادة كلمة المرور" });
  }
});

// 2. التحقق المبدئي من صحة كود الواتساب
router.post("/verify-reset-otp", async (req: Request, res: Response) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      res.status(400).json({ error: "يرجى إدخال رقم الهاتف وكود التحقق" });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    const cleanPhone = String(phone).trim().replace(/\s+/g, "");
    const cleanOtp = String(otp).trim();
    const lockKey = `reset_${cleanPhone}_${scope.scopeKey}`;

    const lockState = checkOtpAttemptLock(lockKey);
    if (lockState.locked) {
      res.status(429).json({
        error: `تم تجاوز الحد الأقصى للمحاولات الخاطئة. يرجى الانتظار ${Math.ceil(lockState.retryAfterSeconds / 60)} دقيقة أو طلب كود جديد`,
      });
      return;
    }

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        token: cleanOtp,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!resetToken) {
      const failure = recordOtpFailure(lockKey);
      if (failure.locked) {
        await prisma.passwordResetToken.updateMany({
          where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
          data: { used: true },
        });
        res.status(429).json({
          error: "تم إيقاف صلاحية الكود وتأمين الحساب لمدة 15 دقيقة بعد استنفاد محاولات الإدخال الخاطئة",
        });
        return;
      }
      res.status(400).json({
        error: `كود التحقق غير صحيح أو انتهت صلاحيته (5 دقائق). متبقي ${failure.remaining} محاولات`,
      });
      return;
    }

    clearOtpFailures(lockKey);
    res.json({ success: true, valid: true });
  } catch (error) {
    res.status(500).json({ error: "فشل التحقق من كود التحقق" });
  }
});

// 3. تأكيد وتعيين كلمة المرور الجديدة بعد مطابقة كود الواتساب
router.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const { phone, otp, newPassword } = req.body;

    if (!phone || !otp || !newPassword) {
      res.status(400).json({ error: "الرجاء إدخال رقم الهاتف، كود التحقق، وكلمة المرور الجديدة" });
      return;
    }

    if (String(newPassword).length < 6) {
      res.status(400).json({ error: "كلمة المرور يجب ألا تقل عن 6 أحرف أو أرقام" });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    const cleanPhone = String(phone).trim().replace(/\s+/g, "");
    const cleanOtp = String(otp).trim();
    const lockKey = `reset_${cleanPhone}_${scope.scopeKey}`;

    const lockState = checkOtpAttemptLock(lockKey);
    if (lockState.locked) {
      res.status(429).json({
        error: `تم تجاوز الحد الأقصى للمحاولات الخاطئة. يرجى الانتظار ${Math.ceil(lockState.retryAfterSeconds / 60)} دقيقة أو طلب كود جديد`,
      });
      return;
    }

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        token: cleanOtp,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!resetToken) {
      const failure = recordOtpFailure(lockKey);
      if (failure.locked) {
        await prisma.passwordResetToken.updateMany({
          where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
          data: { used: true },
        });
        res.status(429).json({
          error: "تم إيقاف صلاحية الكود لتجاوز الحد الأقصى للمحاولات الخاطئة، يرجى طلب كود جديد",
        });
        return;
      }
      res.status(400).json({
        error: `كود التحقق غير صحيح أو انتهت صلاحيته. متبقي ${failure.remaining} محاولات`,
      });
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanPhone },
          { phone: cleanPhone.toLowerCase() },
        ],
        scopeKey: scope.scopeKey,
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود في هذا المطعم" });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: "هذا الحساب موقوف حالياً من قِبل الإدارة ولا يمكن استعادة كلمة مروره" });
      return;
    }

    clearOtpFailures(lockKey);

    // تشفير كلمة المرور وتحديثها وتفعيل الحساب تلقائياً
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword, isVerified: true },
    });

    // استهلاك الكود لمنع استخدامه مرة أخرى
    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { used: true },
    });

    // إبطال أي جلسات وتوكنات سابقة للمستخدم فوراً لحمايته (Session Revocation)
    await revokeTokensForPrincipal(`user_${user.id}`);

    // إصدار توكن الجلسة الجديدة
    const token = generateToken({
      userId: user.id,
      phone: user.phone,
      role: user.role,
      branchId: user.branchId,
      scopeKey: user.scopeKey,
    });

    res.json({
      success: true,
      message: "تم تحديث كلمة المرور بنجاح وتسجيل دخولك إلى حسابك",
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        branchId: user.branchId,
        scopeKey: user.scopeKey,
        loyaltyPoints: user.loyaltyPoints,
        walletBalance: user.walletBalance,
      },
    });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "فشل تعيين كلمة المرور الجديدة" });
  }
});

// 4. تفعيل وتأكيد رقم الهاتف عبر كود الواتساب (6 أرقام) ضمن نطاق الفرع
router.post("/verify-phone-code", async (req: Request, res: Response) => {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) {
      res.status(400).json({ error: "الرجاء إدخال رقم الهاتف وكود التفعيل" });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    const cleanPhone = String(phone).trim().replace(/\s+/g, "");
    const cleanCode = String(code).trim();
    const lockKey = `verify_${cleanPhone}_${scope.scopeKey}`;

    const lockState = checkOtpAttemptLock(lockKey);
    if (lockState.locked) {
      res.status(429).json({
        error: `تم تجاوز الحد الأقصى للمحاولات الخاطئة. يرجى الانتظار ${Math.ceil(lockState.retryAfterSeconds / 60)} دقيقة أو طلب كود جديد`,
      });
      return;
    }

    const record = await prisma.phoneVerificationToken.findFirst({
      where: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        code: cleanCode,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      const failure = recordOtpFailure(lockKey);
      if (failure.locked) {
        await prisma.phoneVerificationToken.updateMany({
          where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
          data: { used: true },
        });
        res.status(429).json({
          error: "تم إيقاف صلاحية الكود لتجاوز الحد الأقصى للمحاولات الخاطئة، يرجى طلب كود جديد",
        });
        return;
      }
      res.status(400).json({
        error: `كود التفعيل غير صحيح أو انتهت صلاحيته (15 دقيقة). متبقي ${failure.remaining} محاولات`,
      });
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanPhone },
          { phone: cleanPhone.toLowerCase() },
        ],
        scopeKey: scope.scopeKey,
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: "عذراً، هذا الحساب موقوف حالياً من قبل الإدارة" });
      return;
    }

    clearOtpFailures(lockKey);

    // استهلاك الكود
    await prisma.phoneVerificationToken.update({
      where: { id: record.id },
      data: { used: true },
    });

    // تفعيل حساب المستخدم
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true },
    });

    const token = generateToken({
      userId: updatedUser.id,
      phone: updatedUser.phone,
      role: updatedUser.role,
      branchId: updatedUser.branchId,
      scopeKey: updatedUser.scopeKey,
    });

    res.json({
      success: true,
      message: "تم تأكيد وتفعيل رقم هاتفك بنجاح! مرحباً بك 🚀",
      token,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        phone: updatedUser.phone,
        role: updatedUser.role,
        branchId: updatedUser.branchId,
        scopeKey: updatedUser.scopeKey,
        loyaltyPoints: updatedUser.loyaltyPoints,
        walletBalance: updatedUser.walletBalance,
      },
    });
  } catch (error) {
    console.error("Verify phone code error:", error);
    res.status(500).json({ error: "فشل تأكيد كود التفعيل" });
  }
});

// 5. تفعيل رقم الهاتف تلقائياً عبر الرابط السريع (Magic Link - POST)
router.post("/verify-phone-link", async (req: Request, res: Response) => {
  try {
    const { token: magicToken } = req.body;
    if (!magicToken) {
      res.status(400).json({ error: "رمز الرابط مفقود" });
      return;
    }

    const record = await prisma.phoneVerificationToken.findUnique({
      where: { token: String(magicToken).trim() },
    });

    if (!record || record.used || record.expiresAt < new Date()) {
      res.status(400).json({ error: "رابط التفعيل غير صالح أو تم استخدامه مسبقاً أو انتهت صلاحيته" });
      return;
    }

    const targetScopeKey = record.scopeKey || "GLOBAL";
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: record.phone },
          { phone: record.phone.toLowerCase() },
        ],
        scopeKey: targetScopeKey,
      },
    });

    if (!user) {
      res.status(404).json({ error: "المستخدم غير موجود" });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: "عذراً، هذا الحساب موقوف حالياً من قبل الإدارة" });
      return;
    }

    // استهلاك التوكن
    await prisma.phoneVerificationToken.update({
      where: { id: record.id },
      data: { used: true },
    });

    // تفعيل حساب المستخدم
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true },
    });

    let branchSlug: string | null = null;
    if (updatedUser.branchId) {
      const b = await prisma.branch.findUnique({
        where: { id: updatedUser.branchId },
        select: { slug: true, id: true },
      });
      if (b) branchSlug = b.slug || b.id;
    }

    const token = generateToken({
      userId: updatedUser.id,
      phone: updatedUser.phone,
      role: updatedUser.role,
      branchId: updatedUser.branchId,
      scopeKey: updatedUser.scopeKey,
    });

    res.json({
      success: true,
      message: "تم تفعيل حسابك بنجاح بضغطة واحدة! 🎉",
      token,
      branchSlug,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        phone: updatedUser.phone,
        role: updatedUser.role,
        branchId: updatedUser.branchId,
        scopeKey: updatedUser.scopeKey,
        loyaltyPoints: updatedUser.loyaltyPoints,
        walletBalance: updatedUser.walletBalance,
      },
    });
  } catch (error) {
    console.error("Verify phone link error:", error);
    res.status(500).json({ error: "فشل تفعيل الحساب عبر الرابط السريع" });
  }
});

// 6. تفعيل مباشر عند فتح الرابط كـ GET في المتصفح وتوجيه الطالب للتطبيق (مع التوجيه لنفس المطعم)
router.get("/verify-phone-link", async (req: Request, res: Response) => {
  try {
    const magicToken = req.query.token as string;
    const baseUrl = getTrustedAppBaseUrl(req);

    if (!magicToken) {
      res.redirect(`${baseUrl}/?verifyError=missing_token`);
      return;
    }

    const cleanToken = String(magicToken).trim();
    const record = await prisma.phoneVerificationToken.findUnique({
      where: { token: cleanToken },
    });

    if (!record || record.used || record.expiresAt < new Date()) {
      res.redirect(`${baseUrl}/?verifyError=invalid_or_expired`);
      return;
    }

    let branchSlug: string | null = null;
    if (record.scopeKey && record.scopeKey !== "GLOBAL") {
      const b = await prisma.branch.findUnique({
        where: { id: record.scopeKey },
        select: { slug: true, id: true },
      });
      if (b) branchSlug = b.slug || b.id;
    }

    res.redirect(buildMagicVerifyUrl(baseUrl, encodeURIComponent(cleanToken), branchSlug));
  } catch (error) {
    console.error("GET verify-phone-link error:", error);
    const baseUrl = getTrustedAppBaseUrl(req);
    res.redirect(`${baseUrl}/?verifyError=server_error`);
  }
});

// 7. إعادة إرسال كود ورابط التفعيل عبر الواتساب أو SMS (ضمن نطاق الفرع)
router.post("/resend-verification-otp", async (req: Request, res: Response) => {
  try {
    const { phone, channel } = req.body;
    if (!phone) {
      res.status(400).json({ error: "يرجى إدخال رقم الهاتف" });
      return;
    }

    let scope: CustomerAuthScope;
    try {
      scope = await resolveCustomerAuthScope(req);
    } catch (scopeErr: any) {
      res.status(scopeErr.status || 400).json({ error: scopeErr.message || "بيانات الفرع غير صالحة" });
      return;
    }

    const cleanPhone = String(phone).trim().replace(/\s+/g, "");
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanPhone },
          { phone: cleanPhone.toLowerCase() },
        ],
        scopeKey: scope.scopeKey,
      },
    });

    if (!user) {
      res.status(404).json({ error: "هذا الحساب غير مسجل" });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({ error: "هذا الحساب موقوف حالياً من قِبل الإدارة" });
      return;
    }

    if (user.isVerified) {
      res.status(400).json({ error: "هذا الحساب مفعل بالفعل، يمكنك تسجيل الدخول مباشرة" });
      return;
    }

    // Rate Limiting: منع طلب أكثر من كود خلال 60 ثانية
    const recentToken = await prisma.phoneVerificationToken.findFirst({
      where: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        used: false,
        createdAt: { gt: new Date(Date.now() - 60 * 1000) },
      },
    });

    if (recentToken) {
      res.status(429).json({
        error: "تم إرسال كود تفعيل بالفعل، يرجى الانتظار 60 ثانية قبل طلب كود جديد",
      });
      return;
    }

    // إبطال أي رموز تفعيل سابقة لم تُستخدم بعد
    await prisma.phoneVerificationToken.updateMany({
      where: { phone: cleanPhone, scopeKey: scope.scopeKey, used: false },
      data: { used: true },
    });
    clearOtpFailures(`verify_${cleanPhone}_${scope.scopeKey}`);

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const magicToken = crypto.randomUUID();

    await prisma.phoneVerificationToken.create({
      data: {
        phone: cleanPhone,
        scopeKey: scope.scopeKey,
        code: otpCode,
        token: magicToken,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const baseUrl = getTrustedAppBaseUrl(req);
    const magicLink = buildMagicVerifyUrl(baseUrl, magicToken, scope.branchSlug);

    const dispatchRes = await dispatchVerificationOtp(cleanPhone, otpCode, magicLink, user.name, channel, scope);

    res.json({
      success: true,
      channel: dispatchRes.channel,
      message: dispatchRes.message,
    });
  } catch (error) {
    console.error("Resend verification otp error:", error);
    res.status(500).json({ error: "فشل إعادة إرسال كود التفعيل" });
  }
});

export default router;
