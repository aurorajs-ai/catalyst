/**
 * Tests for `isSafeRedirectPath` — the shared safe-path check promoted from `login-form.ts`
 * (capability `frontend-role-ui-preferences`, "Only internal paths are accepted as a landing
 * route"). Every rejection/acceptance scenario the delta spec enumerates is covered here so the
 * SAME rule governs both the query-parameter redirect and the role-provided one.
 */
import { isSafeRedirectPath } from './safe-redirect-path';

describe('isSafeRedirectPath', () => {
  it('accepts an internal path starting with a single slash', () => {
    expect(isSafeRedirectPath('/iam/accounts')).toBe(true);
  });

  it('rejects an absolute http:// URL', () => {
    expect(isSafeRedirectPath('http://evil.example/x')).toBe(false);
  });

  it('rejects an absolute https:// URL', () => {
    expect(isSafeRedirectPath('https://external-app.example/portal')).toBe(false);
  });

  it('rejects a protocol-relative //host value', () => {
    expect(isSafeRedirectPath('//evil.example/steal')).toBe(false);
  });

  it('rejects a value containing a backslash', () => {
    expect(isSafeRedirectPath('/\\evil.example')).toBe(false);
  });

  it('rejects a relative value with no leading slash', () => {
    expect(isSafeRedirectPath('dashboard')).toBe(false);
  });

  it('rejects an empty string', () => {
    expect(isSafeRedirectPath('')).toBe(false);
  });

  it('rejects null', () => {
    expect(isSafeRedirectPath(null)).toBe(false);
  });
});
