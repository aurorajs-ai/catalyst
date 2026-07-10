/**
 * TDD spec for `StudyComparator` (tasks.md 2.2): pins the "defaults to the two most recent studies"
 * behavior and the degraded branch when a company has fewer than two studies — design.md TC4's two
 * load-bearing UI behaviors, on top of the already-tested `deriveStudyComparison` math.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { StudyComparator } from './study-comparator.component';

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

describe('StudyComparator', () => {
  let fixture: ComponentFixture<StudyComparator>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [StudyComparator] });
    fixture = TestBed.createComponent(StudyComparator);
  });

  it('renders the degraded "nothing to compare" state with zero studies (never a table)', () => {
    fixture.componentRef.setInput('studies', []);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(fixture.nativeElement.querySelector('[data-testid="comparator-table"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="comparator-degraded"]'),
    ).not.toBeNull();
    expect(text).toContain('no tiene suficientes estudios');
  });

  it('renders the degraded state with exactly one study (still < 2, not a table with fabricated cells)', () => {
    fixture.componentRef.setInput('studies', [makeStudy()]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="comparator-degraded"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="comparator-table"]')).toBeNull();
  });

  it('defaults the comparison to the two most recent studies (studyDate ascending input -> last two)', () => {
    const studies = [
      makeStudy({ id: 's-1', studyDate: '2022-01-01T00:00:00.000Z', fairValueBase: 100 }),
      makeStudy({ id: 's-2', studyDate: '2023-01-01T00:00:00.000Z', fairValueBase: 110 }),
      makeStudy({ id: 's-3', studyDate: '2024-01-01T00:00:00.000Z', fairValueBase: 130 }),
    ];
    fixture.componentRef.setInput('studies', studies);
    fixture.detectChanges();

    // The default comparison is s-2 (A) vs s-3 (B): Δ ValorBase = 130 - 110 = +20. If the component
    // defaulted to the first two studies instead, this would read "+30" (130 - 100) → FAILS.
    const table = fixture.nativeElement.querySelector(
      '[data-testid="comparator-table"]',
    ) as HTMLElement;
    expect(table).not.toBeNull();
    expect(table.textContent).toContain('+20,0');
  });

  it('defaults to the two most recent studies EVEN IF the input array is not studyDate-ascending (robust to caller order)', () => {
    const studies = [
      makeStudy({ id: 's-3', studyDate: '2024-01-01T00:00:00.000Z', fairValueBase: 130 }),
      makeStudy({ id: 's-1', studyDate: '2022-01-01T00:00:00.000Z', fairValueBase: 100 }),
      makeStudy({ id: 's-2', studyDate: '2023-01-01T00:00:00.000Z', fairValueBase: 110 }),
    ];
    fixture.componentRef.setInput('studies', studies);
    fixture.detectChanges();

    // Correct default is s-2 (A) vs s-3 (B): Δ ValorBase = 130 - 110 = +20. A position-based
    // implementation (`studies[length-2]`/`studies[length-1]`) would instead default to s-2 (A) vs
    // s-1... no — it would take the LAST two array entries: s-1 (A) vs s-2 (B) = 110-100 = +10 → FAILS.
    const table = fixture.nativeElement.querySelector(
      '[data-testid="comparator-table"]',
    ) as HTMLElement;
    expect(table).not.toBeNull();
    expect(table.textContent).toContain('+20,0');
  });

  it('colors a positive Δ with the success tone class', () => {
    const studies = [
      makeStudy({ id: 's-1', studyDate: '2023-01-01T00:00:00.000Z', price: 90 }),
      makeStudy({ id: 's-2', studyDate: '2024-01-01T00:00:00.000Z', price: 100 }),
    ];
    fixture.componentRef.setInput('studies', studies);
    fixture.detectChanges();

    const deltaCell = fixture.nativeElement.querySelector('.text-success') as HTMLElement | null;
    expect(deltaCell).not.toBeNull();
  });

  it('renders Sentimiento as "sin dato" always (Phase 6 — percentiles are NULL today)', () => {
    const studies = [
      makeStudy({ id: 's-1', studyDate: '2023-01-01T00:00:00.000Z' }),
      makeStudy({ id: 's-2', studyDate: '2024-01-01T00:00:00.000Z' }),
    ];
    fixture.componentRef.setInput('studies', studies);
    fixture.detectChanges();

    const table = fixture.nativeElement.querySelector(
      '[data-testid="comparator-table"]',
    ) as HTMLElement;
    expect(table.textContent).toContain('sin dato');
  });
});
