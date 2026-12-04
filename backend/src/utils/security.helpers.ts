import bcrypt from "bcryptjs";
import crypto from "crypto";

const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$/;

/**
 * Checks whether a stored secret string is already hashed with bcrypt.
 */
export function isBcryptHash(value: string): boolean {
  return BCRYPT_HASH_REGEX.test(value);
}

/**
 * Trims and hashes a branch settings password using bcrypt (10 salt rounds).
 */
export async function hashSettingsPassword(raw: string): Promise<string> {
  return bcrypt.hash(String(raw).trim(), 10);
}

/**
 * Verifies a plain settings password against a stored bcrypt hash or legacy plaintext.
 * Uses constant-time comparison for legacy plaintext and signals upgrade to bcrypt.
 */
export async function verifySettingsPassword(
  plain: string,
  stored: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  const trimmedPlain = String(plain || "").trim();
  const trimmedStored = String(stored || "").trim();
  if (!trimmedPlain || !trimmedStored) {
    return { valid: false, needsUpgrade: false };
  }

  if (isBcryptHash(trimmedStored)) {
    const match = await bcrypt.compare(trimmedPlain, trimmedStored);
    return { valid: match, needsUpgrade: false };
  }

  const plainBuf = Buffer.from(trimmedPlain, "utf8");
  const storedBuf = Buffer.from(trimmedStored, "utf8");
  if (plainBuf.length !== storedBuf.length) {
    return { valid: false, needsUpgrade: false };
  }

  const valid = crypto.timingSafeEqual(plainBuf, storedBuf);
  return { valid, needsUpgrade: valid };
}

/**
 * Strips `settingsPassword` from a branch payload while preserving `hasSettingsPassword`.
 */
export function sanitizeBranchForResponse<T extends Record<string, any>>(
  branch: T
): Omit<T, "settingsPassword"> & { hasSettingsPassword: boolean } {
  const { settingsPassword, ...rest } = branch as any;
  const hasPassword = Boolean(settingsPassword && String(settingsPassword).trim().length > 0);
  return {
    ...rest,
    hasSettingsPassword: hasPassword,
  };
}

/**
 * Shallow-clones an order object and removes sensitive credential/password fields
 * from nested `branch`, `user`, and `driver` objects before emitting or returning it.
 */
export function stripSensitiveOrderFields<T>(order: T): T {
  if (!order || typeof order !== "object") return order;
  const clone: any = { ...(order as any) };

  if (clone.branch && typeof clone.branch === "object") {
    const { settingsPassword: _sp, ...safeBranch } = clone.branch;
    clone.branch = safeBranch;
  }

  if (clone.user && typeof clone.user === "object") {
    const { password: _up, ...safeUser } = clone.user;
    clone.user = safeUser;
  }

  if (clone.driver && typeof clone.driver === "object") {
    const { password: _dp, ...safeDriver } = clone.driver;
    clone.driver = safeDriver;
  }

  return clone as T;
}

/**
 * Validates that a URL string uses strictly `http:` or `https:` protocol.
 * Rejects `javascript:`, `data:`, `vbscript:`, or malformed URLs.
 */
export function sanitizeSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

/**
 * Validates uploaded audio buffer magic bytes (MP3, WAV, OGG, FLAC, M4A/MP4, WebM/MKV)
 * to block disguised HTML/script or arbitrary executable payloads.
 */
export function isValidAudioBuffer(buf: Buffer): boolean {
  if (!buf || buf.length < 12) return false;

  // MP3 with ID3v2 header ("ID3")
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  // MP3 raw MPEG audio frame sync (11 set bits: 0xFF + (byte[1] & 0xE0) === 0xE0)
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;

  // WAV: RIFF....WAVE
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x41 && buf[10] === 0x56 && buf[11] === 0x45
  ) {
    return true;
  }

  // OGG: "OggS"
  if (buf[0] === 0x4f && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) return true;

  // FLAC: "fLaC"
  if (buf[0] === 0x66 && buf[1] === 0x4c && buf[2] === 0x61 && buf[3] === 0x43) return true;

  // M4A / MP4 / AAC ISO Base Media: "ftyp" at offset 4
  if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) return true;

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true;

  return false;
}

/**
 * Bounds cancellation compensation values so staff/bugs cannot mint excessive points or fixed discounts.
 */
export function clampCancellationCompensation(
  type: string,
  rawValue: number,
  discountType: string,
  orderTotal: number
): number {
  const num = Number.isFinite(rawValue) ? rawValue : 0;
  if (type === "POINTS") {
    return Math.min(500, Math.max(1, Math.round(num)));
  }
  if (type === "COUPON") {
    if (discountType === "PERCENT" || discountType === "PERCENTAGE") {
      return Math.min(100, Math.max(1, num));
    }
    const maxFixed = Math.max(500, Math.round(Number(orderTotal) || 0));
    return Math.min(maxFixed, Math.max(1, num));
  }
  return Math.max(0, num);
}
