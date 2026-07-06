import { EngineInput } from '../models';

/**
 * Golden fixture (c) — synthetic micro-cap WITHOUT analyst coverage: `estimateVintages: []` for
 * the target. This is a PROFITABLE company (unlike fixture b) — the degradation here is about
 * missing analyst estimates, not missing earnings. Effect: PE fwd is excluded from the baremo
 * (company's own peFwd is null — no forward estimate to divide by) and the ENTIRE fair-value
 * range is null with a reason, while the composite score still rates on the 3 remaining
 * multiples (EV/EBITDA, EV/Sales, P/FCF) — exactly the design's "No estimates degrades range
 * only" scenario.
 *
 * Peers are scaled proportionally to the target so P/FCF lands at an IDENTICAL value for target
 * and all three peers (26.666...7×), giving a clean rawGap of exactly 0 for that multiple — see
 * the block-5 final report for the full worked arithmetic.
 */
export const GOLDEN_MICROCAP_NO_ESTIMATES_INPUT: EngineInput = {
  target: {
    ticker: 'MICROCAP',
    currency: 'USD',
    marketSnapshot: { price: 5, marketCap: 40_000_000, netDebt: 1_000_000 },
    annualFinancials: [
      {fiscalYear: 2023,
        revenue: 10_000_000,
        ebitda: 2_000_000,
        fcf: 1_500_000,
        netDebt: 1_000_000,
        roic: 0.12, currency: 'USD', fxRate: 1 },
    ],
    estimateVintages: [],
  },
  peers: [
    {
      ticker: 'PEER_X',
      currency: 'USD',
      marketSnapshot: { price: 6, marketCap: 48_000_000, netDebt: 2_000_000 },
      annualFinancials: [
        {fiscalYear: 2023,
          revenue: 12_000_000,
          ebitda: 2_400_000,
          fcf: 1_800_000,
          netDebt: 2_000_000, currency: 'USD', fxRate: 1 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 0.5 }],
    },
    {
      ticker: 'PEER_Y',
      currency: 'USD',
      marketSnapshot: { price: 4, marketCap: 32_000_000, netDebt: 500_000 },
      annualFinancials: [
        {fiscalYear: 2023,
          revenue: 8_000_000,
          ebitda: 1_600_000,
          fcf: 1_200_000,
          netDebt: 500_000, currency: 'USD', fxRate: 1 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 0.4 }],
    },
    {
      ticker: 'PEER_Z',
      currency: 'USD',
      marketSnapshot: { price: 5.5, marketCap: 44_000_000, netDebt: 1_500_000 },
      annualFinancials: [
        {fiscalYear: 2023,
          revenue: 11_000_000,
          ebitda: 2_200_000,
          fcf: 1_650_000,
          netDebt: 1_500_000, currency: 'USD', fxRate: 1 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 0.55 }],
    },
  ],
  peerGroupHash: 'golden-microcap-peer-group-v1',
  previousStudy: null,
};
