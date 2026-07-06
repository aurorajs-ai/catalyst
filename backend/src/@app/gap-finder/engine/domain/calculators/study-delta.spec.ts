import { StudyDeltaSnapshot } from '../models';
import { computeStudyDelta } from './study-delta';

describe('computeStudyDelta (evolución — delta vs previous study, with attribution)', () => {
  const previous: StudyDeltaSnapshot = {
    studyDate: '2023-01-01',
    price: 100,
    compositeScore: -0.1,
    verdict: 'UNDERVALUED',
    upsideBasePct: 15,
    peerGroupHash: 'hash-a',
    latestFiscalYearUsed: 2022,
    latestVintageDateUsed: '2022-12-01',
  };

  it('returns null with a reason for the FIRST study of a ticker (no previous)', () => {
    const current: StudyDeltaSnapshot = { ...previous, studyDate: '2023-06-01' };

    const result = computeStudyDelta(current, null);

    expect(result.hasPrevious).toBe(false);
    expect(result.reason).toBeDefined();
    expect(result.attribution).toBeNull();
    expect(result.comparable).toBe(false);
  });

  it('attributes the delta to PRICE ONLY when fundamentals and peer group are unchanged', () => {
    const current: StudyDeltaSnapshot = {
      ...previous,
      studyDate: '2023-06-01',
      price: 110,
      compositeScore: -0.05,
      upsideBasePct: 10,
    };

    const result = computeStudyDelta(current, previous);

    expect(result.hasPrevious).toBe(true);
    expect(result.attribution).toBe('price');
    expect(result.comparable).toBe(true);
    expect(result.deltaScore).toBeCloseTo(0.05, 10); // -0.05 - (-0.10)
    expect(result.deltaUpsideBasePct).toBeCloseTo(-5, 10); // 10 - 15
    expect(result.deltaVerdict).toEqual({ previous: 'UNDERVALUED', current: 'UNDERVALUED' });
  });

  it('attributes the delta to FUNDAMENTALS when a new fiscal year entered the computation', () => {
    const current: StudyDeltaSnapshot = {
      ...previous,
      studyDate: '2023-06-01',
      latestFiscalYearUsed: 2023,
      compositeScore: 0.02,
      verdict: 'FAIRLY_VALUED',
    };

    const result = computeStudyDelta(current, previous);

    expect(result.attribution).toBe('fundamentals');
    expect(result.comparable).toBe(true);
  });

  it('attributes the delta to FUNDAMENTALS when a newer vintage entered the computation', () => {
    const current: StudyDeltaSnapshot = {
      ...previous,
      studyDate: '2023-06-01',
      latestVintageDateUsed: '2023-05-01',
    };

    const result = computeStudyDelta(current, previous);

    expect(result.attribution).toBe('fundamentals');
  });

  it('flags COMPOSITION_CHANGED and comparable:false when peerGroupHash differs', () => {
    const current: StudyDeltaSnapshot = {
      ...previous,
      studyDate: '2023-06-01',
      peerGroupHash: 'hash-b',
    };

    const result = computeStudyDelta(current, previous);

    expect(result.attribution).toBe('composition_changed');
    expect(result.comparable).toBe(false);
    // still reports the raw deltas even though comparability is broken
    expect(result.deltaScore).toBeCloseTo(0, 10);
  });
});
