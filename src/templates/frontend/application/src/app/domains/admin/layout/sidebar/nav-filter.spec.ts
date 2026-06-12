/**
 * Tests for `filterNavItems` — the pure function that maps nav items + a permission set
 * to the visible items for the current session (design D4, D5).
 *
 * Table-driven over the complete D5 semantics:
 *   1. Untagged item is always visible.
 *   2. Tagged item visible only when the permission is held.
 *   3. Group hidden when its permission is absent.
 *   4. Group hidden when its permission is held but ALL children are filtered out.
 *   5. Group shown with only its permitted children (partial children case).
 *   6. Nothing permission-dependent rendered while permissionsLoaded=false (readiness gate).
 *
 * Every row must FAIL if the corresponding branch is inverted.
 */
import '@angular/compiler';
import { filterNavItems } from './nav-filter';
import type { NavItem } from './types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const untaggedItem: NavItem = {
  title: 'IAM',
  translation: 'navigation.IAM',
  url: '/iam',
  icon: 'lucideUsers',
  items: [
    { title: 'Users', translation: 'navigation.Users', url: '/iam/users' },
  ],
};

const hubGroup: NavItem = {
  title: 'Hub',
  translation: 'navigation.Hub',
  url: '/hub',
  icon: 'lucideLayoutGrid',
  permission: 'hub.access',
  items: [
    {
      title: 'Dashboard',
      translation: 'navigation.HubDashboard',
      url: '/hub/dashboard',
      permission: 'hub.dashboard.access',
    },
    {
      title: 'Apps',
      translation: 'navigation.Apps',
      url: '/hub/app',
      permission: 'hub.app.get',
    },
  ],
};

// ── 1. Untagged item is always visible ───────────────────────────────────────

describe('filterNavItems — untagged items are always visible', () => {
  it('shows an untagged NavItem regardless of the permission set (empty)', () => {
    const result = filterNavItems([untaggedItem], [], true);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('IAM');
  });

  it('shows an untagged NavItem regardless of the permission set (populated)', () => {
    const result = filterNavItems([untaggedItem], ['hub.access'], true);
    expect(result).toHaveLength(1);
  });

  it('shows an untagged group AND keeps its untagged children (backwards compat)', () => {
    const result = filterNavItems([untaggedItem], [], true);
    expect(result[0].items).toHaveLength(1);
  });
});

// ── 2. Tagged item visible only when the permission is held ──────────────────

describe('filterNavItems — tagged item visibility', () => {
  const taggedItem: NavItem = {
    title: 'TaggedPage',
    translation: 'navigation.Tagged',
    url: '/tagged',
    icon: 'lucideX',
    permission: 'tagged.access',
  };

  it('shows a tagged item when the permission IS held', () => {
    const result = filterNavItems([taggedItem], ['tagged.access'], true);
    // If the filter were inverted, this would return 0 items → FAILS.
    expect(result).toHaveLength(1);
  });

  it('hides a tagged item when the permission is NOT held', () => {
    const result = filterNavItems([taggedItem], [], true);
    // If the filter were removed (always show), this would return 1 item → FAILS.
    expect(result).toHaveLength(0);
  });

  it('hides a tagged item when a DIFFERENT permission is held', () => {
    const result = filterNavItems([taggedItem], ['hub.access'], true);
    expect(result).toHaveLength(0);
  });
});

// ── 3. Group hidden when its permission is absent ────────────────────────────

describe('filterNavItems — group gated by group permission', () => {
  it('hides the hub group when hub.access is NOT held', () => {
    const result = filterNavItems([hubGroup], [], true);
    // If group permission check were skipped, the group would appear → FAILS.
    expect(result).toHaveLength(0);
  });

  it('hides the hub group when only child permissions are held but not the group permission', () => {
    const result = filterNavItems([hubGroup], ['hub.dashboard.access', 'hub.app.get'], true);
    // Group requires hub.access — children permissions alone are not enough → FAILS if wrong.
    expect(result).toHaveLength(0);
  });
});

// ── 4. Group hidden when permission is held but ALL children are filtered out ─

describe('filterNavItems — empty group is hidden even when group permission is held', () => {
  it('hides the hub group when hub.access is held but neither child permission is held', () => {
    const result = filterNavItems([hubGroup], ['hub.access'], true);
    // hub.access is held, but hub.dashboard.access and hub.app.get are not.
    // An empty group must not be shown — if D5 "no children" rule is missing → FAILS.
    expect(result).toHaveLength(0);
  });
});

// ── 5. Group shown with only its permitted children (partial) ────────────────

describe('filterNavItems — group shows only permitted children', () => {
  it('shows the hub group with only Dashboard when only hub.dashboard.access is held', () => {
    const result = filterNavItems([hubGroup], ['hub.access', 'hub.dashboard.access'], true);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Hub');
    expect(result[0].items).toHaveLength(1);
    expect(result[0].items![0].title).toBe('Dashboard');
  });

  it('shows the hub group with only Apps when only hub.app.get is held', () => {
    const result = filterNavItems([hubGroup], ['hub.access', 'hub.app.get'], true);
    expect(result).toHaveLength(1);
    expect(result[0].items).toHaveLength(1);
    expect(result[0].items![0].title).toBe('Apps');
  });

  it('shows the hub group with both children when all permissions are held', () => {
    const result = filterNavItems(
      [hubGroup],
      ['hub.access', 'hub.dashboard.access', 'hub.app.get'],
      true,
    );
    expect(result).toHaveLength(1);
    expect(result[0].items).toHaveLength(2);
  });
});

// ── 6. Readiness gate: nothing rendered while permissionsLoaded=false ─────────

describe('filterNavItems — readiness gate (permissionsLoaded=false)', () => {
  it('hides tagged items while permissions are loading (permissionsLoaded=false)', () => {
    const result = filterNavItems(
      [hubGroup],
      ['hub.access', 'hub.dashboard.access', 'hub.app.get'],
      false, // not yet loaded
    );
    // Even with a fully-stocked permission set, tagged items are hidden while loading.
    // If the readiness gate were removed, hub group would appear → FAILS.
    expect(result).toHaveLength(0);
  });

  it('shows untagged items even while permissions are loading', () => {
    // Untagged items are backwards-compatible and not gated by readiness.
    const result = filterNavItems([untaggedItem], [], false);
    expect(result).toHaveLength(1);
  });

  it('shows tagged items once permissions resolve (loaded=true)', () => {
    // Smoke test to confirm the readiness transition works.
    const result = filterNavItems(
      [hubGroup],
      ['hub.access', 'hub.dashboard.access'],
      true, // now loaded
    );
    expect(result).toHaveLength(1);
  });
});

// ── Mixed nav (untagged + tagged together) ───────────────────────────────────

describe('filterNavItems — mixed untagged and tagged items', () => {
  it('shows untagged items and hides tagged items when permissions not loaded', () => {
    const nav = [untaggedItem, hubGroup];
    const result = filterNavItems(nav, [], false);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('IAM');
  });

  it('shows untagged items alongside permitted tagged items when loaded', () => {
    const nav = [untaggedItem, hubGroup];
    const result = filterNavItems(
      nav,
      ['hub.access', 'hub.dashboard.access'],
      true,
    );
    // IAM (untagged) + Hub (tagged, permission held) = 2
    expect(result).toHaveLength(2);
  });
});
