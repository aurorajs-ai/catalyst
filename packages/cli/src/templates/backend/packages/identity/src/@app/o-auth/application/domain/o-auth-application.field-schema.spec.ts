/**
 * Pin test for BR-OAUTH-APPLICATION-001 (F3 security review, S5 INFO).
 *
 * The guarantee "the OAuth application secret is never stored/returned in plaintext"
 * rests entirely on `type: 'password'` in this field schema — @Sanitize bcrypt-hashes
 * it on write, @Format masks it on read. That guarantee was, until this test, purely
 * declarative documentation (the rule cited it, but nothing failed if the schema
 * regressed). This test pins the field type so a future edit that drops or changes
 * it fails loudly instead of silently reopening the plaintext-secret hole.
 */
import { OAuthApplicationFieldSchema } from './o-auth-application.field-schema.js';

describe('OAuthApplicationFieldSchema', () => {
  it('declares `secret` as type: "password" (BR-OAUTH-APPLICATION-004)', () => {
    const secretField = OAuthApplicationFieldSchema.find((field) => field.name === 'secret');

    expect(secretField).toBeDefined();
    expect(secretField?.type).toBe('password');
  });
});
