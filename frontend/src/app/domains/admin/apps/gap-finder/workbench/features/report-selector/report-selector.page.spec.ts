/**
 * TDD spec for `ReportSelectorPage` — the recent-studies picker (spec `report-verdict-header`).
 * Mirrors the Apollo/ActivatedRoute-mocking pattern of `backtesting.page.spec.ts`: real child
 * components, mocked `Apollo` + `ActivatedRoute` + `Router`, no network.
 *
 * Pins the actions-cell navigation target (the ONLY hand-written logic this page adds on top of
 * the calqued `tag`/`study`-list actions-cell pattern): clicking "Abrir informe" must navigate to
 * `/gap-finder/workbench/report/:id`, not fire a bare `(rowClick)` — the previous rowClick-only
 * approach was mouse-only and not reachable from the keyboard/a11y tree.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import ReportSelectorPage from './report-selector.page';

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
    fullReport: null,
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
      ReportSelectorPage,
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
      { provide: ActivatedRoute, useValue: { snapshot: { data: routeData } } },
      { provide: Router, useValue: { navigate } },
    ],
  });

  const fixture = TestBed.createComponent(ReportSelectorPage);
  return { fixture, component: fixture.componentInstance, navigate };
}

describe('ReportSelectorPage — actions-cell navigation target', () => {
  it('navigates to the V3 report route for the study opened from the actions cell', () => {
    const { component, navigate } = setupPage({
      studies: { rows: [makeStudy()], total: 1, count: 1 },
    });

    component.onOpenReport(makeStudy({ id: 'study-42' }));

    expect(navigate).toHaveBeenCalledWith(['/gap-finder/workbench/report', 'study-42']);
  });
});
