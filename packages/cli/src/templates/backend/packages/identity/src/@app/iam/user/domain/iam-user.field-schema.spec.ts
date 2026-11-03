/**
 * Pin test for BR-IAM-USER-001 (mask-only analogue of BR-OAUTH-APPLICATION-001).
 *
 * The guarantee "the TOTP secret and rememberToken are never returned on any read surface"
 * rests entirely on the masked types in this field schema: `rememberToken` is `secret`
 * (masked on read, stored verbatim); the TOTP secret is `encrypted` (masked on read, stored
 * as ciphertext, decrypted server-side only) and `readOnly`, so no generic write can set it.
 * This test pins those types so a future edit that regresses one back to `varchar` fails
 * loudly instead of silently re-opening the leak.
 */
import { IamUserFieldSchema } from './iam-user.field-schema.js';

describe('IamUserFieldSchema', () => {
  it('declares `twoFactorAuthenticationSecret` as type: "encrypted" and readOnly (design D2)', () => {
    const field = IamUserFieldSchema.find((f) => f.name === 'twoFactorAuthenticationSecret');

    expect(field).toBeDefined();
    expect(field).toMatchObject({ type: 'encrypted', readOnly: true });
  });

  it.each([
    'isTwoFactorAuthenticationEnabled',
    'twoFactorAuthenticationLastUsedStep',
    'twoFactorAuthenticationFailedAttempts',
    'twoFactorAuthenticationLockedUntil',
    'twoFactorAuthenticationRecoveryCodes',
    'twoFactorAuthenticationChallengeHash',
    'twoFactorAuthenticationChallengeExpiresAt',
  ])('declares `%s` as readOnly: only the dedicated two-factor operations write it', (name) => {
    const field = IamUserFieldSchema.find((f) => f.name === name);

    expect(field).toMatchObject({ readOnly: true });
  });

  it('declares `rememberToken` as type: "secret" (BR-IAM-USER-001)', () => {
    const field = IamUserFieldSchema.find((f) => f.name === 'rememberToken');

    expect(field).toBeDefined();
    expect(field?.type).toBe('secret');
  });

  it('declares `password` as type: "password" (unchanged — hash-and-mask, not mask-only)', () => {
    const field = IamUserFieldSchema.find((f) => f.name === 'password');

    expect(field).toBeDefined();
    expect(field?.type).toBe('password');
  });
});
