import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * TOTP (RFC 6238) on `node:crypto`: HMAC-SHA1, 6 digits, 30 s period. The parameters are fixed
 * because they are the only combination every authenticator app implements.
 */
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_DIGITS = 6;
export const IAM_TOTP_PERIOD_SECONDS = 30;
const TOTP_SECRET_BYTES = 20;

/** RFC 4648 base32 without padding. */
export function iamBase32Encode(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];

  return output;
}

/** Case-insensitive; spaces are ignored (apps group the secret for reading). Throws on any other character. */
export function iamBase32Decode(encoded: string): Buffer {
  const clean = encoded.replace(/ /g, '').toUpperCase();
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;

  for (const char of clean) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) throw new Error('Invalid base32 character');
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/** 160 bits of CSPRNG, base32 encoded (32 characters). */
export function iamGenerateTotpSecret(): string {
  return iamBase32Encode(randomBytes(TOTP_SECRET_BYTES));
}

/** RFC 4226 HOTP: HMAC-SHA1 over the 8-byte big-endian counter, dynamic truncation, 6 digits. */
export function iamHotp(secret: Buffer, counter: number): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));

  const hmac = createHmac('sha1', secret).update(message).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    (hmac[offset + 1] << 16) |
    (hmac[offset + 2] << 8) |
    hmac[offset + 3];

  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

/**
 * Returns the time step whose code equals `code`, looking at the current step and one before and
 * after it (clock skew), or `null`. The step is returned, not a boolean, because the caller
 * stores it to refuse a replay. Every candidate is compared in constant time and all three are
 * always computed, so the response time does not reveal which one matched.
 */
export function iamTotpMatchStep(
  secretBase32: string,
  code: string,
  nowSeconds: number,
): number | null {
  if (!/^\d{6}$/.test(code)) return null;

  const secret = iamBase32Decode(secretBase32);
  const current = Math.floor(nowSeconds / IAM_TOTP_PERIOD_SECONDS);
  const submitted = Buffer.from(code, 'ascii');
  let matched: number | null = null;

  for (const step of [current - 1, current, current + 1]) {
    const candidate = Buffer.from(iamHotp(secret, step), 'ascii');
    if (timingSafeEqual(candidate, submitted)) matched = step;
  }

  return matched;
}

/** `otpauth://totp/` Key URI the authenticator apps scan; the QR code encodes exactly this. */
export function iamBuildOtpauthUri(params: {
  secret: string;
  issuer: string;
  accountName: string;
}): string {
  const issuer = encodeURIComponent(params.issuer);
  const label = `${issuer}:${encodeURIComponent(params.accountName)}`;

  return `otpauth://totp/${label}?secret=${params.secret}&issuer=${issuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${IAM_TOTP_PERIOD_SECONDS}`;
}
