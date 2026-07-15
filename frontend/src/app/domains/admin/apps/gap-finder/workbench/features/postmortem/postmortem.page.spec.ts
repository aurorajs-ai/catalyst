/**
 * TDD spec for `PostMortemPage` (V6, design D7). Mirrors `decisions.page.spec.ts`'s Apollo-mocking
 * pattern: real child components, mocked `Apollo`, no network. Focuses on the state derivation
 * wiring (loading -> empty/normal/error) since the aggregation math itself is unit-tested at the
 * pure-evaluator level (backend) and the derive level (`postmortem.derive.spec.ts`).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { GapFinderPostMortem } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import PostMortemPage from './postmortem.page';

const EMPTY_RESULT: GapFinderPostMortem = {
  omissionCostByCategory: [],
  waitEfficacy: { reachedExecuted: 0, reachedNotExecuted: 0, notReached: 0 },
  positionsPnl: {
    overall: { meanRealizedPnlPct: null, n: 0, alphaVsSectorPct: null, alphaVsMarketPct: null },
    byExitReason: [],
  },
  postSaleReturn: { meanDeltaPct: null, n: 0 },
  hitRateByVerdict: [],
} as unknown as GapFinderPostMortem;

function setupPage(queryFn: ReturnType<typeof vi.fn>) {
  TestBed.configureTestingModule({
    imports: [
      PostMortemPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      { provide: Apollo, useValue: { query: queryFn } },
      // The error state now renders a real `[routerLink]` (`healthUrl`, task 11.1) — RouterLink's
      // factory requires `ActivatedRoute` in DI, same stub pattern as `backtesting.page.spec.ts`.
      { provide: ActivatedRoute, useValue: {} },
    ],
  });

  const fixture = TestBed.createComponent(PostMortemPage);
  fixture.detectChanges();
  return fixture;
}

describe('PostMortemPage', () => {
  it('derives "empty" when the query resolves with no matured data anywhere (honest, not an error)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderPostMortem: EMPTY_RESULT } }));
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('empty');
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it('derives "normal" once the query resolves with at least one matured bucket', () => {
    const queryFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderPostMortem: {
            ...EMPTY_RESULT,
            omissionCostByCategory: [{ discardCategory: 'DEBT', meanReturnPct: 10, n: 1 }],
          },
        },
      }),
    );
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('normal');
  });

  it('derives "error" when the query fails, and load() re-fetches (retry wiring)', () => {
    const queryFn = vi.fn().mockReturnValue(throwError(() => new Error('boom')));
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('error');

    queryFn.mockReturnValue(of({ data: { gapFinderPostMortem: EMPTY_RESULT } }));
    fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.componentInstance.state()).toBe('empty');
  });

  it('binds [healthLinkLabel] on the error shell (F5) — never the hardcoded Spanish shell default', () => {
    const queryFn = vi.fn().mockReturnValue(throwError(() => new Error('boom')));
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('error');
    // langs: { en: {}, es: {} } — a missing translation renders the KEY itself; if the binding
    // were absent, the shell's hardcoded Spanish default ('Ver salud del sistema') would show
    // instead regardless of locale, which is exactly the bug this test guards against.
    expect(fixture.nativeElement.textContent).toContain('gap-finder.workbench.SystemHealthLink');
  });

  it('fetches with fetchPolicy: network-only (a cached post-mortem would lie)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderPostMortem: EMPTY_RESULT } }));
    setupPage(queryFn);

    const [options] = queryFn.mock.calls[0];
    expect(options.fetchPolicy).toBe('network-only');
  });
});
