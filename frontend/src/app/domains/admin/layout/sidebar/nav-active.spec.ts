/**
 * Tests for `nav-active` — the pure functions that decide which sidebar collapsible
 * is expanded for the current route.
 *
 * The load-bearing case is row 3: `/production-planning/product` is a TEXT prefix of
 * `/production-planning/production-order-header`, so a plain `startsWith` marked the
 * "Maestros" group active on the "Campañas" route. Matching must respect segment
 * boundaries.
 *
 * Two rows are the discriminating ones — they FAIL if the boundary check degrades back to a
 * plain `startsWith`: "text prefix on a different segment" here and "keeps a sibling group
 * closed" below. The rest pin the shapes that must keep working (exact match, descendant
 * route, query string, fragment, unrelated route).
 */
import '@angular/compiler';
import { hasActiveNavDescendant, isNavItemActive } from './nav-active';
import type { NavItem } from './types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const masterGroup: NavItem = {
  title: 'Master',
  translation: 'navigation.Master',
  url: '/production-planning/master',
  icon: 'lucideSettings',
  items: [
    {
      title: 'Products',
      translation: 'navigation.Products',
      url: '/production-planning/product',
    },
    {
      title: 'Rooms',
      translation: 'navigation.Rooms',
      url: '/production-planning/room',
    },
  ],
};

const productionPlanningGroup: NavItem = {
  title: 'ProductionPlanning',
  translation: 'navigation.ProductionPlanning',
  url: '/production-planning',
  icon: 'lucideFactory',
  items: [
    {
      title: 'ProductionOrderHeaders',
      translation: 'navigation.ProductionOrderHeaders',
      url: '/production-planning/production-order-header',
    },
    masterGroup,
  ],
};

// ── isNavItemActive ───────────────────────────────────────────────────────────

describe('isNavItemActive', () => {
  const cases: { name: string; currentUrl: string; itemUrl: string; expected: boolean }[] = [
    {
      name: 'exact match',
      currentUrl: '/production-planning/product',
      itemUrl: '/production-planning/product',
      expected: true,
    },
    {
      name: 'descendant route of the item',
      currentUrl: '/production-planning/product/edit/1',
      itemUrl: '/production-planning/product',
      expected: true,
    },
    {
      name: 'text prefix on a different segment is NOT a match',
      currentUrl: '/production-planning/production-order-header',
      itemUrl: '/production-planning/product',
      expected: false,
    },
    {
      name: 'query string is ignored',
      currentUrl: '/production-planning/product?page=2',
      itemUrl: '/production-planning/product',
      expected: true,
    },
    {
      name: 'fragment is ignored',
      currentUrl: '/production-planning/product#top',
      itemUrl: '/production-planning/product',
      expected: true,
    },
    {
      name: 'unrelated route',
      currentUrl: '/iam/account',
      itemUrl: '/production-planning/product',
      expected: false,
    },
  ];

  for (const { name, currentUrl, itemUrl, expected } of cases) {
    it(name, () => {
      expect(isNavItemActive(currentUrl, itemUrl)).toBe(expected);
    });
  }
});

// ── hasActiveNavDescendant ────────────────────────────────────────────────────

describe('hasActiveNavDescendant', () => {
  it('expands the group that owns the active route', () => {
    expect(hasActiveNavDescendant('/production-planning/product', masterGroup)).toBe(true);
  });

  it('expands an ancestor group through a nested child', () => {
    expect(hasActiveNavDescendant('/production-planning/room', productionPlanningGroup)).toBe(true);
  });

  it('keeps a sibling group closed when only a text prefix matches', () => {
    expect(
      hasActiveNavDescendant('/production-planning/production-order-header', masterGroup),
    ).toBe(false);
  });

  it('keeps an unrelated group closed', () => {
    expect(hasActiveNavDescendant('/iam/account', productionPlanningGroup)).toBe(false);
  });
});
