import { CompanyFinancialsInput } from '../models';
import { computeFairValueRange } from './fair-value';

describe('computeFairValueRange (§5 step 3)', () => {
  // Company: revenue 1000 -> 1520.875 over 3y = 15% CAGR exactly (1.15^3 = 1.520875); roic 0.20.
  const target: CompanyFinancialsInput = {
    ticker: 'TARGET',
    marketSnapshot: { price: 1, marketCap: 1000, netDebt: 0 },
    annualFinancials: [
      { fiscalYear: 2020, revenue: 1000, ebitda: 100, roic: 0.2, netDebt: 0 },
      { fiscalYear: 2023, revenue: 1520.875, ebitda: 100, roic: 0.2, netDebt: 0 },
    ],
    estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 4 }],
  };

  // Peers: revenue 1000 -> 1157.625 over 3y = 5% CAGR exactly (1.05^3 = 1.157625); roic 0.10.
  function peer(ticker: string, peFwdPrice: number): CompanyFinancialsInput {
    return {
      ticker,
      marketSnapshot: { price: peFwdPrice, marketCap: 1000, netDebt: 0 },
      annualFinancials: [
        { fiscalYear: 2020, revenue: 1000, ebitda: 100, roic: 0.1, netDebt: 0 },
        { fiscalYear: 2023, revenue: 1157.625, ebitda: 100, roic: 0.1, netDebt: 0 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
    };
  }

  const peers = [peer('PEER_A', 20), peer('PEER_B', 30)]; // peFwd 20 and 30 -> median 25, p75 27.5

  it('computes bear/base/bull with the quality gate satisfied (hand-computed)', () => {
    const result = computeFairValueRange(target, peers);

    // peerMedianPeFwd = 25; no debt penalty (ND/EBITDA 0 for target and peers) -> bear PER = 25
    // base PER = 25 * (1 + 0.5*(0.15-0.05)) = 25*1.05 = 26.25
    // bull gate: companyRoic 0.20 > peerMedianRoic 0.10 AND companyCagr 0.15 > peerMedianCagr 0.05 -> passes
    // bull PER = percentile75([20,30]) = 27.5
    // epsForward = 4 -> fairBear=100, fairBase=105, fairBull=110
    expect(result.bear).toBeCloseTo(100, 8);
    expect(result.base).toBeCloseTo(105, 8);
    expect(result.bull).toBeCloseTo(110, 8);
    expect(result.bullGated).toBe(false);
  });

  it('gates the bull scenario to null when ROIC/growth do not justify it', () => {
    // Same growth, but company ROIC below peer median -> quality gate fails.
    const lowQualityTarget: CompanyFinancialsInput = {
      ...target,
      annualFinancials: target.annualFinancials.map((point) => ({ ...point, roic: 0.05 })),
    };

    const result = computeFairValueRange(lowQualityTarget, peers);

    expect(result.bear).not.toBeNull();
    expect(result.base).not.toBeNull();
    expect(result.bull).toBeNull();
    expect(result.bullGated).toBe(true);
    expect(result.bullGateReason).toBeDefined();
  });

  it('applies the debt-penalty discount to the bear scenario when overleveraged (hand: 1 turn over -> 5% discount)', () => {
    const leveragedTarget: CompanyFinancialsInput = {
      ...target,
      annualFinancials: [
        { fiscalYear: 2020, revenue: 1000, ebitda: 100, roic: 0.2, netDebt: 0 },
        // ND/EBITDA = 200/100 = 2.0; peer median ND/EBITDA = 0 -> excess = 2.0 - 1.0 = 1.0 turn
        { fiscalYear: 2023, revenue: 1520.875, ebitda: 100, roic: 0.2, netDebt: 200 },
      ],
    };

    const result = computeFairValueRange(leveragedTarget, peers);

    // bear PER = peerMedianPeFwd * (1 - 0.05) = 25 * 0.95 = 23.75 -> fairBear = 4*23.75 = 95
    expect(result.bear).toBeCloseTo(95, 8);
  });

  it('returns a null range with a reason when there is no forward EPS estimate', () => {
    const targetWithoutEstimates: CompanyFinancialsInput = { ...target, estimateVintages: [] };

    const result = computeFairValueRange(targetWithoutEstimates, peers);

    expect(result.bear).toBeNull();
    expect(result.base).toBeNull();
    expect(result.bull).toBeNull();
    expect(result.reason).toBeDefined();
  });

  it('returns a null range with a reason when peers have no valid forward PE median', () => {
    const result = computeFairValueRange(target, []);

    expect(result.bear).toBeNull();
    expect(result.reason).toBeDefined();
  });

  it('floors the base fair-value multiple at 0 instead of going negative when growth differential is extreme (diff < -200pts)', () => {
    // Company: revenue collapses 1000 -> 1 over 3y -> CAGR = (1/1000)^(1/3) - 1 = 0.1 - 1 = -0.9 exactly.
    const collapsingTarget: CompanyFinancialsInput = {
      ticker: 'COLLAPSE',
      marketSnapshot: { price: 1, marketCap: 1000, netDebt: 0 },
      annualFinancials: [
        { fiscalYear: 2020, revenue: 1000, ebitda: 100, roic: 0.2, netDebt: 0 },
        { fiscalYear: 2023, revenue: 1, ebitda: 100, roic: 0.2, netDebt: 0 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 4 }],
    };

    // Peers: revenue triples-cubed 1000 -> 27000 over 3y -> CAGR = 27^(1/3) - 1 = 3 - 1 = 2.0 exactly.
    function fastGrowingPeer(ticker: string): CompanyFinancialsInput {
      return {
        ticker,
        marketSnapshot: { price: 20, marketCap: 1000, netDebt: 0 },
        annualFinancials: [
          { fiscalYear: 2020, revenue: 1000, ebitda: 100, roic: 0.1, netDebt: 0 },
          { fiscalYear: 2023, revenue: 27000, ebitda: 100, roic: 0.1, netDebt: 0 },
        ],
        estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 1 }],
      };
    }
    const fastGrowingPeers = [fastGrowingPeer('PEER_A'), fastGrowingPeer('PEER_B')];

    // peerMedianPeFwd = 20/1 = 20 (both peers). growthDifferential = -0.9 - 2.0 = -2.9.
    // Unfloored basePerJusto = 20 * (1 + 0.5*(-2.9)) = 20 * -0.45 = -9 -> fairBase = 4*-9 = -36 (WRONG).
    // Floored factor = max(0, -0.45) = 0 -> fairBase = 4*0 = 0.
    const result = computeFairValueRange(collapsingTarget, fastGrowingPeers);

    expect(result.base).toBe(0);
    // Bear is unaffected by the growth floor (no debt penalty here either): peerMedianPeFwd * 1 = 20 -> 4*20 = 80.
    expect(result.bear).toBeCloseTo(80, 8);
  });
});
