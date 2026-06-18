/**
 * Tests for `IamActiveAccountsStatWidget` (task 7.1).
 *
 * Scenarios tested:
 *   1. Renders the account count from the data-access layer.
 *   2. `refresh()` re-fetches the query (re-executes the pagination call).
 *   3. Satisfies `RefreshableWidget` interface (isRefreshable check).
 *
 * Strategy: stub Apollo so queryPaginate resolves synchronously in JSDOM.
 * No echarts/gridster involved — the stat widget is pure HTML + signals.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { isRefreshable } from '@aurora';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import IamActiveAccountsStatWidget from './iam-active-accounts-stat.widget';

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeApolloMock(total: number): Partial<Apollo> {
  return {
    query: vi.fn().mockReturnValue(
      of({
        data: { pagination: { total, rows: 0, count: 0 } },
        loading: false,
        networkStatus: 7,
      } as never),
    ),
  };
}

function setup(apolloMock: Partial<Apollo>): ComponentFixture<IamActiveAccountsStatWidget> {
  TestBed.configureTestingModule({
    imports: [IamActiveAccountsStatWidget],
    providers: [{ provide: Apollo, useValue: apolloMock }],
  });
  return TestBed.createComponent(IamActiveAccountsStatWidget);
}

// ── 1a. Renders the account count ─────────────────────────────────────────────

describe('IamActiveAccountsStatWidget — renders count (non-zero)', () => {
  let fixture: ComponentFixture<IamActiveAccountsStatWidget>;

  beforeEach(() => {
    fixture = setup(makeApolloMock(248));
  });

  it('displays the total from the pagination query', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    // Must contain the count value — if the query result were ignored, this fails.
    expect(text).toContain('248');
  });
});

// ── 1b. Zero count ────────────────────────────────────────────────────────────

describe('IamActiveAccountsStatWidget — renders count (zero)', () => {
  let fixture: ComponentFixture<IamActiveAccountsStatWidget>;

  beforeEach(() => {
    fixture = setup(makeApolloMock(0));
  });

  it('shows zero when the backend returns no results', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('0');
  });
});

// ── 2. refresh() re-fetches the query ─────────────────────────────────────────

describe('IamActiveAccountsStatWidget — refresh()', () => {
  it('calls Apollo.query again when refresh() is invoked', async () => {
    const apolloMock = makeApolloMock(10);
    const fixture = setup(apolloMock);
    fixture.detectChanges();
    await fixture.whenStable();

    const callsBefore = (apolloMock.query as ReturnType<typeof vi.fn>).mock.calls.length;
    fixture.componentInstance.refresh();
    fixture.detectChanges();
    await fixture.whenStable();

    const callsAfter = (apolloMock.query as ReturnType<typeof vi.fn>).mock.calls.length;
    // If refresh() did NOT re-fetch, call count would remain the same.
    expect(callsAfter).toBeGreaterThan(callsBefore);
  });

  it('updates the displayed count after refresh() with new data', async () => {
    const subject = new Subject<{
      data: { pagination: { total: number; rows: number; count: number } };
      loading: boolean;
      networkStatus: number;
    }>();
    const apolloMock: Partial<Apollo> = {
      query: vi
        .fn()
        .mockReturnValueOnce(subject.asObservable())
        .mockReturnValueOnce(
          of({
            data: { pagination: { total: 999, rows: 0, count: 0 } },
            loading: false,
            networkStatus: 7,
          } as never),
        ),
    };

    const fixture = setup(apolloMock);
    fixture.detectChanges();

    // Emit initial value
    subject.next({
      data: { pagination: { total: 1, rows: 0, count: 0 } },
      loading: false,
      networkStatus: 7,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.componentInstance.refresh();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    // After refresh the new count (999) must appear.
    expect(text).toContain('999');
  });
});

// ── 3. Satisfies RefreshableWidget interface ──────────────────────────────────

describe('IamActiveAccountsStatWidget — RefreshableWidget interface', () => {
  it('satisfies isRefreshable() so the tile chrome shows the refresh button', async () => {
    const fixture = setup(makeApolloMock(5));
    fixture.detectChanges();
    await fixture.whenStable();

    // The tile chrome calls isRefreshable(componentRef.instance) — must return true.
    expect(isRefreshable(fixture.componentInstance)).toBe(true);
  });
});
