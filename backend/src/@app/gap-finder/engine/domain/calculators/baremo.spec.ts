import { CompanyFinancialsInput } from '../models';
import { classifyVerdict, computeBaremo } from './baremo';

/**
 * Builds a company whose four scored multiples (EV/EBITDA, EV/Sales, P/FCF, PE fwd) all equal
 * `multipleValue` exactly, assuming `netDebt: 0` (so EV === marketCap). Used to isolate the
 * "all gaps identical" scenario for the verdict-boundary tests, where the weighted average of
 * four equal gaps is mathematically guaranteed to equal that same gap value regardless of the
 * weight split (Σ weight_i = 1).
 */
function flatCompany(ticker: string, multipleValue: number): CompanyFinancialsInput {
  const base = 100;
  const enterpriseValueAndMarketCap = multipleValue * base;

  return {
    ticker,
    marketSnapshot: { price: multipleValue, marketCap: enterpriseValueAndMarketCap, netDebt: 0 },
    annualFinancials: [{ fiscalYear: 2023, revenue: base, ebitda: base, fcf: base, netDebt: 0 }],
    estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
  };
}

describe('classifyVerdict (§4 step 5 — exact boundaries ±0.10/±0.30)', () => {
  const thresholds = { low: 0.1, high: 0.3 };

  it.each([
    [0.31, 'HIGHLY_OVERVALUED'],
    [0.3, 'OVERVALUED'],
    [0.2, 'OVERVALUED'],
    [0.1, 'OVERVALUED'],
    [0.05, 'FAIRLY_VALUED'],
    [0, 'FAIRLY_VALUED'],
    [-0.05, 'FAIRLY_VALUED'],
    [-0.1, 'UNDERVALUED'],
    [-0.2, 'UNDERVALUED'],
    [-0.3, 'UNDERVALUED'],
    [-0.31, 'HIGHLY_UNDERVALUED'],
  ] as const)('classifies score %f as %s', (score, expected) => {
    expect(classifyVerdict(score, thresholds)).toBe(expected);
  });
});

describe('computeBaremo — verdict boundaries via the spec scenario (-0.30/-0.10/+0.10/+0.30)', () => {
  const peer = flatCompany('PEER', 100);

  it.each([
    [70, -0.3, 'UNDERVALUED'],
    [90, -0.1, 'UNDERVALUED'],
    [110, 0.1, 'OVERVALUED'],
    [130, 0.3, 'OVERVALUED'],
  ] as const)(
    'company multiple value %f (gap %f) -> %s',
    (companyValue, expectedGap, expectedVerdict) => {
      const target = flatCompany('TARGET', companyValue);

      const result = computeBaremo(target, [peer]);

      expect(result.notRated).toBe(false);
      expect(result.compositeScore).toBeCloseTo(expectedGap, 10);
      expect(result.verdict).toBe(expectedVerdict);
    },
  );
});

describe('computeBaremo — peer median with even and odd peer counts (§4 step 1, hand-computed)', () => {
  it('computes the median of an EVEN peer set (hand: [80,120] sorted -> median 100)', () => {
    const target = flatCompany('TARGET', 90); // gap = (90-100)/100 = -0.10 vs median 100
    const peers = [flatCompany('PEER_A', 80), flatCompany('PEER_B', 120)];

    const result = computeBaremo(target, peers);
    const evEbitda = result.gapBreakdown.multiples.find((m) => m.multiple === 'evEbitda')!;

    expect(evEbitda.peerMedianValue).toBeCloseTo(100, 10);
    expect(evEbitda.rawGap).toBeCloseTo(-0.1, 10);
  });

  it('computes the median of an ODD peer set (hand: [80,100,120] sorted -> median 100)', () => {
    const target = flatCompany('TARGET', 90);
    const peers = [
      flatCompany('PEER_A', 80),
      flatCompany('PEER_B', 100),
      flatCompany('PEER_C', 120),
    ];

    const result = computeBaremo(target, peers);
    const evEbitda = result.gapBreakdown.multiples.find((m) => m.multiple === 'evEbitda')!;

    expect(evEbitda.peerMedianValue).toBeCloseTo(100, 10);
    expect(evEbitda.rawGap).toBeCloseTo(-0.1, 10);
  });
});

describe('computeBaremo — growth adjustment with known k (§4 step 2)', () => {
  it('adjusts the gap by k*(CAGR_company - CAGR_peers) (hand: gap -0.20, companyCagr 10%, peerCagr 0%, k 0.5 -> adjusted -0.25)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap: 6400, netDebt: 0 },
      annualFinancials: [
        { fiscalYear: 2020, revenue: 1000, ebitda: 100, netDebt: 0 },
        // 1000 * 1.1^3 = 1331 -> 3y revenue CAGR = 10% exactly; ebitda 80 -> EV/EBITDA = 6400/80 = 80
        { fiscalYear: 2023, revenue: 1331, ebitda: 80, netDebt: 0 },
      ],
      estimateVintages: [],
    };
    const peer: CompanyFinancialsInput = {
      ticker: 'PEER',
      marketSnapshot: { price: 1, marketCap: 10000, netDebt: 0 },
      annualFinancials: [
        { fiscalYear: 2020, revenue: 1000, ebitda: 100, netDebt: 0 },
        // flat revenue -> 3y CAGR = 0% exactly; ebitda 100 -> EV/EBITDA = 10000/100 = 100
        { fiscalYear: 2023, revenue: 1000, ebitda: 100, netDebt: 0 },
      ],
      estimateVintages: [],
    };

    const result = computeBaremo(target, [peer]);
    const evEbitda = result.gapBreakdown.multiples.find((m) => m.multiple === 'evEbitda')!;

    expect(evEbitda.rawGap).toBeCloseTo(-0.2, 10); // (80-100)/100
    expect(evEbitda.growthAdjustedGap).toBeCloseTo(-0.25, 10); // -0.20 - 0.5*(0.10-0)
  });
});

describe('computeBaremo — debt penalty at its exact threshold (§4 step 3)', () => {
  /**
   * All four multiples isolated to a single computable pair (evEbitda + evSales, both with
   * gap 0) so the composite score equals the debt penalty exactly. EV held constant at 10000
   * across cases by compensating marketCap against netDebt.
   */
  function companyWithLeverage(netDebt: number): CompanyFinancialsInput {
    return {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap: 10000 - netDebt, netDebt },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: 100, netDebt }],
      estimateVintages: [],
    };
  }

  const peer: CompanyFinancialsInput = {
    ticker: 'PEER',
    marketSnapshot: { price: 1, marketCap: 10000, netDebt: 0 },
    annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: 100, netDebt: 0 }],
    estimateVintages: [],
  };

  it('applies zero penalty exactly AT the threshold (companyNdEbitda == peerMedian + 1x)', () => {
    // companyNdEbitda = 100/100 = 1.0; peerMedian(0) + 1.0 = 1.0 -> not exceeded
    const result = computeBaremo(companyWithLeverage(100), [peer]);

    expect(result.gapBreakdown.debtPenalty).toBe(0);
    expect(result.compositeScore).toBeCloseTo(0, 10);
  });

  it('applies penaltyPerTurn for each full turn OVER the threshold', () => {
    // companyNdEbitda = 200/100 = 2.0; excess over (0+1.0) = 1.0 turn -> penalty = 0.05
    const result = computeBaremo(companyWithLeverage(200), [peer]);

    expect(result.gapBreakdown.debtPenalty).toBeCloseTo(0.05, 10);
    expect(result.compositeScore).toBeCloseTo(0.05, 10);
  });

  it('caps the penalty at maxPenalty however large the excess leverage is', () => {
    // companyNdEbitda = 2200/100 = 22.0; excess = 21 turns * 0.05 = 1.05, capped at 0.30
    const result = computeBaremo(companyWithLeverage(2200), [peer]);

    expect(result.gapBreakdown.debtPenalty).toBeCloseTo(0.3, 10);
    expect(result.compositeScore).toBeCloseTo(0.3, 10);
  });
});

describe('computeBaremo — weight redistribution with non-computable multiples (§4 border)', () => {
  it('redistributes proportionally with ONE non-computable multiple (evEbitda excluded)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 120, marketCap: 10000, netDebt: 0 },
      annualFinancials: [
        { fiscalYear: 2023, revenue: 100, ebitda: -50, fcf: 90.909090909090909, netDebt: 0 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };
    const peer: CompanyFinancialsInput = {
      ticker: 'PEER',
      marketSnapshot: { price: 100, marketCap: 10000, netDebt: 0 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: 100, fcf: 100, netDebt: 0 }],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };

    const result = computeBaremo(target, [peer]);

    const evEbitda = result.gapBreakdown.excludedMultiples.find((m) => m.multiple === 'evEbitda');
    expect(evEbitda).toBeDefined();

    const peFwd = result.gapBreakdown.multiples.find((m) => m.multiple === 'peFwd')!;
    const pFcf = result.gapBreakdown.multiples.find((m) => m.multiple === 'pFcf')!;
    const evSales = result.gapBreakdown.multiples.find((m) => m.multiple === 'evSales')!;

    // nominal weights 0.30/0.25/0.10 sum to 0.65; effective = nominal / 0.65
    expect(peFwd.effectiveWeight).toBeCloseTo(0.3 / 0.65, 10);
    expect(pFcf.effectiveWeight).toBeCloseTo(0.25 / 0.65, 10);
    expect(evSales.effectiveWeight).toBeCloseTo(0.1 / 0.65, 10);

    // gaps: peFwd (120-100)/100=0.20, pFcf (110-100)/100=0.10, evSales (100-100)/100=0
    // weightedSum = (0.30/0.65)*0.20 + (0.25/0.65)*0.10 + (0.10/0.65)*0 = 1.7/13 = 0.13076923...
    // compositeScore is rounded to the [10,4] score scale at its final-result boundary -> 0.1308
    expect(result.compositeScore).toBeCloseTo(0.1308, 10);
    expect(result.notRated).toBe(false);
  });

  it('redistributes proportionally with TWO non-computable multiples (evEbitda and pFcf excluded)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 120, marketCap: 10000, netDebt: 0 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: -50, fcf: -10, netDebt: 0 }],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };
    const peer: CompanyFinancialsInput = {
      ticker: 'PEER',
      marketSnapshot: { price: 100, marketCap: 10000, netDebt: 0 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: 100, fcf: 100, netDebt: 0 }],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };

    const result = computeBaremo(target, [peer]);

    expect(result.gapBreakdown.excludedMultiples.map((m) => m.multiple).sort()).toEqual(
      ['evEbitda', 'pFcf'].sort(),
    );

    const peFwd = result.gapBreakdown.multiples.find((m) => m.multiple === 'peFwd')!;
    const evSales = result.gapBreakdown.multiples.find((m) => m.multiple === 'evSales')!;

    // nominal weights 0.30 + 0.10 = 0.40; effective peFwd 0.75, evSales 0.25
    expect(peFwd.effectiveWeight).toBeCloseTo(0.75, 10);
    expect(evSales.effectiveWeight).toBeCloseTo(0.25, 10);

    // weightedSum = 0.75*0.20 + 0.25*0 = 0.15
    expect(result.compositeScore).toBeCloseTo(0.15, 10);
    expect(result.notRated).toBe(false);
  });
});

describe('computeBaremo — NOT_RATED with fewer than 2 computable multiples (§4 border)', () => {
  it('is NOT_RATED with exactly ONE computable multiple', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap: 10000, netDebt: 0 },
      // ebitda negative, fcf negative, no vintages -> only evSales computable
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: -50, fcf: -10, netDebt: 0 }],
      estimateVintages: [],
    };
    const peer: CompanyFinancialsInput = {
      ticker: 'PEER',
      marketSnapshot: { price: 1, marketCap: 10000, netDebt: 0 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: 100, fcf: 100, netDebt: 0 }],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };

    const result = computeBaremo(target, [peer]);

    expect(result.notRated).toBe(true);
    expect(result.notRatedReason).toBeDefined();
  });

  it('is NOT_RATED with ZERO computable multiples', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 }, // no marketCap -> EV multiples impossible
      annualFinancials: [{ fiscalYear: 2023, ebitda: -50, fcf: -10 }],
      estimateVintages: [],
    };
    const peer: CompanyFinancialsInput = {
      ticker: 'PEER',
      marketSnapshot: { price: 1, marketCap: 10000, netDebt: 0 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, ebitda: 100, fcf: 100, netDebt: 0 }],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };

    const result = computeBaremo(target, [peer]);

    expect(result.notRated).toBe(true);
  });
});

describe('computeBaremo — peerGroupWeak flag (§4 border)', () => {
  it('flags peerGroupWeak with fewer than 3 valid peers', () => {
    const target = flatCompany('TARGET', 90);
    const peers = [flatCompany('PEER_A', 100), flatCompany('PEER_B', 100)];

    const result = computeBaremo(target, peers);

    expect(result.gapBreakdown.peerGroupWeak).toBe(true);
  });

  it('does not flag peerGroupWeak with 3 or more valid peers', () => {
    const target = flatCompany('TARGET', 90);
    const peers = [
      flatCompany('PEER_A', 100),
      flatCompany('PEER_B', 100),
      flatCompany('PEER_C', 100),
    ];

    const result = computeBaremo(target, peers);

    expect(result.gapBreakdown.peerGroupWeak).toBe(false);
  });
});
