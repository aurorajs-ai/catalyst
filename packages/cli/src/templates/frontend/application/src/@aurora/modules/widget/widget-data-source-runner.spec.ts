/**
 * Tests for `runWidgetDataSource` — the data-source runner (task 1.3).
 *
 * The runner executes a `WidgetDataSource<T>` and exposes normalized
 * `loading / value / error` signals. It supports two kinds:
 *
 *   1. `graphql` — declarative: document + variables + map. Runner uses Apollo
 *      via `inject(Apollo)`, so we use `TestBed` + a mock `Apollo` service.
 *   2. `observable` — escape hatch: arbitrary `Observable<T>`.
 *
 * Scenarios tested:
 *   A. Observable source → value lands in the `value` signal.
 *   B. Observable source — loading starts true, then false once value arrives.
 *   C. Observable source — error path sets `error` signal.
 *   D. GraphQL source → `document` is passed to Apollo; mapped result lands in `value`.
 *   E. GraphQL source — loading starts true, then false once resolved.
 *   F. GraphQL source — Apollo error sets `error` signal.
 *
 * Every assertion is designed to FAIL if the corresponding logic is inverted
 * or removed (loading stays true, error not surfaced, map skipped, etc.).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import type { WidgetDataSource } from './widget-data-source';
import { runWidgetDataSource } from './widget-data-source-runner';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Minimal DocumentNode stub (just enough for identity checks). */
const STUB_DOCUMENT = { kind: 'Document', definitions: [] } as unknown as DocumentNode;

/** Stub Apollo that records query calls and returns a controlled observable. */
function makeApolloMock(response$: Observable<unknown>): { query: ReturnType<typeof vi.fn> } {
  return {
    query: vi.fn().mockReturnValue(response$),
  };
}

// ── A. Observable source — value ─────────────────────────────────────────────

describe('runWidgetDataSource — observable source, value', () => {
  it('emits the observable value into the value signal', () => {
    TestBed.configureTestingModule({});

    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => of(42),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // If the runner never subscribed or never wrote to value, this would fail.
    expect(runner.value()).toBe(42);
  });

  it('emits a string value from an observable source', () => {
    TestBed.configureTestingModule({});

    const source: WidgetDataSource<string> = {
      kind: 'observable',
      connect: () => of('hello'),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    expect(runner.value()).toBe('hello');
  });
});

// ── B. Observable source — loading lifecycle ─────────────────────────────────

describe('runWidgetDataSource — observable source, loading lifecycle', () => {
  it('loading is false once the observable completes synchronously', () => {
    TestBed.configureTestingModule({});

    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => of(1),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // Synchronous `of(1)` completes immediately — loading must not stay stuck.
    // If loading were never set to false, this would fail.
    expect(runner.loading()).toBe(false);
  });

  it('loading remains true while a deferred observable has not emitted', () => {
    TestBed.configureTestingModule({});

    const subject = new Subject<number>();
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => subject.asObservable(),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // Nothing emitted yet — runner should be loading.
    // If loading defaulted to false and was never set true, this would fail.
    expect(runner.loading()).toBe(true);
    expect(runner.value()).toBeNull();

    // Emit the value — loading must drop to false.
    subject.next(99);
    expect(runner.loading()).toBe(false);
    expect(runner.value()).toBe(99);
  });
});

// ── C. Observable source — error path ────────────────────────────────────────

describe('runWidgetDataSource — observable source, error', () => {
  it('sets the error signal when the observable errors', () => {
    TestBed.configureTestingModule({});

    const expectedError = new Error('network failure');
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => throwError(() => expectedError),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // If errors were swallowed and never surfaced, this would fail.
    expect(runner.error()).toBe(expectedError);
    expect(runner.loading()).toBe(false);
    expect(runner.value()).toBeNull();
  });
});

// ── D. GraphQL source — mapped value ─────────────────────────────────────────

describe('runWidgetDataSource — graphql source, mapped value', () => {
  it('passes the document to Apollo and applies the map function', () => {
    const rawResponse = { data: { iamAccounts: { total: 7, count: 7, rows: [] } } };
    const apollo = makeApolloMock(of(rawResponse));

    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: apollo }],
    });

    const source: WidgetDataSource<number> = {
      kind: 'graphql',
      document: STUB_DOCUMENT,
      variables: { query: { offset: 0, limit: 0 } },
      // raw = result.data = { iamAccounts: { total: 7, … } }; drill into the key.
      map: (raw) => (raw as typeof rawResponse.data).iamAccounts.total,
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // If map were never called, value would be the raw object, not 7.
    expect(runner.value()).toBe(7);
    // Apollo.query should have been called with our document.
    expect(apollo.query).toHaveBeenCalledWith(expect.objectContaining({ query: STUB_DOCUMENT }));
  });

  it('forwards variables to the Apollo call', () => {
    const apollo = makeApolloMock(of({ data: { result: 3 } }));

    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: apollo }],
    });

    const variables = { query: { offset: 0, limit: 0 } };
    const source: WidgetDataSource<number> = {
      kind: 'graphql',
      document: STUB_DOCUMENT,
      variables,
      map: () => 3,
    };

    TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    expect(apollo.query).toHaveBeenCalledWith(expect.objectContaining({ variables }));
  });
});

// ── E. GraphQL source — loading lifecycle ────────────────────────────────────

describe('runWidgetDataSource — graphql source, loading lifecycle', () => {
  it('loading is false once Apollo resolves synchronously', () => {
    const apollo = makeApolloMock(of({ data: {} }));

    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: apollo }],
    });

    const source: WidgetDataSource<null> = {
      kind: 'graphql',
      document: STUB_DOCUMENT,
      map: () => null,
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    expect(runner.loading()).toBe(false);
  });
});

// ── F. GraphQL source — error path ───────────────────────────────────────────

describe('runWidgetDataSource — graphql source, error', () => {
  it('sets the error signal when Apollo throws', () => {
    const apolloError = new Error('GraphQL error');
    const apollo = makeApolloMock(throwError(() => apolloError));

    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: apollo }],
    });

    const source: WidgetDataSource<number> = {
      kind: 'graphql',
      document: STUB_DOCUMENT,
      map: () => 0,
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // If errors were swallowed and loading never cleared, both would fail.
    expect(runner.error()).toBe(apolloError);
    expect(runner.loading()).toBe(false);
  });
});

// ── G. Unsubscribe — calling unsubscribe() stops further emissions ────────────

describe('runWidgetDataSource — unsubscribe() stops emissions', () => {
  it('calling unsubscribe() means late Subject emissions do not update value', () => {
    TestBed.configureTestingModule({});

    const subject = new Subject<number>();
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => subject.asObservable(),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // First emission before unsubscribe — value should update.
    subject.next(10);
    expect(runner.value()).toBe(10);

    // Unsubscribe — the returned state exposes the method.
    runner.unsubscribe();

    // Late emission after unsubscribe must NOT update the value signal.
    // If unsubscribe() were a no-op, this would still be 10 after next emission to 99,
    // but the test asserts it stays at 10 — any late write would FAIL this test when
    // we check it remains at 10 without the new value arriving.
    subject.next(99);
    expect(runner.value()).toBe(10); // must NOT have updated to 99
  });

  it('the returned state has an unsubscribe method', () => {
    TestBed.configureTestingModule({});

    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => new Subject<number>().asObservable(),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // If unsubscribe were not on the interface this would be a TS / runtime error.
    expect(typeof runner.unsubscribe).toBe('function');
  });
});

// ── H. DestroyRef teardown — Subject has no observers after unsubscribe ───────

describe('runWidgetDataSource — Subject loses observer after unsubscribe', () => {
  it('Subject.observed becomes false after unsubscribe() is called', () => {
    TestBed.configureTestingModule({});

    const subject = new Subject<number>();
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => subject.asObservable(),
    };

    const runner = TestBed.runInInjectionContext(() => runWidgetDataSource(source));

    // The runner subscribed — subject must have observers.
    expect(subject.observed).toBe(true);

    runner.unsubscribe();

    // After unsubscribe the Subject should have no active observers.
    // If unsubscribe() did nothing, observed would remain true → FAILS.
    expect(subject.observed).toBe(false);
  });
});
