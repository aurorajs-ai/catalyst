/**
 * TDD spec for HubLaunchpadComponent pure logic.
 * Tests the sort function: sort ascending with null values last.
 * The component's loading/empty-state rendering is tested in the describe blocks below
 * using a lightweight TestBed harness that mocks Apollo and Transloco.
 */
import type { HubApp } from '@src/src/app/aurora.types';
import { sortAppsBySort } from './hub-launchpad.helpers';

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

describe('sortAppsBySort', () => {
  it('sorts apps with lower sort values first', () => {
    const apps = [
      makeApp({ code: 'b', name: 'B', sort: 2 }),
      makeApp({ code: 'a', name: 'A', sort: 1 }),
      makeApp({ code: 'c', name: 'C', sort: 3 }),
    ];

    const result = sortAppsBySort(apps);

    const names = result.map((a) => a.name);
    expect(names).toEqual(['A', 'B', 'C']);
  });

  it('places apps with null sort after apps with explicit sort values', () => {
    const apps = [
      makeApp({ code: 'b', name: 'B', sort: null }),
      makeApp({ code: 'a', name: 'A', sort: 1 }),
      makeApp({ code: 'c', name: 'C', sort: 2 }),
    ];

    const result = sortAppsBySort(apps);

    const names = result.map((a) => a.name);
    expect(names[names.length - 1]).toBe('B');
  });

  it('places all null-sort apps at the end when multiple exist', () => {
    const apps = [
      makeApp({ code: 'b', name: 'B', sort: null }),
      makeApp({ code: 'c', name: 'C', sort: null }),
      makeApp({ code: 'a', name: 'A', sort: 1 }),
    ];

    const result = sortAppsBySort(apps);

    const names = result.map((a) => a.name);
    expect(names[0]).toBe('A');
    expect(names.slice(1)).toContain('B');
    expect(names.slice(1)).toContain('C');
  });

  it('returns empty array when input is empty', () => {
    const result = sortAppsBySort([]);
    expect(result).toEqual([]);
  });

  it('does not mutate the original array', () => {
    const original = [
      makeApp({ code: 'b', name: 'B', sort: 2 }),
      makeApp({ code: 'a', name: 'A', sort: 1 }),
    ];
    const originalOrder = original.map((a) => a.name);

    sortAppsBySort(original);

    expect(original.map((a) => a.name)).toEqual(originalOrder);
  });

  it('handles apps all with null sort by preserving relative order', () => {
    const apps = [
      makeApp({ code: 'a', name: 'A', sort: null }),
      makeApp({ code: 'b', name: 'B', sort: null }),
    ];

    const result = sortAppsBySort(apps);

    // All null — relative order preserved (stable sort).
    expect(result.map((a) => a.name)).toEqual(['A', 'B']);
  });
});

// ── HubLaunchpadComponent orchestration — TestBed harness ───────────────────
//
// Tests the fetchActiveApps() orchestration inside the component:
//   (a) loading() is true before the fetch resolves, false after success.
//   (b) On GraphQL error, loading() becomes false and the app list stays [].
// Tests the new preferences + optimistic behavior:
//   (c) preference map drives isFavoriteFor(appId).
//   (d) Optimistic toggle updates state; reverts on mutation error.
//   (e) Optimistic reorder updates order; reverts on mutation error.

import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import HubLaunchpadComponent from './hub-launchpad.component';

describe('HubLaunchpadComponent — fetchActiveApps orchestration', () => {
  function setupWithApollo(apolloQueryResult: ReturnType<typeof vi.fn>) {
    TestBed.configureTestingModule({
      imports: [
        HubLaunchpadComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: Apollo, useValue: { query: apolloQueryResult } }],
    });

    const fixture = TestBed.createComponent(HubLaunchpadComponent);
    const component = fixture.componentInstance;
    return { fixture, component };
  }

  it('(a) loading() starts true and transitions to false after the fetch succeeds', () => {
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValue(
        of({ data: { objects: [{ id: '1', name: 'App A', sort: 1, isActive: true }] } }),
      );

    const { component } = setupWithApollo(apolloQuerySpy);

    // Before ngOnInit: loading must be true (initial signal value).
    expect(component.loading()).toBe(true);

    // Trigger ngOnInit which calls fetchActiveApps.
    TestBed.runInInjectionContext(() => component.ngOnInit());

    // After the synchronous observable resolves: loading must be false.
    expect(component.loading()).toBe(false);
  });

  it('(b) loading() becomes false and sortedApps() is [] on GraphQL error (no stuck spinner)', () => {
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValue(throwError(() => new Error('GraphQL network error')));

    const { component } = setupWithApollo(apolloQuerySpy);

    expect(component.loading()).toBe(true);

    TestBed.runInInjectionContext(() => component.ngOnInit());

    // Error branch: loading clears and app list stays empty.
    expect(component.loading()).toBe(false);
    expect(component.sortedApps()).toEqual([]);
  });

  it('(c) fetches only active apps with the bare-eq DSL where (BR-HUB-APP-016 preserved)', () => {
    const apolloQuerySpy = vi.fn().mockReturnValue(of({ data: { objects: [] } }));
    const { component } = setupWithApollo(apolloQuerySpy);

    TestBed.runInInjectionContext(() => component.ngOnInit());

    // The apps fetch is the only apollo.query carrying variables.query.
    const appsCall = apolloQuerySpy.mock.calls.find((call) => call[0]?.variables?.query);
    // Exact canonical Aurora Query DSL where — a regression to the Sequelize
    // `[Operator.eq]` bracketed key FAILS this deep-equal.
    expect(appsCall?.[0].variables).toEqual({
      query: { where: { isActive: { eq: true } } },
    });
  });
});

// ── HubLaunchpadComponent — preferences + optimistic behavior ────────────────

describe('HubLaunchpadComponent — preference map', () => {
  const APP_A = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });
  const APP_B = makeApp({ id: 'b', code: 'b', name: 'B', sort: 2 });

  function setupWithPreferences(
    apolloQueryResults: ReturnType<typeof vi.fn>,
    apolloMutateSpy = vi.fn().mockReturnValue(of({ data: {} })),
  ) {
    TestBed.configureTestingModule({
      imports: [
        HubLaunchpadComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: Apollo,
          useValue: {
            query: apolloQueryResults,
            mutate: apolloMutateSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(HubLaunchpadComponent);
    const component = fixture.componentInstance;
    return { fixture, component, mutateSpy: apolloMutateSpy };
  }

  it('(c) isFavoriteFor returns true for apps whose preference has isFavorite=true', () => {
    // First call = getApps, second = my-preferences
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B] } }))
      .mockReturnValueOnce(of({ data: { objects: [{ appId: 'a', isFavorite: true, sort: 0 }] } }));

    const { component } = setupWithPreferences(apolloQuerySpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.isFavoriteFor('a')).toBe(true);
    expect(component.isFavoriteFor('b')).toBe(false);
  });
});

describe('HubLaunchpadComponent — optimistic toggle', () => {
  const APP_A = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });

  function setupWithPreferences(
    apolloQueryResults: ReturnType<typeof vi.fn>,
    apolloMutateSpy = vi.fn().mockReturnValue(of({ data: {} })),
  ) {
    TestBed.configureTestingModule({
      imports: [
        HubLaunchpadComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: Apollo,
          useValue: {
            query: apolloQueryResults,
            mutate: apolloMutateSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(HubLaunchpadComponent);
    const component = fixture.componentInstance;
    return { fixture, component, mutateSpy: apolloMutateSpy };
  }

  it('(d) optimistic toggle: state updates immediately before mutation resolves', () => {
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } })); // no preferences

    const mutateSpy = vi
      .fn()
      .mockReturnValue(of({ data: { hubToggleFavoriteApp: { appId: 'a', isFavorite: true } } }));
    const { component } = setupWithPreferences(apolloQuerySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    // Before toggle: not a favorite
    expect(component.isFavoriteFor('a')).toBe(false);

    TestBed.runInInjectionContext(() => component.toggleFavorite(APP_A));

    // After optimistic update: isFavorite is true
    expect(component.isFavoriteFor('a')).toBe(true);
    expect(mutateSpy).toHaveBeenCalledOnce();
  });

  it('(d-revert) optimistic toggle REVERTS to prior state when mutation errors', () => {
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    // Mutation fails
    const mutateSpy = vi.fn().mockReturnValue(throwError(() => new Error('network error')));
    const { component } = setupWithPreferences(apolloQuerySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.isFavoriteFor('a')).toBe(false);

    TestBed.runInInjectionContext(() => component.toggleFavorite(APP_A));

    // Revert: must go back to false.
    // This test FAILS if the revert logic is removed.
    expect(component.isFavoriteFor('a')).toBe(false);
  });
});

// ── FIX 4 frontend: optimistic toggle resets sort to null ──────────────────
// When an app moves from one group (favorites/others) to the other, its previous
// sort position is meaningless in the new group. The optimistic update must set
// sort: null so the app appears at the end of the new group.

describe('HubLaunchpadComponent — FIX 4: optimistic toggle resets sort', () => {
  const APP_A = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });

  function setupWithPreferences(
    apolloQueryResults: ReturnType<typeof vi.fn>,
    apolloMutateSpy = vi.fn().mockReturnValue(of({ data: {} })),
  ) {
    TestBed.configureTestingModule({
      imports: [
        HubLaunchpadComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: Apollo,
          useValue: {
            query: apolloQueryResults,
            mutate: apolloMutateSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(HubLaunchpadComponent);
    const component = fixture.componentInstance;
    return { fixture, component, mutateSpy: apolloMutateSpy };
  }

  it('resets sort to null in the optimistic update when flipping an existing preference', () => {
    // APP_A has a preference with sort=5 and isFavorite=true.
    // X1 and X2 have NO preference rows.
    //
    // Without the fix: after toggle, APP_A keeps personal sort=5 → goes into the
    // "withPersonal" bucket in sortWithPersonalFirst → appears FIRST in others group
    // (before X1/X2 which only have global sort).
    //
    // With the fix: APP_A's optimistic update sets sort=null → goes into "withoutPersonal"
    // → falls back to global HubApp.sort (1). X1 has global sort=0 → X1 sorts BEFORE APP_A.
    // APP_A will NOT be first.
    const APP_X1 = makeApp({ id: 'x1', code: 'x1', name: 'X1', sort: 0 });
    const APP_X2 = makeApp({ id: 'x2', code: 'x2', name: 'X2', sort: 2 });

    const apolloQuerySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_X1, APP_X2] } }))
      .mockReturnValueOnce(
        of({
          data: {
            objects: [{ __typename: 'HubAppPreference', appId: 'a', isFavorite: true, sort: 5 }],
          },
        }),
      );

    const mutateSpy = vi
      .fn()
      .mockReturnValue(of({ data: { hubToggleFavoriteApp: { appId: 'a', isFavorite: false } } }));
    const { component } = setupWithPreferences(apolloQuerySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    expect(component.isFavoriteFor('a')).toBe(true);

    TestBed.runInInjectionContext(() => component.toggleFavorite(APP_A));

    // After fix: APP_A moves to others with sort=null.
    // It falls back to global sort (1), while X1 has global sort 0, so X1 sorts first.
    expect(component.isFavoriteFor('a')).toBe(false);
    const otherIds = component.otherApps().map((a) => a.id);
    // X1 (global sort=0) must appear before APP_A (no personal sort, global sort=1)
    expect(otherIds.indexOf('x1')).toBeLessThan(otherIds.indexOf('a'));
    // Without fix (sort=5 stays), APP_A would be first: this assertion would fail.
    expect(otherIds[0]).not.toBe('a');
  });
});

describe('HubLaunchpadComponent — optimistic reorder', () => {
  const APP_A = makeApp({ id: 'a', code: 'a', name: 'A', sort: 1 });
  const APP_B = makeApp({ id: 'b', code: 'b', name: 'B', sort: 2 });
  const APP_C = makeApp({ id: 'c', code: 'c', name: 'C', sort: 3 });

  function setupWithPreferences(
    apolloQueryResults: ReturnType<typeof vi.fn>,
    apolloMutateSpy = vi.fn().mockReturnValue(of({ data: {} })),
  ) {
    TestBed.configureTestingModule({
      imports: [
        HubLaunchpadComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: Apollo,
          useValue: {
            query: apolloQueryResults,
            mutate: apolloMutateSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(HubLaunchpadComponent);
    const component = fixture.componentInstance;
    return { fixture, component, mutateSpy: apolloMutateSpy };
  }

  it('(e) optimistic reorder: applies new order immediately', () => {
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B, APP_C] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    const mutateSpy = vi.fn().mockReturnValue(of({ data: { hubReorderAppsApp: true } }));
    const { component } = setupWithPreferences(apolloQuerySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    // Reorder: move C to front [C, A, B]
    TestBed.runInInjectionContext(() => component.applyReorder([APP_C, APP_A, APP_B], false));

    const sortedIds = component.sortedApps().map((a) => a.id);
    // C is now first (personal sort 0), A second (sort 1), B last (sort 2)
    expect(sortedIds[0]).toBe('c');
    expect(mutateSpy).toHaveBeenCalledOnce();
  });

  it('(e-revert) optimistic reorder REVERTS to prior order when mutation errors', () => {
    const apolloQuerySpy = vi
      .fn()
      .mockReturnValueOnce(of({ data: { objects: [APP_A, APP_B, APP_C] } }))
      .mockReturnValueOnce(of({ data: { objects: [] } }));

    // Mutation fails
    const mutateSpy = vi.fn().mockReturnValue(throwError(() => new Error('network error')));
    const { component } = setupWithPreferences(apolloQuerySpy, mutateSpy);
    TestBed.runInInjectionContext(() => component.ngOnInit());

    const beforeIds = component.sortedApps().map((a) => a.id);

    TestBed.runInInjectionContext(() => component.applyReorder([APP_C, APP_A, APP_B], false));

    // Revert: must go back to original order.
    // This test FAILS if the revert logic is removed.
    const afterIds = component.sortedApps().map((a) => a.id);
    expect(afterIds).toEqual(beforeIds);
  });
});
