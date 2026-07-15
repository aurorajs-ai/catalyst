/**
 * TDD spec for `HealthPage` (V8, design D5/D8). Mirrors `postmortem.page.spec.ts`'s Apollo-mocking
 * pattern: real child components, mocked `Apollo`, no network. Focuses on state-derivation wiring
 * and the refresh mutation's "repaint only sources[]" contract — the aggregation math itself is
 * unit-tested at the pure-derive level (`health.derive.spec.ts`) and server-side (backend).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { GapFinderSystemHealth } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import HealthPage from './health.page';

const EMPTY_RESULT: GapFinderSystemHealth = {
  sources: [
    {
      code: 'fmp',
      isActive: true,
      health: 'UNKNOWN',
      lastHealthcheck: null,
      lastLatencyMs: null,
      capabilities: ['fundamentals'],
    },
  ],
  crons: [
    {
      job: 'surveillance',
      cronExpression: '0 7 * * *',
      enabled: true,
      lastRunAt: null,
      lastResult: null,
      lastStatus: 'unknown',
    },
  ],
  pipeline: {
    stuckRuns: [],
    recentFailures: { count: 0, lastError: null },
    quarantine: { total: 0, groups: [] },
    fxFreshness: [],
  },
} as unknown as GapFinderSystemHealth;

function setupPage(queryFn: ReturnType<typeof vi.fn>, mutateFn?: ReturnType<typeof vi.fn>) {
  TestBed.configureTestingModule({
    imports: [
      HealthPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [{ provide: Apollo, useValue: { query: queryFn, mutate: mutateFn ?? vi.fn() } }],
  });

  const fixture = TestBed.createComponent(HealthPage);
  fixture.detectChanges();
  return fixture;
}

describe('HealthPage', () => {
  it('derives "normal" once the query resolves (no empty state for this view)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderSystemHealth: EMPTY_RESULT } }));
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('normal');
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it('derives "error" when the query fails, and load() re-fetches (retry wiring)', () => {
    const queryFn = vi.fn().mockReturnValue(throwError(() => new Error('boom')));
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('error');

    queryFn.mockReturnValue(of({ data: { gapFinderSystemHealth: EMPTY_RESULT } }));
    fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.componentInstance.state()).toBe('normal');
  });

  it('fetches with fetchPolicy: network-only (a cached health snapshot would lie)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderSystemHealth: EMPTY_RESULT } }));
    setupPage(queryFn);

    const [options] = queryFn.mock.calls[0];
    expect(options.fetchPolicy).toBe('network-only');
  });

  it('disables the refresh button while state() !== "normal" (F9 — it spends FMP/FRED budget)', () => {
    const queryFn = vi.fn().mockReturnValue(throwError(() => new Error('boom')));
    const fixture = setupPage(queryFn);

    expect(fixture.componentInstance.state()).toBe('error');
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.disabled).toBe(true);

    queryFn.mockReturnValue(of({ data: { gapFinderSystemHealth: EMPTY_RESULT } }));
    fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.componentInstance.state()).toBe('normal');
    expect(button.disabled).toBe(false);
  });

  it('derives pipelineIsClean via derivePipelineIsClean (F7) — an empty pipeline is clean', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderSystemHealth: EMPTY_RESULT } }));
    const fixture = setupPage(queryFn);

    expect(
      (
        fixture.componentInstance as unknown as { pipelineIsClean: () => boolean }
      ).pipelineIsClean(),
    ).toBe(true);
  });

  it('refresh() repaints ONLY sources[], leaving crons/pipeline untouched (design D5)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderSystemHealth: EMPTY_RESULT } }));
    const refreshedSources = [
      {
        code: 'fmp',
        isActive: true,
        health: 'HEALTHY',
        lastHealthcheck: '2026-07-14T12:00:00.000Z',
        lastLatencyMs: 200,
        capabilities: ['fundamentals'],
      },
    ];
    const mutateFn = vi
      .fn()
      .mockReturnValue(of({ data: { gapFinderRefreshSourceHealth: refreshedSources } }));
    const fixture = setupPage(queryFn, mutateFn);

    fixture.componentInstance.refresh();
    fixture.detectChanges();

    expect(mutateFn).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.systemHealth().sources[0].health).toBe('HEALTHY');
    expect(fixture.componentInstance.systemHealth().crons).toEqual(EMPTY_RESULT.crons);
    expect(fixture.componentInstance.systemHealth().pipeline).toEqual(EMPTY_RESULT.pipeline);
  });
});
