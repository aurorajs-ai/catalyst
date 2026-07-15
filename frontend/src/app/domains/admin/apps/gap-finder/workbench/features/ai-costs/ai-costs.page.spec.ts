/**
 * TDD spec for `AiCostsPage` (V7, design D1/D6/D10). Mirrors `health.page.spec.ts`'s Apollo-mocking
 * pattern: real child components, mocked `Apollo`, no network. Focuses on state-derivation wiring
 * and the selector's mutate-then-refetch contract (design D6) — the aggregation math itself is
 * unit-tested at the pure-derive level (`ai-costs.derive.spec.ts`) and server-side (backend).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { GapFinderAiCosts } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import AiCostsPage from './ai-costs.page';

const EMPTY_RESULT: GapFinderAiCosts = {
  budget: { monthToDateUsd: 0, budgetUsd: null, unpricedCalls: 0 },
  monthlyProviderCosts: [],
  meanCostPerStudyUsd: null,
  meanCostPerStudyDeltaUsd: null,
  tasks: [],
  availableModels: [],
  totalCalls: 0,
} as unknown as GapFinderAiCosts;

const NON_EMPTY_RESULT: GapFinderAiCosts = {
  ...EMPTY_RESULT,
  budget: { monthToDateUsd: 30, budgetUsd: 100, unpricedCalls: 1 },
  totalCalls: 3,
  tasks: [
    {
      id: 'cfg-1',
      task: 'narrative',
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      monthCostUsd: 30,
      unitCostUsd: 10,
      unpricedCalls: 1,
    },
  ],
} as unknown as GapFinderAiCosts;

function setupPage(queryFn: ReturnType<typeof vi.fn>, mutateFn?: ReturnType<typeof vi.fn>) {
  TestBed.configureTestingModule({
    imports: [
      AiCostsPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [{ provide: Apollo, useValue: { query: queryFn, mutate: mutateFn ?? vi.fn() } }],
  });

  const fixture = TestBed.createComponent(AiCostsPage);
  return { fixture, component: fixture.componentInstance };
}

describe('AiCostsPage — state derivation', () => {
  it('derives "empty" when totalCalls === 0 — a LEGITIMATE empty state (design D10)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderAiCosts: EMPTY_RESULT } }));
    const { component } = setupPage(queryFn);

    expect(component.state()).toBe('empty');
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it('derives "normal" once the query resolves with usage', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderAiCosts: NON_EMPTY_RESULT } }));
    const { component } = setupPage(queryFn);

    expect(component.state()).toBe('normal');
  });

  it('derives "error" when the query fails, and load() re-fetches (retry wiring)', () => {
    const queryFn = vi.fn().mockReturnValue(throwError(() => new Error('boom')));
    const { component } = setupPage(queryFn);

    expect(component.state()).toBe('error');

    queryFn.mockReturnValue(of({ data: { gapFinderAiCosts: NON_EMPTY_RESULT } }));
    component.load();

    expect(component.state()).toBe('normal');
  });

  it('fetches with fetchPolicy: network-only (a cached cost snapshot would lie, design D10)', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderAiCosts: EMPTY_RESULT } }));
    setupPage(queryFn);

    const [options] = queryFn.mock.calls[0];
    expect(options.fetchPolicy).toBe('network-only');
  });
});

describe('AiCostsPage — selector edit (design D6, NOT optimistic)', () => {
  it('a successful edit mutates THEN refetches, applying the fresh aggregation', () => {
    const queryFn = vi
      .fn()
      .mockReturnValueOnce(of({ data: { gapFinderAiCosts: EMPTY_RESULT } }))
      .mockReturnValueOnce(of({ data: { gapFinderAiCosts: NON_EMPTY_RESULT } }));
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderUpdateAiTaskConfigById: { id: 'cfg-1', provider: 'openai', model: 'gpt-5' },
        },
      }),
    );
    const { component } = setupPage(queryFn, mutateFn);

    component.onModelSelected({ id: 'cfg-1', provider: 'openai', model: 'gpt-5' });

    expect(mutateFn).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenCalledTimes(2); // initial load + refetch after the mutation
    expect(component.aiCosts().totalCalls).toBe(3);
    expect(component.state()).toBe('normal');
  });

  it('a mutation failure surfaces the shell error state, never a silently stale view', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderAiCosts: NON_EMPTY_RESULT } }));
    const mutateFn = vi.fn().mockReturnValue(throwError(() => new Error('mutation failed')));
    const { component } = setupPage(queryFn, mutateFn);

    component.onModelSelected({ id: 'cfg-1', provider: 'openai', model: 'gpt-5' });

    expect(component.state()).toBe('error');
  });

  it('a mutation success but a FAILED refetch surfaces the error state — never a stale-cost/new-model mismatch (design D6)', () => {
    const queryFn = vi
      .fn()
      .mockReturnValueOnce(of({ data: { gapFinderAiCosts: NON_EMPTY_RESULT } }))
      .mockReturnValueOnce(throwError(() => new Error('refetch failed')));
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderUpdateAiTaskConfigById: { id: 'cfg-1', provider: 'openai', model: 'gpt-5' },
        },
      }),
    );
    const { component } = setupPage(queryFn, mutateFn);

    component.onModelSelected({ id: 'cfg-1', provider: 'openai', model: 'gpt-5' });

    expect(component.state()).toBe('error');
  });
});

describe('AiCostsPage — chart teardown (jsdom canvas limitation)', () => {
  it('renders the full "normal" state (including the ECharts stacked bars) without throwing', () => {
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderAiCosts: NON_EMPTY_RESULT } }));
    const { fixture } = setupPage(queryFn);

    fixture.detectChanges();

    // The chart (echarts/zrender) is content-projected unconditionally in "normal" state; jsdom
    // has no real canvas 2D context, so its teardown throws during the global TestBed fixture
    // cleanup. Destroy it here ourselves, swallowing that known, unrelated jsdom limitation —
    // same pattern as `evolution.page.spec.ts`'s "health link" test.
    try {
      fixture.destroy();
    } catch {
      // expected in jsdom — see comment above.
    }
  });
});
