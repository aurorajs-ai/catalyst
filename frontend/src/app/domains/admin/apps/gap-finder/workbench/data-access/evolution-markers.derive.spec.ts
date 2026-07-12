/**
 * TDD spec for the pure study/decision -> marker projections (design.md TC5, tasks.md 1.2). These
 * feed `buildEvolutionOption`'s two scatter series — no DOM, no ECharts here, just the mapping.
 */
import '@angular/compiler';
import {
  GapFinderDecisionOutcomeEnum,
  GapFinderStudyVerdictEnum,
  type GapFinderDecision,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';
import {
  DEFAULT_DECISION_OUTCOME_LABELS,
  mapDecisionMarkers,
  mapStudyMarkers,
} from './evolution-markers.derive';

function makeStudy(overrides: Partial<GapFinderStudy> = {}): GapFinderStudy {
  return {
    __typename: 'GapFinderStudy',
    id: 'study-1',
    rowId: 1,
    companyId: 'company-1',
    studyDate: '2024-01-15T00:00:00.000Z',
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

function makeDecision(overrides: Partial<GapFinderDecision> = {}): GapFinderDecision {
  return {
    __typename: 'GapFinderDecision',
    id: 'decision-1',
    rowId: 1,
    studyId: 'study-1',
    companyId: 'company-1',
    comment: 'test',
    outcome: 'ENTER',
    priceAtDecision: 105,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  } as GapFinderDecision;
}

describe('mapStudyMarkers', () => {
  it('projects each study to a marker at [studyDate, price], labeled S1..Sn in chronological order', () => {
    const studies = [
      makeStudy({ id: 's-2', studyDate: '2024-06-01T00:00:00.000Z', price: 120 }),
      makeStudy({ id: 's-1', studyDate: '2024-01-01T00:00:00.000Z', price: 100 }),
      makeStudy({ id: 's-3', studyDate: '2024-12-01T00:00:00.000Z', price: 140 }),
    ];

    const markers = mapStudyMarkers(studies);

    // Input is shuffled — if the function used input order (not chronological), this would fail.
    expect(markers.map((m) => m.label)).toEqual(['S1', 'S2', 'S3']);
    expect(markers[0]).toMatchObject({ date: '2024-01-01T00:00:00.000Z', price: 100 });
    expect(markers[2]).toMatchObject({ date: '2024-12-01T00:00:00.000Z', price: 140 });
  });

  it('colors overvalued studies destructive, fairly-valued muted, undervalued success', () => {
    const studies = [
      makeStudy({ id: 's-1', verdict: GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED }),
      makeStudy({ id: 's-2', verdict: GapFinderStudyVerdictEnum.OVERVALUED }),
      makeStudy({ id: 's-3', verdict: GapFinderStudyVerdictEnum.FAIRLY_VALUED }),
      makeStudy({ id: 's-4', verdict: GapFinderStudyVerdictEnum.UNDERVALUED }),
      makeStudy({ id: 's-5', verdict: GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED }),
    ].map((s, i) => ({ ...s, studyDate: `2024-0${i + 1}-01T00:00:00.000Z` }));

    const markers = mapStudyMarkers(studies as GapFinderStudy[]);

    expect(markers.map((m) => m.colorRole)).toEqual([
      'destructive',
      'destructive',
      'muted',
      'success',
      'success',
    ]);
  });

  it('returns an empty array for an empty input (never fabricates a marker)', () => {
    expect(mapStudyMarkers([])).toEqual([]);
  });
});

describe('mapDecisionMarkers', () => {
  it('anchors each decision to the linked study.studyDate (point-in-time, BR-GAPFINDER-001), never today', () => {
    const decisions = [
      makeDecision({
        studyId: 'study-1',
        priceAtDecision: 105,
        study: makeStudy({ id: 'study-1', studyDate: '2024-03-10T00:00:00.000Z' }),
      }),
    ];

    const markers = mapDecisionMarkers(decisions);

    expect(markers).toEqual([{ date: '2024-03-10T00:00:00.000Z', price: 105, label: 'Entrada' }]);
  });

  it('falls back to cross-referencing the already-fetched studies by studyId when the nested study is absent', () => {
    const decisions = [makeDecision({ studyId: 'study-9', priceAtDecision: 42, study: null })];
    const studiesById = new Map([
      ['study-9', makeStudy({ id: 'study-9', studyDate: '2023-05-05T00:00:00.000Z' })],
    ]);

    const markers = mapDecisionMarkers(decisions, studiesById);

    expect(markers).toEqual([{ date: '2023-05-05T00:00:00.000Z', price: 42, label: 'Entrada' }]);
  });

  it('drops a decision with no resolvable date (never fabricates a coordinate)', () => {
    const decisions = [makeDecision({ studyId: 'ghost', study: null })];

    expect(mapDecisionMarkers(decisions)).toEqual([]);
    expect(mapDecisionMarkers(decisions, new Map())).toEqual([]);
  });

  it('labels each marker BY OUTCOME, using the default Spanish labels (ENTER→Entrada, WAIT→Espera, DISCARD→Descarte) — never "Entrada" for all three', () => {
    const decisions = [
      makeDecision({
        id: 'd-enter',
        outcome: GapFinderDecisionOutcomeEnum.ENTER,
        study: makeStudy({ id: 's-1' }),
      }),
      makeDecision({
        id: 'd-wait',
        outcome: GapFinderDecisionOutcomeEnum.WAIT,
        study: makeStudy({ id: 's-2' }),
      }),
      makeDecision({
        id: 'd-discard',
        outcome: GapFinderDecisionOutcomeEnum.DISCARD,
        study: makeStudy({ id: 's-3' }),
      }),
    ];

    const markers = mapDecisionMarkers(decisions);

    expect(markers.map((m) => m.label)).toEqual(['Entrada', 'Espera', 'Descarte']);
  });

  it('accepts a translated outcome label map instead of the Spanish defaults (i18n threading)', () => {
    const decisions = [
      makeDecision({ outcome: GapFinderDecisionOutcomeEnum.WAIT, study: makeStudy() }),
    ];

    const markers = mapDecisionMarkers(decisions, undefined, {
      [GapFinderDecisionOutcomeEnum.ENTER]: 'Enter',
      [GapFinderDecisionOutcomeEnum.WAIT]: 'Wait',
      [GapFinderDecisionOutcomeEnum.DISCARD]: 'Discard',
    });

    expect(markers[0].label).toBe('Wait');
  });

  it('degrades honestly (empty label) for an outcome missing from the supplied label map — never a fabricated "Entrada"', () => {
    const decisions = [
      makeDecision({ outcome: GapFinderDecisionOutcomeEnum.DISCARD, study: makeStudy() }),
    ];
    const incompleteLabels = {
      [GapFinderDecisionOutcomeEnum.ENTER]: 'Entrada',
    } as Record<GapFinderDecisionOutcomeEnum, string>;

    const markers = mapDecisionMarkers(decisions, undefined, incompleteLabels);

    expect(markers[0].label).toBe('');
  });

  it('exports DEFAULT_DECISION_OUTCOME_LABELS covering exactly the three outcome values', () => {
    expect(DEFAULT_DECISION_OUTCOME_LABELS).toEqual({
      [GapFinderDecisionOutcomeEnum.ENTER]: 'Entrada',
      [GapFinderDecisionOutcomeEnum.WAIT]: 'Espera',
      [GapFinderDecisionOutcomeEnum.DISCARD]: 'Descarte',
    });
  });
});
