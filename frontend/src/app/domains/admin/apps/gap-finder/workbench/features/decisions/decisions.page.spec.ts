/**
 * TDD spec for `DecisionsPage` (V5, design D7). Mirrors the Apollo-mocking pattern of
 * `backtesting.page.spec.ts` / `report.page.spec.ts`: real child components, mocked `Apollo` +
 * `ActivatedRoute` + `Router`, no network. Focuses on the `onConfirmClose` wiring — the payload
 * sent to `gapFinderClosePosition` (judgment-day fix F3: `eventDate`/`closedAt` are schema `date`
 * columns (YYYY-MM-DD), not full ISO datetimes).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  GapFinderPositionExitReasonEnum,
  type GapFinderSurveillancePositionRow,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { WorkbenchPageShell } from '../../ui/workbench-page-shell/workbench-page-shell.component';
import DecisionsPage from './decisions.page';
import type { ClosePositionPayload } from './exit-reason-picker.component';
import type { PositionRowVm } from './positions.columns';

function makeRawPositionRow(
  overrides: Partial<GapFinderSurveillancePositionRow> = {},
): GapFinderSurveillancePositionRow {
  return {
    __typename: 'GapFinderSurveillancePositionRow',
    positionId: 'position-1',
    company: {
      __typename: 'GapFinderSurveillanceCompanySummary',
      id: 'company-1',
      ticker: 'ACME',
      name: 'Acme Corp',
    },
    decision: {
      __typename: 'GapFinderSurveillanceDecisionSummary',
      id: 'decision-1',
      outcome: 'ENTER',
      comment: 'x',
      priceAtDecision: 40,
      killCriteria: null,
    },
    entryPrice: 40,
    quantity: 100,
    quote: 44,
    degraded: false,
    latentPnl: { __typename: 'GapFinderSurveillanceLatentPnl', latentPnl: 400, latentPnlPct: 10 },
    killCriteria: [],
    ...overrides,
  } as GapFinderSurveillancePositionRow;
}

function makePositionRowVm(overrides: Partial<PositionRowVm> = {}): PositionRowVm {
  return {
    positionId: 'position-1',
    ticker: 'ACME',
    companyName: 'Acme Corp',
    entryLabel: '40,00 × 100',
    currentLabel: '44,00',
    pnlPctLabel: '+10,00 %',
    pnlAbsLabel: '+400,00',
    pnlTone: 'positive',
    killSummaryLabel: 'Sin criterios',
    killTriggeredCount: 0,
    degraded: false,
    raw: makeRawPositionRow(),
    ...overrides,
  };
}

function setupPage(mutateFn: ReturnType<typeof vi.fn> = vi.fn().mockReturnValue(of({ data: {} }))) {
  const navigate = vi.fn();

  TestBed.configureTestingModule({
    imports: [
      DecisionsPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      {
        provide: Apollo,
        useValue: {
          query: vi
            .fn()
            .mockReturnValue(
              of({ data: { gapFinderSurveillanceSnapshot: { watchlist: [], positions: [] } } }),
            ),
          mutate: mutateFn,
        },
      },
      { provide: ActivatedRoute, useValue: { snapshot: { data: { study: null } } } },
      { provide: Router, useValue: { navigate } },
    ],
  });

  const fixture = TestBed.createComponent(DecisionsPage);
  return { fixture, component: fixture.componentInstance };
}

describe('DecisionsPage — onConfirmClose (judgment-day fix F3)', () => {
  it('sends a date-only eventDate (YYYY-MM-DD, 10 chars) to gapFinderClosePosition, NOT a full ISO datetime', async () => {
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderClosePosition: {
            positionId: 'position-1',
            status: 'CLOSED',
            realizedPnl: 400,
            realizedPnlPct: 10,
          },
        },
      }),
    );
    const { component } = setupPage(mutateFn);
    const row = makePositionRowVm();
    const payload: ClosePositionPayload = {
      exitReason: GapFinderPositionExitReasonEnum.THESIS_FULFILLED,
      exitPrice: 50,
      exitKillCriterion: null,
    };

    component.onRequestClose(row);
    await component.onConfirmClose(payload);

    expect(mutateFn).toHaveBeenCalledTimes(1);
    const [{ variables }] = mutateFn.mock.calls[0];
    expect(variables.payload.eventDate).toHaveLength(10);
    expect(variables.payload.eventDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('DecisionsPage — health link (judgment-day fix F5)', () => {
  it('binds [healthLinkLabel] on the shell to the translated key, not the hardcoded shell default', () => {
    const { fixture } = setupPage();
    fixture.detectChanges();

    const shell = fixture.debugElement.query(By.directive(WorkbenchPageShell))
      ?.componentInstance as WorkbenchPageShell;

    // langs: { en: {}, es: {} } — a missing translation renders the (lang-prefixed) KEY itself; if
    // the binding were absent, `healthLinkLabel()` would fall back to the shell's hardcoded
    // Spanish default ('Ver salud del sistema') regardless of the active locale — the bug this
    // test guards against.
    expect(shell.healthLinkLabel()).toContain('gap-finder.workbench.SystemHealthLink');
  });
});
