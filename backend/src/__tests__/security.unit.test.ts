import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isBcryptHash,
  hashSettingsPassword,
  verifySettingsPassword,
  sanitizeBranchForResponse,
  stripSensitiveOrderFields,
  sanitizeSafeHttpUrl,
  isValidAudioBuffer,
  clampCancellationCompensation,
} from "../utils/security.helpers.js";

describe("Security Helpers & Defensive Controls", () => {
  describe("Settings Password Hashing & Timing-Safe Legacy Verification", () => {
    it("hashes settings passwords with bcrypt and rejects wrong passwords", async () => {
      const hash = await hashSettingsPassword("  secret123  ");
      assert.equal(isBcryptHash(hash), true);

      const good = await verifySettingsPassword("secret123", hash);
      assert.deepEqual(good, { valid: true, needsUpgrade: false });

      const bad = await verifySettingsPassword("wrong", hash);
      assert.deepEqual(bad, { valid: false, needsUpgrade: false });
    });

    it("verifies legacy plaintext passwords securely and signals upgrade", async () => {
      const match = await verifySettingsPassword("legacyPass", "legacyPass");
      assert.deepEqual(match, { valid: true, needsUpgrade: true });

      const mismatch = await verifySettingsPassword("legacyPass", "otherPass1");
      assert.deepEqual(mismatch, { valid: false, needsUpgrade: false });

      const empty = await verifySettingsPassword("", "legacyPass");
      assert.deepEqual(empty, { valid: false, needsUpgrade: false });
    });
  });

  describe("Sensitive Field Stripping", () => {
    it("strips settingsPassword from branch responses while keeping hasSettingsPassword", () => {
      const rawBranch = {
        id: "b1",
        name: "Test Branch",
        settingsPassword: "$2a$10$examplehashvalue",
      };
      const sanitized = sanitizeBranchForResponse(rawBranch);
      assert.equal("settingsPassword" in sanitized, false);
      assert.equal(sanitized.hasSettingsPassword, true);
      assert.equal(sanitized.name, "Test Branch");

      const openBranch = sanitizeBranchForResponse({ id: "b2", name: "Open", settingsPassword: null });
      assert.equal("settingsPassword" in openBranch, false);
      assert.equal(openBranch.hasSettingsPassword, false);
    });

    it("strips branch.settingsPassword, user.password, and driver.password from orders", () => {
      const dirtyOrder = {
        id: "o1",
        total: 100,
        branch: { id: "b1", name: "B1", settingsPassword: "top-secret-lock" },
        user: { id: "u1", name: "Ali", password: "hashed-user-pw" },
        driver: { id: "d1", name: "Omar", password: "hashed-driver-pw" },
      };

      const cleaned = stripSensitiveOrderFields(dirtyOrder) as any;
      assert.equal("settingsPassword" in cleaned.branch, false);
      assert.equal(cleaned.branch.name, "B1");
      assert.equal("password" in cleaned.user, false);
      assert.equal(cleaned.user.name, "Ali");
      assert.equal("password" in cleaned.driver, false);
      assert.equal(cleaned.driver.name, "Omar");
    });
  });

  describe("URL & Audio Upload Validation", () => {
    it("allows only http/https URLs and rejects XSS/data protocols", () => {
      assert.equal(
        sanitizeSafeHttpUrl(" https://maps.google.com/?q=30.0,31.2 "),
        "https://maps.google.com/?q=30.0,31.2"
      );
      assert.equal(sanitizeSafeHttpUrl("http://example.com/map"), "http://example.com/map");
      assert.equal(sanitizeSafeHttpUrl("javascript:alert(1)"), null);
      assert.equal(sanitizeSafeHttpUrl("data:text/html,<script>alert(1)</script>"), null);
      assert.equal(sanitizeSafeHttpUrl("vbscript:msgbox(1)"), null);
      assert.equal(sanitizeSafeHttpUrl("not a url"), null);
    });

    it("validates audio magic bytes and rejects HTML/script disguises", () => {
      const mp3Id3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
      const mp3Raw = Buffer.from([0xff, 0xfb, 0x90, 0x64, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
      const wav = Buffer.from("RIFF\x24\x00\x00\x00WAVEfmt ", "binary");
      const ogg = Buffer.from("OggS\x00\x02\x00\x00\x00\x00\x00\x00", "binary");
      const flac = Buffer.from("fLaC\x00\x00\x00\x22\x10\x00\x10\x00", "binary");
      const m4a = Buffer.from([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);
      const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81]);
      const xssHtml = Buffer.from("<script>alert('xss')</script>", "utf8");

      assert.equal(isValidAudioBuffer(mp3Id3), true);
      assert.equal(isValidAudioBuffer(mp3Raw), true);
      assert.equal(isValidAudioBuffer(wav), true);
      assert.equal(isValidAudioBuffer(ogg), true);
      assert.equal(isValidAudioBuffer(flac), true);
      assert.equal(isValidAudioBuffer(m4a), true);
      assert.equal(isValidAudioBuffer(webm), true);
      assert.equal(isValidAudioBuffer(xssHtml), false);
      assert.equal(isValidAudioBuffer(Buffer.from([0x00, 0x01, 0x02])), false);
    });
  });

  describe("Cancellation Compensation Bounds", () => {
    it("enforces safe bounds on points and coupon compensation", () => {
      assert.equal(clampCancellationCompensation("POINTS", 999999, "", 120), 500);
      assert.equal(clampCancellationCompensation("POINTS", -5, "", 120), 1);
      assert.equal(clampCancellationCompensation("COUPON", 250, "PERCENT", 120), 100);
      assert.equal(clampCancellationCompensation("COUPON", 0, "PERCENT", 120), 1);
      assert.equal(clampCancellationCompensation("COUPON", 10000, "FIXED", 120), 500);
      assert.equal(clampCancellationCompensation("COUPON", 10000, "FIXED", 850), 850);
    });
  });
});
