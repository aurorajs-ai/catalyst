/**
 * Tests for `filterWidgets` — permission gating for dashboard widgets (task 3.3).
 *
 * Mirrors `nav-filter.spec.ts` semantics for the widget domain:
 *   1. Widget without a permission is always visible.
 *   2. Widget with a permission is visible only when the session holds it.
 *   3. Widget with a permission is hidden when the session lacks it.
 *   4. Readiness gate: tagged widgets hidden while permissionsLoaded=false.
 *   5. Untagged widgets always visible regardless of readiness.
 *
 * Every assertion must FAIL if the corresponding filter branch is inverted or removed.
 */
import '@angular/compiler';
import { Type } from '@angular/core';
import { vi } from 'vitest';
import type { AuroraWidgetDef } from './aurora-widget-def';
import { filterWidgets } from './widget-permission-filter';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeWidget = (id: string, permission?: string | string[]): AuroraWidgetDef => ({
  id,
  translation: `widgets.${id}`,
  iconUrl: 'https://example.test/icon.svg',
  permission,
  component: () => Promise.resolve({} as Type<unknown>),
  span: { minCols: 2, maxCols: 6, minRows: 2, maxRows: 4, defaultCols: 3, defaultRows: 2 },
});

const untaggedWidget = makeWidget('hub.launcher');
const taggedWidget = makeWidget('hub.stats', 'hub.stats.access');
const anotherTagged = makeWidget('iam.summary', 'iam.summary.access');

// ── 1. Untagged widget always visible ─────────────────────────────────────────

describe('filterWidgets — untagged widgets are always visible', () => {
  it('shows an untagged widget with an empty permission set', () => {
    const result = filterWidgets([untaggedWidget], [], true);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('hub.launcher');
  });

  it('shows an untagged widget when other permissions are held', () => {
    const result = filterWidgets([untaggedWidget], ['hub.stats.access'], true);
    expect(result).toHaveLength(1);
  });
});

// ── 2. Tagged widget visible when permission is held ─────────────────────────

describe('filterWidgets — tagged widget visibility', () => {
  it('shows a tagged widget when the session holds its permission', () => {
    const result = filterWidgets([taggedWidget], ['hub.stats.access'], true);
    // If filter were inverted, result would be 0 → FAILS.
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('hub.stats');
  });

  it('hides a tagged widget when the session lacks its permission', () => {
    const result = filterWidgets([taggedWidget], [], true);
    // If filter were removed (always show), result would be 1 → FAILS.
    expect(result).toHaveLength(0);
  });

  it('hides a tagged widget when a different permission is held', () => {
    const result = filterWidgets([taggedWidget], ['iam.summary.access'], true);
    expect(result).toHaveLength(0);
  });
});

// ── 3. Mixed list: untagged + tagged ─────────────────────────────────────────

describe('filterWidgets — mixed untagged and tagged', () => {
  it('shows untagged and hides tagged when session is empty', () => {
    const result = filterWidgets([untaggedWidget, taggedWidget], [], true);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('hub.launcher');
  });

  it('shows all widgets when all permissions are held', () => {
    const result = filterWidgets(
      [untaggedWidget, taggedWidget, anotherTagged],
      ['hub.stats.access', 'iam.summary.access'],
      true,
    );
    expect(result).toHaveLength(3);
  });
});

// ── 4. Readiness gate: tagged hidden while permissionsLoaded=false ────────────

describe('filterWidgets — readiness gate', () => {
  it('hides tagged widgets while permissionsLoaded is false', () => {
    const result = filterWidgets([taggedWidget], ['hub.stats.access'], false);
    // Even with matching permission, tagged widgets are hidden until loaded.
    expect(result).toHaveLength(0);
  });

  it('shows untagged widgets even when permissionsLoaded is false', () => {
    const result = filterWidgets([untaggedWidget], [], false);
    expect(result).toHaveLength(1);
  });

  it('shows tagged widgets once permissionsLoaded becomes true', () => {
    const result = filterWidgets([taggedWidget], ['hub.stats.access'], true);
    expect(result).toHaveLength(1);
  });
});

// ── 5. Array permission — require-all semantics (D5) ─────────────────────────

const multiPermWidget = makeWidget('invoice.summary', ['invoice.sum', 'feature.premium']);
const dualWidget = makeWidget('oauth.stats', ['invoice.sum', 'invoice.count']);

describe('filterWidgets — array permission require-all', () => {
  it('hides the widget when only one of two required permissions is held', () => {
    const result = filterWidgets([multiPermWidget], ['invoice.sum'], true);
    // Holding only one of the two → hidden. If any-one logic were used, result would be 1 → FAILS.
    expect(result).toHaveLength(0);
  });

  it('hides the widget when none of the required permissions is held', () => {
    const result = filterWidgets([multiPermWidget], [], true);
    expect(result).toHaveLength(0);
  });

  it('shows the widget when the session holds ALL required permissions', () => {
    const result = filterWidgets([dualWidget], ['invoice.sum', 'invoice.count'], true);
    // If any-one logic were used AND logic were inverted, result would be 0 → FAILS.
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('oauth.stats');
  });

  it('shows the widget when session holds all required plus extra permissions', () => {
    const result = filterWidgets(
      [dualWidget],
      ['invoice.sum', 'invoice.count', 'iam.account.get'],
      true,
    );
    expect(result).toHaveLength(1);
  });

  it('hides array-permission widget while permissionsLoaded is false', () => {
    const result = filterWidgets([dualWidget], ['invoice.sum', 'invoice.count'], false);
    // Readiness gate must apply to array permissions too.
    expect(result).toHaveLength(0);
  });

  it('existing single-string permission behavior is preserved alongside array ones', () => {
    const result = filterWidgets(
      [untaggedWidget, taggedWidget, dualWidget],
      ['hub.stats.access', 'invoice.sum', 'invoice.count'],
      true,
    );
    // untagged (no perm) + taggedWidget (single perm held) + dualWidget (both held) = 3
    expect(result).toHaveLength(3);
  });
});

// ── 6. permission: [] — empty array is treated as not gated (always visible) ──

const emptyPermWidget = makeWidget('test.empty', []);

describe('filterWidgets — permission: [] treated as not gated', () => {
  it('shows a widget with permission:[] even with an empty session (vacuous true)', () => {
    const result = filterWidgets([emptyPermWidget], [], true);
    // [] is vacuously true with .every() — the filter must treat it as not-gated.
    // If the filter hid this widget, result would be 0 → FAILS.
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('test.empty');
  });

  it('shows a widget with permission:[] even when permissionsLoaded is false', () => {
    // Empty-array widgets are treated as not-gated, so the readiness gate does not apply.
    const result = filterWidgets([emptyPermWidget], [], false);
    expect(result).toHaveLength(1);
  });
});

// ── 7. permission: [] — dev warning ──────────────────────────────────────────

describe('filterWidgets — permission: [] emits a dev warning', () => {
  it('calls console.warn once when a widget has permission:[] and isDevMode() is true', () => {
    // angular/core#isDevMode returns true in the Vitest/TestBed environment by default.
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    filterWidgets([emptyPermWidget], [], true);

    // If no warning were emitted, the spy would have 0 calls → FAILS.
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy.mock.calls[0][0]).toContain('test.empty');

    warnSpy.mockRestore();
  });
});
