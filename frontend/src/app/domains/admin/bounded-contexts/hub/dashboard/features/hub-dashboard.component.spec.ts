/**
 * TDD spec for HubDashboardComponent pure logic.
 * Tests the sort function: sort ascending with null values last.
 * The component's loading/empty-state rendering is tested in the describe blocks below
 * using a lightweight TestBed harness that mocks Apollo and Transloco.
 */
import { sortAppsBySort } from './hub-dashboard.helpers';
import type { HubApp } from '@src/src/app/aurora.types';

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

// ── HubDashboardComponent orchestration — TestBed harness ───────────────────
//
// Tests the fetchActiveApps() orchestration inside the component:
//   (a) loading() is true before the fetch resolves, false after success.
//   (b) On GraphQL error, loading() becomes false and the app list stays [].

import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, throwError } from 'rxjs';
import HubDashboardComponent from './hub-dashboard.component';

describe('HubDashboardComponent — fetchActiveApps orchestration', () => {
  function setupWithApollo(apolloQueryResult: ReturnType<typeof vi.fn>) {
    TestBed.configureTestingModule({
      imports: [
        HubDashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: Apollo, useValue: { query: apolloQueryResult } },
      ],
    });

    const fixture = TestBed.createComponent(HubDashboardComponent);
    const component = fixture.componentInstance;
    return { fixture, component };
  }

  it('(a) loading() starts true and transitions to false after the fetch succeeds', () => {
    const apolloQuerySpy = vi.fn().mockReturnValue(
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
    const apolloQuerySpy = vi.fn().mockReturnValue(
      throwError(() => new Error('GraphQL network error')),
    );

    const { component } = setupWithApollo(apolloQuerySpy);

    expect(component.loading()).toBe(true);

    TestBed.runInInjectionContext(() => component.ngOnInit());

    // Error branch: loading clears and app list stays empty.
    expect(component.loading()).toBe(false);
    expect(component.sortedApps()).toEqual([]);
  });
});
