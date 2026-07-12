/**
 * TDD spec for `TriagePage`'s two GENERATED-mutation actions (design.md D4/D5) — pins the actual
 * payload shape sent to `gapFinderUpdateInvestmentIdeaById`, not just that "something" is called:
 *
 * - `onRestore` MUST send explicit `null` (never `undefined`) for the three discard fields. This is
 *   what makes the generated update CLEAR the columns — core-back strips `undefined` keys but keeps
 *   `null` ones. A refactor that swaps a `null` literal for an `undefined`-producing fallback would
 *   silently stop "Restaurar" from working, with no test failing anywhere else in the suite.
 * - `onStudy` sends ONLY `{id, isStudied:true}` (no discard fields leak in) and flips the flag
 *   BEFORE navigating to the V2 launch view (design.md D5 «Estudiar» cross-link).
 *
 * No production code changes accompany this file — it is a regression net over already-correct
 * behavior (mirrors `launch.page.spec.ts`'s Apollo-mocking harness: mocked `Apollo`, no network).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { GapFinderInvestmentIdea } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import type { TriageRow } from './triage.derive';
import TriagePage from './triage.page';

function makeIdea(overrides: Partial<GapFinderInvestmentIdea> = {}): GapFinderInvestmentIdea {
  return {
    id: 'idea-1',
    rowId: 1,
    ticker: 'AAPL',
    source: 'dataroma',
    investor: 'Seth Klarman',
    action: 'NEW_BUY',
    capturedAt: '2026-06-01T00:00:00.000Z',
    raw: null,
    isStudied: false,
    discardCategory: null,
    discardComment: null,
    discardedAt: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderInvestmentIdea;
}

function makeRow(overrides: Partial<GapFinderInvestmentIdea> = {}): TriageRow {
  return { idea: makeIdea(overrides), company: null, prescreen: { status: 'no-data' } };
}

function setupPage(apollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> }) {
  TestBed.configureTestingModule({
    imports: [
      TriagePage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [{ provide: Apollo, useValue: apollo }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(TriagePage);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance };
}

describe('TriagePage — onRestore payload (explicit null, not undefined)', () => {
  it('sends explicit null for discardCategory/discardComment/discardedAt, keyed by id', async () => {
    const mutateFn = vi.fn().mockReturnValue(of({ data: {} }));
    const queryFn = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupPage({ query: queryFn, mutate: mutateFn });
    const row = makeRow({ id: 'idea-42' });

    await component.onRestore(row);

    expect(mutateFn).toHaveBeenCalledTimes(1);
    const payload = mutateFn.mock.calls[0][0].variables.payload;
    expect(payload.id).toBe('idea-42');
    // .toBeNull() (not .toEqual/.toBeUndefined()) is deliberate: toEqual would silently accept an
    // `undefined` regression on these keys because jest/vitest's deep-equal ignores `undefined`
    // properties — exactly the failure mode this test exists to catch.
    expect(payload.discardCategory).toBeNull();
    expect(payload.discardComment).toBeNull();
    expect(payload.discardedAt).toBeNull();
  });
});

describe('TriagePage — onStudy payload and flip-then-navigate order', () => {
  it('sends {id, isStudied:true} only, flips the flag, THEN navigates to the V2 launch view', async () => {
    const order: string[] = [];
    const mutateFn = vi.fn().mockImplementation(() => {
      order.push('mutate');
      return of({ data: {} });
    });
    const queryFn = vi.fn().mockReturnValue(of({ data: {} }));
    const { component } = setupPage({ query: queryFn, mutate: mutateFn });

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockImplementation(() => {
      order.push('navigate');
      return Promise.resolve(true);
    });

    const row = makeRow({ id: 'idea-7', ticker: 'KO' });

    await component.onStudy(row);

    expect(mutateFn).toHaveBeenCalledTimes(1);
    expect(mutateFn.mock.calls[0][0].variables.payload).toEqual({ id: 'idea-7', isStudied: true });
    expect(navigateSpy).toHaveBeenCalledWith(['/gap-finder/workbench/launch'], {
      queryParams: { ticker: 'KO', origin: 'IDEA' },
    });
    expect(order).toEqual(['mutate', 'navigate']);
  });
});
