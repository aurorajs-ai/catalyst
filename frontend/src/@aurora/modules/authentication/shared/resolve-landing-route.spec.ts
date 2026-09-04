/**
 * Tests for the PURE landing-route resolution (capability `frontend-role-ui-preferences`,
 * "The landing route follows an explicit precedence" + "Only internal paths are accepted as a
 * landing route"). No Angular machinery: the precedence and the safe-path rejection are entirely
 * deterministic given the two candidate values, so this is the highest-value, cheapest test in
 * the whole capability — every scenario of the delta spec is expressed here directly.
 */
import { resolveLandingRoute } from './resolve-landing-route';

describe('resolveLandingRoute', () => {
  it('the explicit redirection wins over the role preference when both are valid', () => {
    const result = resolveLandingRoute({
      explicitRedirect: '/reports/overview',
      defaultRedirection: '/dashboard',
    });
    expect(result).toBe('/reports/overview');
  });

  it('the role redirection decides when there is no explicit one', () => {
    const result = resolveLandingRoute({ explicitRedirect: null, defaultRedirection: '/production' });
    expect(result).toBe('/production');
  });

  it('falls back to the application root when neither value is present', () => {
    const result = resolveLandingRoute({ explicitRedirect: null, defaultRedirection: null });
    expect(result).toBe('/');
  });

  it('falls back to the application root when the role redirection is null (no roles at all reads the same)', () => {
    const result = resolveLandingRoute({ explicitRedirect: null, defaultRedirection: null });
    expect(result).toBe('/');
  });

  it('ignores an external (http/https) role redirection and falls back to the application root', () => {
    const result = resolveLandingRoute({
      explicitRedirect: null,
      defaultRedirection: 'https://external-app.example/portal',
    });
    expect(result).toBe('/');
  });

  it('ignores a protocol-relative role redirection', () => {
    const result = resolveLandingRoute({
      explicitRedirect: null,
      defaultRedirection: '//evil.example/steal',
    });
    expect(result).toBe('/');
  });

  it('ignores a role redirection without a leading slash', () => {
    const result = resolveLandingRoute({ explicitRedirect: null, defaultRedirection: 'dashboard' });
    expect(result).toBe('/');
  });

  it('a rejected explicit redirection falls through to a valid role redirection', () => {
    const result = resolveLandingRoute({
      explicitRedirect: 'https://evil.example',
      defaultRedirection: '/dashboard',
    });
    expect(result).toBe('/dashboard');
  });

  it('a rejected explicit redirection AND a rejected role redirection both fall through to the root', () => {
    const result = resolveLandingRoute({
      explicitRedirect: '//evil.example',
      defaultRedirection: 'dashboard',
    });
    expect(result).toBe('/');
  });

  it('an empty-string explicit redirection is treated as absent, so the role preference decides', () => {
    const result = resolveLandingRoute({ explicitRedirect: '', defaultRedirection: '/production' });
    expect(result).toBe('/production');
  });
});
