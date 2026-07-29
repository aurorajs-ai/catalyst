/**
 * Tests for the widget-scope-deriver helper (task 1.1 — RED).
 *
 * The helper takes an array of full i18n keys and returns the distinct
 * first-segment scopes. Keys with no dot (global scope) are ignored.
 * Duplicates collapse to a single entry per scope.
 *
 * Each test is written to FAIL if the extraction logic is absent or broken.
 */
import { deriveScopes } from './widget-scope-deriver';

// ── A. Basic extraction ───────────────────────────────────────────────────────

describe('deriveScopes — basic extraction', () => {
  it('returns the first dot-segment as the scope for a simple namespaced key', () => {
    const result = deriveScopes(['o-auth.access-token.Token']);
    expect(result).toEqual(['o-auth']);
  });

  it('returns multiple distinct scopes from mixed keys', () => {
    const result = deriveScopes([
      'o-auth.access-token.Token',
      'iam.account.Type',
      'dashboard.widgets.SeeFullList',
    ]);
    // Order is not guaranteed; sort for comparison
    expect([...result].sort()).toEqual(['dashboard', 'iam', 'o-auth']);
  });
});

// ── B. Keyless / global keys are ignored ─────────────────────────────────────

describe('deriveScopes — keyless / global keys are ignored', () => {
  it('ignores keys that have no dot separator (global scope)', () => {
    const result = deriveScopes(['Cancel', 'Delete', 'Create']);
    expect(result).toEqual([]);
  });

  it('ignores global keys mixed with scoped keys', () => {
    const result = deriveScopes(['Cancel', 'iam.account.Name', 'Delete']);
    expect(result).toEqual(['iam']);
  });
});

// ── C. Duplicates collapse ────────────────────────────────────────────────────

describe('deriveScopes — duplicates collapse', () => {
  it('returns a single scope entry when multiple keys share the same scope', () => {
    const result = deriveScopes([
      'o-auth.access-token.Token',
      'o-auth.access-token.RowId',
      'o-auth.client.GrantType.AUTHORIZATION_CODE',
    ]);
    expect(result).toEqual(['o-auth']);
  });

  it('returns distinct entries for each unique scope', () => {
    const keys = ['o-auth.access-token.Token', 'o-auth.access-token.IsRevoked', 'iam.account.Type'];
    const result = deriveScopes(keys);
    expect([...result].sort()).toEqual(['iam', 'o-auth']);
  });
});

// ── D. Empty input ────────────────────────────────────────────────────────────

describe('deriveScopes — empty input', () => {
  it('returns an empty array when given no keys', () => {
    expect(deriveScopes([])).toEqual([]);
  });

  it('returns an empty array when all keys are global (no dot)', () => {
    expect(deriveScopes(['Cancel', 'Save', 'Delete'])).toEqual([]);
  });
});

// ── E. Preserves hyphenated scope names ──────────────────────────────────────

describe('deriveScopes — preserves hyphenated scope names', () => {
  it('treats the entire first segment (including hyphens) as the scope name', () => {
    const result = deriveScopes(['o-auth.client.GrantType.AUTHORIZATION_CODE']);
    // The scope is "o-auth", not "o" — must NOT split on hyphens inside a segment.
    expect(result).toEqual(['o-auth']);
    expect(result).not.toContain('o');
  });
});
