import { EngineInput } from '../models';

/**
 * Golden fixture (b) — synthetic no-earnings company (negative EBITDA/FCF, positive forward
 * EPS): exercises §4's weight-redistribution path with a RATED verdict (not NOT_RATED), because
 * exactly 2 of the 4 multiples remain computable (EV/Sales, PE fwd) while EV/EBITDA and P/FCF are
 * excluded (negative EBITDA/FCF denominators). This models a hyper-growth pre-profitability
 * company whose analysts still forecast a path to breakeven (a realistic, common pattern — not
 * every unprofitable company has a negative forward EPS estimate).
 *
 * All numbers are hand-designed round values (see the block-5 final report for the worked
 * arithmetic): rawGap(evSales) = 1.1/9.05 exactly, rawGap(peFwd) = -0.2 exactly, nominal weights
 * 0.10 (evSales) + 0.30 (peFwd) = 0.40 redistribute to effective 0.25 / 0.75.
 */
export const GOLDEN_NO_EARNINGS_INPUT: EngineInput = {
  target: {
    ticker: 'NOPROFIT',
    currency: 'USD',
    marketSnapshot: { price: 20, marketCap: 800_000_000, netDebt: 12_000_000 },
    annualFinancials: [
      {fiscalYear: 2022,
        revenue: 50_000_000,
        ebitda: -5_000_000,
        fcf: -8_000_000,
        netDebt: 10_000_000, currency: 'USD', fxRate: 1 },
      {fiscalYear: 2023,
        revenue: 80_000_000,
        ebitda: -3_000_000,
        fcf: -6_000_000,
        netDebt: 12_000_000, currency: 'USD', fxRate: 1 },
    ],
    estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 2.5 }],
  },
  peers: [
    {
      ticker: 'PEER_A',
      currency: 'USD',
      marketSnapshot: { price: 30, marketCap: 900_000_000, netDebt: 5_000_000 },
      annualFinancials: [
        {fiscalYear: 2023,
          revenue: 100_000_000,
          ebitda: 20_000_000,
          fcf: 15_000_000,
          netDebt: 5_000_000, currency: 'USD', fxRate: 1 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 3 }],
    },
    {
      ticker: 'PEER_B',
      currency: 'USD',
      marketSnapshot: { price: 40, marketCap: 1_080_000_000, netDebt: 0 },
      annualFinancials: [
        {fiscalYear: 2023, revenue: 120_000_000, ebitda: 24_000_000, fcf: 20_000_000, netDebt: 0, currency: 'USD', fxRate: 1 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 4 }],
    },
    {
      ticker: 'PEER_C',
      currency: 'USD',
      marketSnapshot: { price: 25, marketCap: 990_000_000, netDebt: 10_000_000 },
      annualFinancials: [
        {fiscalYear: 2023,
          revenue: 90_000_000,
          ebitda: 18_000_000,
          fcf: 12_000_000,
          netDebt: 10_000_000, currency: 'USD', fxRate: 1 },
      ],
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-06-01', epsEstimate: 2.5 }],
    },
  ],
  peerGroupHash: 'golden-no-earnings-peer-group-v1',
  previousStudy: null,
};
