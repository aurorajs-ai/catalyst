/**
 * TDD spec for `ReportPage` — the V3 verdict-header page (spec `report-verdict-header`). Mirrors
 * `backtesting.page.spec.ts`: real child components, mocked `Apollo` + `ActivatedRoute` + `Router`,
 * no network. Assertions are behavioral (state derivation from the resolved study + appendix/delta
 * parsing), not tautological.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { WorkbenchPageShell } from '../../ui/workbench-page-shell/workbench-page-shell.component';
import ReportPage from './report.page';

function makeStudy(overrides: Partial<GapFinderStudy> = {}): GapFinderStudy {
  return {
    __typename: 'GapFinderStudy',
    id: 'study-1',
    rowId: 1,
    companyId: 'company-1',
    company: {
      __typename: 'GapFinderCompany',
      id: 'company-1',
      rowId: 1,
      ticker: 'ACME',
      name: 'Acme Corp',
      reportingCurrency: 'USD',
    } as GapFinderStudy['company'],
    studyDate: '2026-07-01T00:00:00.000Z',
    price: 100,
    compositeScore: 10,
    verdict: GapFinderStudyVerdictEnum.UNDERVALUED,
    fairValueLow: 90,
    fairValueBase: 120,
    fairValueHigh: 150,
    upsideBasePct: 20,
    netDebtEbitda: 2.5,
    peerMedianNetDebtEbitda: 2,
    debtEquity: null,
    interestCoverage: null,
    marketSentimentPct: null,
    sectorSentimentPct: null,
    assetSentimentPct: null,
    fullReport: {
      appendix: { engine_version: '1.3.0', generated_at: '2026-07-01T10:00:00.000Z' },
      delta_vs_previous: {
        hasPrevious: true,
        deltaScore: 3,
        deltaUpsideBasePct: 2,
        deltaVerdict: { previous: 'FAIRLY_VALUED', current: 'UNDERVALUED' },
        attribution: 'fundamentals',
        comparable: true,
      },
    },
    createdAt: '2026-07-01T09:00:00.000Z',
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderStudy;
}

function setupPage(routeData: unknown) {
  const navigate = vi.fn();

  TestBed.configureTestingModule({
    imports: [
      ReportPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      {
        provide: Apollo,
        useValue: { query: vi.fn().mockReturnValue(of({ data: {} })), mutate: vi.fn() },
      },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { data: routeData, paramMap: { get: () => 'study-1' } } },
      },
      { provide: Router, useValue: { navigate } },
    ],
  });

  const fixture = TestBed.createComponent(ReportPage);
  return { fixture, component: fixture.componentInstance, navigate };
}

describe('ReportPage — state derivation', () => {
  it('renders "empty" (id not found) when the resolver returns null', () => {
    const { component } = setupPage({ study: null });
    expect(component.state()).toBe('empty');
  });

  it('renders "normal" when a fully-backed study resolves', () => {
    const { component } = setupPage({ study: makeStudy() });
    expect(component.state()).toBe('normal');
  });

  it('renders "degraded" when the study resolved but its fair-value base is null (FR-18)', () => {
    const { component } = setupPage({ study: makeStudy({ fairValueBase: null }) });
    expect(component.state()).toBe('degraded');
  });
});

describe('ReportPage — appendix + delta parsing from fullReport', () => {
  it('reads the engine version from fullReport.appendix.engine_version (no dedicated column)', () => {
    const { component } = setupPage({ study: makeStudy() });
    expect(component.engineVersionBadge()).toBe('engine v1.3.0');
  });

  it('exposes the persisted generated_at as the source timestamp', () => {
    const { component } = setupPage({ study: makeStudy() });
    expect(component.generatedAt()).toBe('2026-07-01T10:00:00.000Z');
  });

  it('parses the delta card view from fullReport.delta_vs_previous', () => {
    const { component } = setupPage({ study: makeStudy() });
    expect(component.delta()?.attribution).toBe('fundamentals');
    expect(component.delta()?.hasPrevious).toBe(true);
  });

  it('yields a null delta (card hidden) when fullReport has no delta_vs_previous', () => {
    const { component } = setupPage({
      study: makeStudy({ fullReport: { appendix: { engine_version: '1.3.0' } } }),
    });
    expect(component.delta()).toBeNull();
  });
});

describe('ReportPage — "Evolución" button wiring (design.md Decision 1)', () => {
  it("navigates to the V4 evolution view for the STUDY'S company, not the ticker (BR-GAPFINDER-006)", () => {
    const { component, navigate } = setupPage({
      study: makeStudy({ companyId: 'company-77' }),
    });

    component.goToEvolution();

    expect(navigate).toHaveBeenCalledWith(['/gap-finder/workbench/evolution', 'company-77']);
  });

  it('does nothing when the study has not resolved (empty state — no button should be reachable, but guard anyway)', () => {
    const { component, navigate } = setupPage({ study: null });

    component.goToEvolution();

    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('ReportPage — "Decidir" button wiring (add-gap-finder-decisions-watchlist, design D1)', () => {
  it('navigates to the V5 decisions view with the STUDY id as route param (the DecisionFlow anchors to it)', () => {
    const { component, navigate } = setupPage({
      study: makeStudy({ id: 'study-42' }),
    });

    component.goToDecide();

    expect(navigate).toHaveBeenCalledWith(['/gap-finder/workbench/decisions', 'study-42']);
  });

  it('does nothing when the study has not resolved (guard, same as Evolución)', () => {
    const { component, navigate } = setupPage({ study: null });

    component.goToDecide();

    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('ReportPage — health link (judgment-day fix F5)', () => {
  it('binds [healthLinkLabel] on the shell to the translated key, not the hardcoded shell default', () => {
    const { fixture } = setupPage({ study: null });
    fixture.detectChanges();

    const shell = fixture.debugElement.query(By.directive(WorkbenchPageShell))
      ?.componentInstance as WorkbenchPageShell;

    // langs: { en: {}, es: {} } — a missing translation renders the (lang-prefixed) KEY itself;
    // if the binding were absent, `healthLinkLabel()` would fall back to the shell's hardcoded
    // Spanish default ('Ver salud del sistema') regardless of the active locale.
    expect(shell.healthLinkLabel()).toContain('gap-finder.workbench.SystemHealthLink');
  });
});
