import { computeOmissionCostByCategory } from './omission-cost';

describe('computeOmissionCostByCategory', () => {
  it('returns all 6 discardCategory buckets even when some have no matured review', () => {
    const buckets = computeOmissionCostByCategory([]);
    expect(buckets.map((b) => b.discardCategory)).toEqual([
      'DEBT',
      'MOAT',
      'VALUATION',
      'COMPLEXITY',
      'SECTOR',
      'OTHER',
    ]);
    expect(buckets.every((b) => b.n === 0 && b.meanReturnPct === null)).toBe(true);
  });

  it('computes the mean 12m return for a category with matured reviews', () => {
    const buckets = computeOmissionCostByCategory([
      { discardCategory: 'DEBT', assetReturnPct12m: 10 },
      { discardCategory: 'DEBT', assetReturnPct12m: 20 },
    ]);
    const debt = buckets.find((b) => b.discardCategory === 'DEBT');
    expect(debt.n).toBe(2);
    expect(debt.meanReturnPct).toBe(15);
  });

  it('excludes discards whose 12m review has not matured yet (null return)', () => {
    const buckets = computeOmissionCostByCategory([
      { discardCategory: 'VALUATION', assetReturnPct12m: null },
    ]);
    const valuation = buckets.find((b) => b.discardCategory === 'VALUATION');
    expect(valuation.n).toBe(0);
    expect(valuation.meanReturnPct).toBeNull();
  });

  it('keeps categories independent (a MOAT discard never bleeds into DEBT)', () => {
    const buckets = computeOmissionCostByCategory([
      { discardCategory: 'MOAT', assetReturnPct12m: -30 },
    ]);
    expect(buckets.find((b) => b.discardCategory === 'DEBT').n).toBe(0);
    expect(buckets.find((b) => b.discardCategory === 'MOAT').n).toBe(1);
    expect(buckets.find((b) => b.discardCategory === 'MOAT').meanReturnPct).toBe(-30);
  });
});
