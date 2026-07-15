/**
 * TDD spec for `EvolutionPage` — the V4 view (design.md Decision 4). Mirrors `report.page.spec.ts`'s
 * pattern: real child components, mocked `Apollo` + `ActivatedRoute` + `Router`, no network.
 * Assertions are behavioral: state derivation from the resolved composite, and the price/marker
 * projections actually reaching the chart's inputs — not tautological.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  GapFinderDecisionOutcomeEnum,
  GapFinderStudyVerdictEnum,
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderHistoricalPrice,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import type { EvolutionResolvedData } from '../../data-access/evolution.resolver';
import { WorkbenchPageShell } from '../../ui/workbench-page-shell/workbench-page-shell.component';
import EvolutionPage from './evolution.page';

function makeCompany(overrides: Partial<GapFinderCompany> = {}): GapFinderCompany {
  return {
    __typename: 'GapFinderCompany',
    id: 'company-1',
    rowId: 1,
    ticker: 'ACME',
    name: 'Acme Corp',
    reportingCurrency: 'USD',
    ...overrides,
  } as GapFinderCompany;
}

function makeStudy(overrides: Partial<GapFinderStudy> = {}): GapFinderStudy {
  return {
    __typename: 'GapFinderStudy',
    id: 'study-1',
    rowId: 1,
    companyId: 'company-1',
    studyDate: '2024-01-01T00:00:00.000Z',
    price: 100,
    compositeScore: 10,
    verdict: GapFinderStudyVerdictEnum.FAIRLY_VALUED,
    fairValueLow: 90,
    fairValueBase: 100,
    fairValueHigh: 110,
    upsideBasePct: 0,
    netDebtEbitda: null,
    peerMedianNetDebtEbitda: null,
    debtEquity: null,
    interestCoverage: null,
    marketSentimentPct: null,
    sectorSentimentPct: null,
    assetSentimentPct: null,
    fullReport: null,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderStudy;
}

function makePrice(overrides: Partial<GapFinderHistoricalPrice> = {}): GapFinderHistoricalPrice {
  return {
    __typename: 'GapFinderHistoricalPrice',
    id: 'price-1',
    rowId: 1,
    companyId: 'company-1',
    priceDate: '2024-01-01T00:00:00.000Z',
    close: 100,
    ingestedAt: '2024-01-02T00:00:00.000Z',
    ...overrides,
  } as GapFinderHistoricalPrice;
}

function makeDecision(overrides: Partial<GapFinderDecision> = {}): GapFinderDecision {
  return {
    __typename: 'GapFinderDecision',
    id: 'decision-1',
    rowId: 1,
    studyId: 'study-1',
    companyId: 'company-1',
    comment: 'test',
    outcome: 'ENTER',
    priceAtDecision: 100,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderDecision;
}

function setupPage(resolved: EvolutionResolvedData) {
  const navigate = vi.fn();

  TestBed.configureTestingModule({
    imports: [
      EvolutionPage,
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
        useValue: { snapshot: { data: { data: resolved }, paramMap: { get: () => 'company-1' } } },
      },
      { provide: Router, useValue: { navigate } },
    ],
  });

  const fixture = TestBed.createComponent(EvolutionPage);
  return { fixture, component: fixture.componentInstance, navigate };
}

describe('EvolutionPage — state derivation', () => {
  it('renders "empty" when the company id did not resolve (no such company)', () => {
    const { component } = setupPage({ company: null, prices: [], studies: [], decisions: [] });
    expect(component.state()).toBe('empty');
  });

  it('renders "normal" when the company has both a price series and studies', () => {
    const { component } = setupPage({
      company: makeCompany(),
      prices: [makePrice()],
      studies: [makeStudy()],
      decisions: [],
    });
    expect(component.state()).toBe('normal');
  });

  it('renders "degraded" when the company exists but has no price series (honest, not blank)', () => {
    const { component } = setupPage({
      company: makeCompany(),
      prices: [],
      studies: [makeStudy()],
      decisions: [],
    });
    expect(component.state()).toBe('degraded');
  });

  it('renders "degraded" when the company exists but has no studies yet', () => {
    const { component } = setupPage({
      company: makeCompany(),
      prices: [makePrice()],
      studies: [],
      decisions: [],
    });
    expect(component.state()).toBe('degraded');
  });
});

describe('EvolutionPage — price/marker projections reaching the chart', () => {
  it('maps price rows to priceDate/close pairs for the chart', () => {
    const { component } = setupPage({
      company: makeCompany(),
      prices: [makePrice({ priceDate: '2024-03-01T00:00:00.000Z', close: 123 })],
      studies: [makeStudy()],
      decisions: [],
    });

    expect(component.priceSeries()).toEqual([{ date: '2024-03-01T00:00:00.000Z', close: 123 }]);
  });

  it('projects studies to markers via mapStudyMarkers (S1..Sn, verdict-colored)', () => {
    const { component } = setupPage({
      company: makeCompany(),
      prices: [],
      studies: [makeStudy({ verdict: GapFinderStudyVerdictEnum.UNDERVALUED })],
      decisions: [],
    });

    expect(component.studyPoints()).toEqual([
      { date: '2024-01-01T00:00:00.000Z', price: 100, colorRole: 'success', label: 'S1' },
    ]);
  });

  it('anchors decision markers to the linked study, falling back to cross-referencing by studyId', () => {
    const { component } = setupPage({
      company: makeCompany(),
      prices: [],
      studies: [makeStudy({ id: 'study-9', studyDate: '2023-06-01T00:00:00.000Z' })],
      decisions: [makeDecision({ studyId: 'study-9', priceAtDecision: 88, study: null })],
    });

    // If the fallback cross-reference (by studyId, via the already-fetched studies) were missing,
    // this decision would be silently DROPPED (no plottable date) instead of anchored → FAILS.
    // The label text itself is pinned at the derive level (`evolution-markers.derive.spec.ts`) —
    // here we only care that the date/price anchoring survives the fallback path.
    const [marker] = component.decisionPoints();
    expect(marker).toMatchObject({ date: '2023-06-01T00:00:00.000Z', price: 88 });
  });

  it('labels decisions DIFFERENTLY per outcome — ENTER, WAIT, and DISCARD never collapse to the same label', () => {
    const study = makeStudy({ id: 'study-9', studyDate: '2023-06-01T00:00:00.000Z' });
    const { component } = setupPage({
      company: makeCompany(),
      prices: [],
      studies: [study],
      decisions: [
        makeDecision({
          id: 'd-enter',
          studyId: 'study-9',
          study,
          outcome: GapFinderDecisionOutcomeEnum.ENTER,
          priceAtDecision: 40,
        }),
        makeDecision({
          id: 'd-wait',
          studyId: 'study-9',
          study,
          outcome: GapFinderDecisionOutcomeEnum.WAIT,
          priceAtDecision: 50,
        }),
        makeDecision({
          id: 'd-discard',
          studyId: 'study-9',
          study,
          outcome: GapFinderDecisionOutcomeEnum.DISCARD,
          priceAtDecision: 60,
        }),
      ],
    });

    const labels = component.decisionPoints().map((marker) => marker.label);
    // A regression back to the hardcoded "Entrada" bug would collapse all three into one value.
    expect(new Set(labels).size).toBe(3);
  });
});

describe('EvolutionPage — "back to selector" empty action', () => {
  it('navigates to the company selector', () => {
    const { component, navigate } = setupPage({
      company: null,
      prices: [],
      studies: [],
      decisions: [],
    });

    component.goToSelector();

    expect(navigate).toHaveBeenCalledWith(['/gap-finder/workbench/evolution']);
  });
});

describe('EvolutionPage — health link (judgment-day fix F5)', () => {
  it('binds [healthLinkLabel] on the shell to the translated key, not the hardcoded shell default', () => {
    const { fixture } = setupPage({ company: null, prices: [], studies: [], decisions: [] });
    fixture.detectChanges();

    const shell = fixture.debugElement.query(By.directive(WorkbenchPageShell))
      ?.componentInstance as WorkbenchPageShell;

    // langs: { en: {}, es: {} } — a missing translation renders the (lang-prefixed) KEY itself;
    // if the binding were absent, `healthLinkLabel()` would fall back to the shell's hardcoded
    // Spanish default ('Ver salud del sistema') regardless of the active locale.
    expect(shell.healthLinkLabel()).toContain('gap-finder.workbench.SystemHealthLink');

    // The page content-projects `PriceEvolutionChart` (echarts/zrender) unconditionally; jsdom has
    // no real canvas 2D context, so its teardown throws during the global TestBed fixture
    // cleanup. Destroy it here ourselves, swallowing that known, unrelated jsdom limitation, so it
    // never surfaces as a false failure on THIS test.
    try {
      fixture.destroy();
    } catch {
      // expected in jsdom — see comment above.
    }
  });
});
