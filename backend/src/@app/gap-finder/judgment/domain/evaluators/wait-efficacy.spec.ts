import { computeWaitEfficacy } from './wait-efficacy';

describe('computeWaitEfficacy', () => {
  it('counts CONVERTED items as reachedExecuted', () => {
    const result = computeWaitEfficacy([{ status: 'CONVERTED' }, { status: 'CONVERTED' }]);
    expect(result).toEqual({ reachedExecuted: 2, reachedNotExecuted: 0, notReached: 0 });
  });

  it('counts ALERTED items (currently sitting on a fired alert, not yet acted on) as reachedNotExecuted', () => {
    const result = computeWaitEfficacy([{ status: 'ALERTED' }]);
    expect(result).toEqual({ reachedExecuted: 0, reachedNotExecuted: 1, notReached: 0 });
  });

  it('counts WAITING items as notReached (never alerted)', () => {
    const result = computeWaitEfficacy([{ status: 'WAITING' }]);
    expect(result).toEqual({ reachedExecuted: 0, reachedNotExecuted: 0, notReached: 1 });
  });

  it('counts ARCHIVED items as notReached — no transition history exists to honestly attribute them to a prior ALERTED state', () => {
    const result = computeWaitEfficacy([{ status: 'ARCHIVED' }]);
    expect(result).toEqual({ reachedExecuted: 0, reachedNotExecuted: 0, notReached: 1 });
  });

  it('mirrors the design.md example: 5/9 reached-executed out of a mixed lifecycle', () => {
    const items = [
      ...Array(5).fill({ status: 'CONVERTED' }),
      ...Array(2).fill({ status: 'ALERTED' }),
      ...Array(2).fill({ status: 'WAITING' }),
    ];
    const result = computeWaitEfficacy(items);
    expect(result.reachedExecuted).toBe(5);
    expect(result.reachedNotExecuted).toBe(2);
    expect(result.notReached).toBe(2);
  });

  it('returns all zeros for an empty watchlist (honest empty, not a crash)', () => {
    expect(computeWaitEfficacy([])).toEqual({
      reachedExecuted: 0,
      reachedNotExecuted: 0,
      notReached: 0,
    });
  });
});
