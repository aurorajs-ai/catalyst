/**
 * Pin test for BR-IAM-USER-001 (mask-only analogue of BR-OAUTH-APPLICATION-001).
 *
 * The guarantee "twoFactorAuthenticationSecret and rememberToken are never returned on
 * any read surface" rests entirely on `type: 'secret'` in this field schema —
 * `SecretTypeHandler.format()` masks them on read (like `password`), but WITHOUT the
 * bcrypt hashing on write that `password` applies (a TOTP secret / remember token must
 * survive verbatim so a server-side flow can read it back). That guarantee was, until
 * this test, purely declarative documentation. This test pins both field types so a
 * future edit that regresses either back to `varchar` fails loudly instead of silently
 * re-opening the leak (proposal.md, design.md D1/D9).
 */
import { IamUserFieldSchema } from './iam-user.field-schema.js';

describe('IamUserFieldSchema', () => {
  it('declares `twoFactorAuthenticationSecret` as type: "secret" (BR-IAM-USER-001)', () => {
    const field = IamUserFieldSchema.find((f) => f.name === 'twoFactorAuthenticationSecret');

    expect(field).toBeDefined();
    expect(field?.type).toBe('secret');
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
