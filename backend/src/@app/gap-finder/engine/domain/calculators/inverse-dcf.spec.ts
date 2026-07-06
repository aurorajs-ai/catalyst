import { CompanyFinancialsInput } from '../models';
import { computeInverseDcf } from './inverse-dcf';

/**
 * Independent forward DCF valuation (NOT imported from the implementation under test) used only
 * to construct a `marketCap` whose implied growth is a KNOWN value — the standard way to test a
 * root-finder: build the target from `forward(knownAnswer)`, then assert the solver recovers
 * `knownAnswer`. This mirrors the exact formula the design specifies (growing FCF stream +
 * Gordon-growth terminal value) but is written from scratch here, independently of `inverse-dcf.ts`.
 */
function forwardDcfValue(
  fcf0: number,
  growth: number,
  wacc: number,
  terminalGrowth: number,
  years: number,
): number {
  let presentValue = 0;
  let fcfAtYear = fcf0;

  for (let year = 1; year <= years; year += 1) {
    fcfAtYear *= 1 + growth;
    presentValue += fcfAtYear / Math.pow(1 + wacc, year);
  }

  const terminalValue = (fcfAtYear * (1 + terminalGrowth)) / (wacc - terminalGrowth);
  presentValue += terminalValue / Math.pow(1 + wacc, years);

  return presentValue;
}

describe('computeInverseDcf (§5 step 4)', () => {
  const wacc = 0.1;
  const terminalGrowth = 0.025;
  const years = 10;
  const fcf0 = 100;

  it('bisection converges to a KNOWN growth rate (hand: target built as forwardDcfValue(fcf0, 5%, ...))', () => {
    const knownGrowth = 0.05;
    const marketCap = forwardDcfValue(fcf0, knownGrowth, wacc, terminalGrowth, years);

    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap },
      annualFinancials: [{ fiscalYear: 2023, fcf: fcf0 }],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.converged).toBe(true);
    expect(result.impliedGrowth).not.toBeNull();
    expect(result.impliedGrowth!).toBeCloseTo(knownGrowth, 3);
    expect(result.iterations).toBeGreaterThan(0);
  });

  it('classifies plausibility as "plausible" when implied growth is close to historical CAGR', () => {
    // historical FCF CAGR: 100 -> 133.1 over 3y = 10% exactly (1.1^3=1.331); implied growth ~10%
    const knownGrowth = 0.1;
    const marketCap = forwardDcfValue(133.1, knownGrowth, wacc, terminalGrowth, years);

    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap },
      annualFinancials: [
        { fiscalYear: 2020, fcf: 100 },
        { fiscalYear: 2023, fcf: 133.1 },
      ],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.historicalCagr).toBeCloseTo(0.1, 8);
    expect(result.plausibility).toBe('plausible');
  });

  it('classifies plausibility as "exigente" when implied growth moderately exceeds historical CAGR', () => {
    // historical CAGR 0% (flat FCF); implied growth ~5pp above -> "exigente" band (<= 8pp delta)
    const marketCap = forwardDcfValue(100, 0.05, wacc, terminalGrowth, years);

    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap },
      annualFinancials: [
        { fiscalYear: 2020, fcf: 100 },
        { fiscalYear: 2023, fcf: 100 },
      ],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.historicalCagr).toBeCloseTo(0, 8);
    expect(result.plausibility).toBe('exigente');
  });

  it('classifies plausibility as "implausible" when implied growth is far above historical CAGR', () => {
    // historical CAGR 0%; implied growth ~20% -> far beyond the 8pp "exigente" band
    const marketCap = forwardDcfValue(100, 0.2, wacc, terminalGrowth, years);

    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap },
      annualFinancials: [
        { fiscalYear: 2020, fcf: 100 },
        { fiscalYear: 2023, fcf: 100 },
      ],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.plausibility).toBe('implausible');
  });

  it('returns a null result with a reason when FCF is missing or non-positive', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap: 1000 },
      annualFinancials: [{ fiscalYear: 2023, fcf: -10 }],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.impliedGrowth).toBeNull();
    expect(result.converged).toBe(false);
    expect(result.reason).toBeDefined();
  });

  it('returns a null result with a reason when marketCap is missing', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, fcf: 100 }],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.impliedGrowth).toBeNull();
    expect(result.reason).toBeDefined();
  });

  it('reports non-convergence when the implied growth would fall outside the search bounds', () => {
    // An absurdly high marketCap relative to FCF cannot be justified within [-50%, 100%] growth.
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1, marketCap: 1_000_000_000 },
      annualFinancials: [{ fiscalYear: 2023, fcf: 1 }],
      estimateVintages: [],
    };

    const result = computeInverseDcf(target);

    expect(result.converged).toBe(false);
  });
});
