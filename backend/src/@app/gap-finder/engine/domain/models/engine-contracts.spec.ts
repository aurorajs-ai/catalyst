import { EngineInput } from './engine-input.model';
import { EngineResult } from './engine-result.model';
import { GapBreakdown } from './gap-breakdown.model';

describe('engine domain contracts', () => {
  it('EngineInput is constructible with a target, peers and a peerGroupHash', () => {
    const input: EngineInput = {
      target: {
        ticker: 'AAPL',
        marketSnapshot: { price: 190.5, marketCap: 2_900_000_000_000, netDebt: -50_000_000_000 },
        annualFinancials: [
          {
            fiscalYear: 2023,
            filingDate: '2023-11-03',
            revenue: 383_285_000_000,
            ebitda: 125_820_000_000,
          },
        ],
        estimateVintages: [
          { targetFiscalYear: 2024, estimateDate: '2023-12-01', epsEstimate: 6.5 },
        ],
      },
      peers: [],
      peerGroupHash: 'abc123',
      previousStudy: null,
    };

    expect(input.target.ticker).toBe('AAPL');
    expect(input.peers).toHaveLength(0);
  });

  it('EngineInput carries no sentiment fields anywhere in its shape (ADR-005 / structural)', () => {
    const input: EngineInput = {
      target: {
        ticker: 'AAPL',
        marketSnapshot: { price: 1 },
        annualFinancials: [],
        estimateVintages: [],
      },
      peers: [],
      peerGroupHash: 'hash',
      previousStudy: null,
    };

    expect(JSON.stringify(input).toLowerCase()).not.toContain('sentiment');
  });

  it('GapBreakdown traces every multiple with nominal and effective weight', () => {
    const breakdown: GapBreakdown = {
      multiples: [
        {
          multiple: 'evEbitda',
          companyValue: 18.2,
          peerMedianValue: 15.4,
          validPeerCount: 5,
          rawGap: 0.1818,
          growthAdjustedGap: 0.1318,
          nominalWeight: 0.35,
          effectiveWeight: 0.35,
          computable: true,
        },
      ],
      excludedMultiples: [],
      debtPenalty: 0,
      peerGroupWeak: false,
    };

    expect(breakdown.multiples[0].effectiveWeight).toBe(0.35);
  });

  it('EngineResult composes score, fair value, market share, debt, track record and delta', () => {
    const result: EngineResult = {
      engineVersion: '1.0.0',
      compositeScore: -0.12,
      verdict: 'UNDERVALUED',
      notRated: false,
      gapBreakdown: {
        multiples: [],
        excludedMultiples: [],
        debtPenalty: 0,
        peerGroupWeak: false,
      },
      fairValueRange: null,
      inverseDcf: null,
      marketShare: [],
      relativeDebt: [],
      trackRecord: {
        insufficientData: true,
        evaluatedVintages: [],
        bias: null,
        suggestedHaircut: 0,
      },
      delta: { hasPrevious: false, reason: 'first study', attribution: null, comparable: false },
    };

    expect(result.verdict).toBe('UNDERVALUED');
  });
});
