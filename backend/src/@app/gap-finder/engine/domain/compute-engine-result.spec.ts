import { computeEngineResult } from './compute-engine-result';
import { ENGINE_VERSION } from './engine-parameters';
import { EngineInput } from './models';

describe('computeEngineResult — orchestrates all calculators into one EngineResult', () => {
  const target: EngineInput['target'] = {
    ticker: 'TARGET',
    marketSnapshot: { price: 100, marketCap: 10000, netDebt: 0 },
    annualFinancials: [
      { fiscalYear: 2021, revenue: 100, ebitda: 20, fcf: 15, netDebt: 0, roic: 0.15 },
      { fiscalYear: 2022, revenue: 110, ebitda: 22, fcf: 16, netDebt: 0, roic: 0.15 },
    ],
    estimateVintages: [{ targetFiscalYear: 2023, estimateDate: '2022-06-01', epsEstimate: 5 }],
  };

  const peer: EngineInput['target'] = {
    ticker: 'PEER',
    marketSnapshot: { price: 100, marketCap: 10000, netDebt: 0 },
    annualFinancials: [
      { fiscalYear: 2021, revenue: 100, ebitda: 20, fcf: 15, netDebt: 0, roic: 0.1 },
      { fiscalYear: 2022, revenue: 110, ebitda: 22, fcf: 16, netDebt: 0, roic: 0.1 },
    ],
    estimateVintages: [{ targetFiscalYear: 2023, estimateDate: '2022-06-01', epsEstimate: 5 }],
  };

  const baseInput: EngineInput = {
    target,
    peers: [peer],
    peerGroupHash: 'hash-1',
    previousStudy: null,
  };

  it('stamps the current ENGINE_VERSION onto the result', () => {
    const result = computeEngineResult(baseInput);

    expect(result.engineVersion).toBe(ENGINE_VERSION);
  });

  it('populates every section of the result (score, fair value, DCF, market share, debt, track record, delta)', () => {
    const result = computeEngineResult(baseInput);

    expect(result.notRated).toBe(false);
    expect(result.gapBreakdown.multiples.length).toBeGreaterThan(0);
    expect(result.fairValueRange).not.toBeNull();
    expect(result.inverseDcf).not.toBeNull();
    expect(result.marketShare.length).toBeGreaterThan(0);
    expect(result.relativeDebt.length).toBeGreaterThan(0);
    expect(result.trackRecord).toBeDefined();
    expect(result.delta.hasPrevious).toBe(false);
    expect(result.delta.reason).toBeDefined();
  });

  it('feeds the delta calculator a previous study and attributes the change correctly', () => {
    const inputWithPrevious: EngineInput = {
      ...baseInput,
      previousStudy: {
        studyDate: '2022-01-01',
        price: 90,
        compositeScore: 0.5,
        verdict: 'HIGHLY_OVERVALUED',
        upsideBasePct: -10,
        peerGroupHash: 'hash-1', // same composition -> comparable
        latestFiscalYearUsed: 2022, // same latest fiscal year as current run -> price-only move
        latestVintageDateUsed: '2022-06-01', // same latest vintage as current run
      },
    };

    const result = computeEngineResult(inputWithPrevious);

    expect(result.delta.hasPrevious).toBe(true);
    expect(result.delta.comparable).toBe(true);
    expect(result.delta.attribution).toBe('price');
  });

  it('attributes the delta to composition change when peerGroupHash differs from the previous study', () => {
    const inputWithDifferentHash: EngineInput = {
      ...baseInput,
      previousStudy: {
        studyDate: '2022-01-01',
        price: 90,
        compositeScore: 0.5,
        verdict: 'HIGHLY_OVERVALUED',
        upsideBasePct: -10,
        peerGroupHash: 'a-different-hash',
        latestFiscalYearUsed: 2022,
        latestVintageDateUsed: '2022-06-01',
      },
    };

    const result = computeEngineResult(inputWithDifferentHash);

    expect(result.delta.attribution).toBe('composition_changed');
    expect(result.delta.comparable).toBe(false);
  });
});
