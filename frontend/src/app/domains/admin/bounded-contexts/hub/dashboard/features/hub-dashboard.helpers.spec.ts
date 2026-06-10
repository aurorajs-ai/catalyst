/**
 * TDD spec for hub-dashboard.helpers.ts pure functions.
 */
import { sortAppsBySort, sortAppsWithPreferences } from './hub-dashboard.helpers';
import type { HubApp, HubAppPreference } from '@src/src/app/aurora.types';

function makeApp(overrides: Partial<HubApp>): HubApp {
  return {
    __typename: 'HubApp',
    id: 'test-id',
    rowId: 1,
    code: 'test',
    name: 'Test App',
    applicationId: 'test-application-id',
    description: null,
    url: 'https://test.example.com',
    icon: null,
    color: null,
    sort: null,
    isActive: true,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  };
}

// ── sortAppsWithPreferences ───────────────────────────────────────────────────

function makePreference(overrides: Partial<HubAppPreference>): HubAppPreference {
  return {
    __typename: 'HubAppPreference',
    appId: 'test-id',
    isFavorite: false,
    sort: null,
    ...overrides,
  };
}

describe('sortAppsWithPreferences — favorites before non-favorites', () => {
  it('places apps whose preference row has isFavorite=true before non-favorites', () => {
    const appA = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });
    const appB = makeApp({ id: 'b', code: 'b', name: 'B', sort: 2 });
    const appC = makeApp({ id: 'c', code: 'c', name: 'C', sort: 3 });

    const preferences = [
      makePreference({ appId: 'b', isFavorite: true, sort: 1 }),
    ];

    const result = sortAppsWithPreferences([appA, appB, appC], preferences);

    expect(result[0].id).toBe('b');
    expect(result.slice(1).map((a) => a.id)).not.toContain('b');
  });

  it('non-favorite apps come after all favorites', () => {
    const appA = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });
    const appB = makeApp({ id: 'b', code: 'b', name: 'B', sort: 2 });
    const appC = makeApp({ id: 'c', code: 'c', name: 'C', sort: null });

    const preferences = [
      makePreference({ appId: 'a', isFavorite: true, sort: 0 }),
      makePreference({ appId: 'b', isFavorite: true, sort: 1 }),
    ];

    const result = sortAppsWithPreferences([appA, appB, appC], preferences);

    expect(result[result.length - 1].id).toBe('c');
  });
});

describe('sortAppsWithPreferences — personal sort within favorites group', () => {
  it('orders favorites by their personal pivot.sort ascending', () => {
    const appA = makeApp({ id: 'a', code: 'a', name: 'A', sort: 10 });
    const appB = makeApp({ id: 'b', code: 'b', name: 'B', sort: 20 });
    const appC = makeApp({ id: 'c', code: 'c', name: 'C', sort: 5 });

    const preferences = [
      makePreference({ appId: 'a', isFavorite: true, sort: 2 }),
      makePreference({ appId: 'b', isFavorite: true, sort: 0 }),
      makePreference({ appId: 'c', isFavorite: true, sort: 1 }),
    ];

    // B(pivot.sort=0) < C(pivot.sort=1) < A(pivot.sort=2)
    const result = sortAppsWithPreferences([appA, appB, appC], preferences);

    expect(result.map((a) => a.id)).toEqual(['b', 'c', 'a']);
  });

  it('uses HubApp.sort as fallback for favorites with no personal sort (null pivot.sort)', () => {
    const appA = makeApp({ id: 'a', code: 'a', name: 'A', sort: 3 });
    const appB = makeApp({ id: 'b', code: 'b', name: 'B', sort: 1 });
    const appC = makeApp({ id: 'c', code: 'c', name: 'C', sort: 2 });

    const preferences = [
      makePreference({ appId: 'a', isFavorite: true, sort: null }),
      makePreference({ appId: 'b', isFavorite: true, sort: null }),
      makePreference({ appId: 'c', isFavorite: true, sort: null }),
    ];

    // All pivot.sort=null → fall back to HubApp.sort: B(1) < C(2) < A(3)
    const result = sortAppsWithPreferences([appA, appB, appC], preferences);

    expect(result.map((a) => a.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('sortAppsWithPreferences — non-favorites fallback to sortAppsBySort', () => {
  it('orders non-favorites by their global HubApp.sort (nulls last)', () => {
    const appA = makeApp({ id: 'a', code: 'a', name: 'A', sort: 3 });
    const appB = makeApp({ id: 'b', code: 'b', name: 'B', sort: 1 });
    const appC = makeApp({ id: 'c', code: 'c', name: 'C', sort: null });

    const result = sortAppsWithPreferences([appA, appB, appC], []);

    expect(result.map((a) => a.id)).toEqual(['b', 'a', 'c']);
  });

  it('apps with no preference row are treated as non-favorites', () => {
    const appA = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });
    const appB = makeApp({ id: 'b', code: 'b', name: 'B', sort: 2 });

    // No preferences supplied — both are non-favorites
    const result = sortAppsWithPreferences([appA, appB], []);

    expect(result.map((a) => a.id)).toEqual(['a', 'b']);
  });
});

describe('sortAppsWithPreferences — does not mutate input arrays', () => {
  it('returns a new array without modifying the original apps array', () => {
    const apps = [
      makeApp({ id: 'a', code: 'a', name: 'A', sort: 2 }),
      makeApp({ id: 'b', code: 'b', name: 'B', sort: 1 }),
    ];
    const original = [...apps];
    const prefs: HubAppPreference[] = [];

    sortAppsWithPreferences(apps, prefs);

    expect(apps.map((a) => a.id)).toEqual(original.map((a) => a.id));
  });
});

// ── sortAppsBySort — stability for equal non-null values ─────────────────────

describe('sortAppsBySort — stability for equal non-null values', () => {
  it('preserves relative insertion order for apps with identical non-null sort values', () => {
    // B(1) then A(1) then C(0): C should be first (sort=0), then B and A in original order.
    const apps = [
      makeApp({ code: 'b', name: 'B', sort: 1 }),
      makeApp({ code: 'a', name: 'A', sort: 1 }),
      makeApp({ code: 'c', name: 'C', sort: 0 }),
    ];

    const result = sortAppsBySort(apps);

    // C comes first (sort=0 < 1), then B before A because B appeared before A in input.
    // This test FAILS if the comparator does not preserve insertion order for equal values.
    expect(result.map((app) => app.name)).toEqual(['C', 'B', 'A']);
  });
});
