import {
  gapFinderExpandWalkForwardDates,
  UnsupportedRebalanceCadenceError,
} from './gap-finder-expand-walk-forward-dates.function';

describe('gapFinderExpandWalkForwardDates (design D4 — pure walk-forward date generator)', () => {
  it('QUARTERLY over a full year produces one asOf per quarter-end (hand-computed)', () => {
    const dates = gapFinderExpandWalkForwardDates('2016-01-01', '2016-12-31', 'QUARTERLY');

    expect(dates).toEqual(['2016-03-31', '2016-06-30', '2016-09-30', '2016-12-31']);
  });

  it('multi-year QUARTERLY range produces every quarter-end across years (hand-computed)', () => {
    const dates = gapFinderExpandWalkForwardDates('2016-01-01', '2017-12-31', 'QUARTERLY');

    expect(dates).toEqual([
      '2016-03-31',
      '2016-06-30',
      '2016-09-30',
      '2016-12-31',
      '2017-03-31',
      '2017-06-30',
      '2017-09-30',
      '2017-12-31',
    ]);
  });

  it('quarter-end boundary: periodStart itself on a quarter-end is included', () => {
    const dates = gapFinderExpandWalkForwardDates('2016-03-31', '2016-06-30', 'QUARTERLY');

    expect(dates).toEqual(['2016-03-31', '2016-06-30']);
  });

  it('a range starting the day AFTER a quarter-end excludes that quarter (hand-computed)', () => {
    const dates = gapFinderExpandWalkForwardDates('2016-04-01', '2016-06-30', 'QUARTERLY');

    expect(dates).toEqual(['2016-06-30']);
  });

  it('single-quarter range produces exactly one asOf', () => {
    const dates = gapFinderExpandWalkForwardDates('2016-01-01', '2016-03-31', 'QUARTERLY');

    expect(dates).toEqual(['2016-03-31']);
  });

  it('a range with no quarter-end inside it produces an empty array', () => {
    // Feb 1 to Feb 20 never touches a quarter-end (Mar 31) — no asOf falls inside.
    const dates = gapFinderExpandWalkForwardDates('2016-02-01', '2016-02-20', 'QUARTERLY');

    expect(dates).toEqual([]);
  });

  it('an inverted range (periodEnd before periodStart) produces an empty array, not a throw', () => {
    const dates = gapFinderExpandWalkForwardDates('2020-01-01', '2019-01-01', 'QUARTERLY');

    expect(dates).toEqual([]);
  });

  it('an equal periodStart/periodEnd on a quarter-end produces that single asOf', () => {
    const dates = gapFinderExpandWalkForwardDates('2016-06-30', '2016-06-30', 'QUARTERLY');

    expect(dates).toEqual(['2016-06-30']);
  });

  it('rejects an unsupported rebalance cadence with a typed error', () => {
    expect(() => gapFinderExpandWalkForwardDates('2016-01-01', '2016-12-31', 'MONTHLY')).toThrow(
      UnsupportedRebalanceCadenceError,
    );
  });
});
