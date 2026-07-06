import { ENGINE_PARAMETERS } from '../engine-parameters';
import {
  CompanyFinancialsInput,
  DCF_PLAUSIBILITY,
  DcfPlausibility,
  InverseDcfResult,
} from '../models';
import { computeBestAvailableCagr } from './shared/statistics';

interface DcfConstants {
  years: number;
  wacc: number;
  terminalGrowth: number;
  bisection: {
    tolerance: number;
    maxIterations: number;
    lowerBoundGrowth: number;
    upperBoundGrowth: number;
  };
}

/**
 * Present value of a `years`-long growing FCF stream (constant growth `g`, discounted at `wacc`)
 * plus a Gordon-growth terminal value at `terminalGrowth`. This is the forward valuation formula
 * that the bisection search inverts.
 */
function presentValueForGrowth(
  fcf0: number,
  growth: number,
  constants: Pick<DcfConstants, 'years' | 'wacc' | 'terminalGrowth'>,
): number {
  let presentValue = 0;
  let fcfAtYear = fcf0;

  for (let year = 1; year <= constants.years; year += 1) {
    fcfAtYear *= 1 + growth;
    presentValue += fcfAtYear / Math.pow(1 + constants.wacc, year);
  }

  const terminalValue =
    (fcfAtYear * (1 + constants.terminalGrowth)) / (constants.wacc - constants.terminalGrowth);
  presentValue += terminalValue / Math.pow(1 + constants.wacc, constants.years);

  return presentValue;
}

function classifyPlausibility(
  impliedGrowth: number,
  historicalCagr: number,
  plausibility: { plausibleMaxDelta: number; exigentMaxDelta: number },
): DcfPlausibility {
  const delta = Math.abs(impliedGrowth - historicalCagr);

  if (delta <= plausibility.plausibleMaxDelta) {
    return DCF_PLAUSIBILITY.PLAUSIBLE;
  }
  if (delta <= plausibility.exigentMaxDelta) {
    return DCF_PLAUSIBILITY.DEMANDING;
  }
  return DCF_PLAUSIBILITY.IMPLAUSIBLE;
}

/**
 * §5 step 4 — inverse DCF: solves by bisection for the 10-year FCF growth rate implied by the
 * current market cap, then compares it against the company's historical FCF CAGR (best
 * available 10/5/3-year window) into a three-level plausibility flag. Zero external calls: FCF
 * and marketCap both come from the already-assembled `CompanyFinancialsInput`.
 */
export function computeInverseDcf(
  target: CompanyFinancialsInput,
  parameters = ENGINE_PARAMETERS,
): InverseDcfResult {
  const latestFcfPoint = target.annualFinancials.reduce<{
    fiscalYear: number;
    fcf?: number;
  } | null>(
    (latest, point) => (latest === null || point.fiscalYear > latest.fiscalYear ? point : latest),
    null,
  );
  const fcf0 = latestFcfPoint?.fcf;
  const marketCap = target.marketSnapshot.marketCap;

  const historicalSeries = target.annualFinancials
    .filter((point): point is typeof point & { fcf: number } => point.fcf !== undefined)
    .map((point) => ({ fiscalYear: point.fiscalYear, value: point.fcf }));
  const historicalCagr =
    computeBestAvailableCagr(historicalSeries, parameters.cagrWindows)?.cagr ?? null;

  if (fcf0 === undefined || fcf0 <= 0) {
    return {
      impliedGrowth: null,
      historicalCagr,
      plausibility: null,
      iterations: 0,
      converged: false,
      reason: 'FCF is missing or non-positive — inverse DCF is not computable',
    };
  }

  if (marketCap === undefined || marketCap <= 0) {
    return {
      impliedGrowth: null,
      historicalCagr,
      plausibility: null,
      iterations: 0,
      converged: false,
      reason: 'marketCap is missing or non-positive — inverse DCF is not computable',
    };
  }

  const dcf = parameters.dcf;
  const constants = { years: dcf.years, wacc: dcf.wacc, terminalGrowth: dcf.terminalGrowth };

  let lowerBound: number = dcf.bisection.lowerBoundGrowth;
  let upperBound: number = dcf.bisection.upperBoundGrowth;
  const valueAtLower = presentValueForGrowth(fcf0, lowerBound, constants) - marketCap;
  const valueAtUpper = presentValueForGrowth(fcf0, upperBound, constants) - marketCap;

  if (valueAtLower > 0 || valueAtUpper < 0) {
    return {
      impliedGrowth: null,
      historicalCagr,
      plausibility: null,
      iterations: 0,
      converged: false,
      reason: `implied growth falls outside the search bounds [${lowerBound}, ${upperBound}]`,
    };
  }

  let midpoint = (lowerBound + upperBound) / 2;
  let iterations = 0;

  for (iterations = 1; iterations <= dcf.bisection.maxIterations; iterations += 1) {
    midpoint = (lowerBound + upperBound) / 2;
    const valueAtMidpoint = presentValueForGrowth(fcf0, midpoint, constants) - marketCap;

    if (Math.abs(valueAtMidpoint) < dcf.bisection.tolerance * marketCap) {
      break;
    }

    if (valueAtMidpoint < 0) {
      lowerBound = midpoint;
    } else {
      upperBound = midpoint;
    }
  }

  const plausibility =
    historicalCagr !== null
      ? classifyPlausibility(midpoint, historicalCagr, dcf.plausibility)
      : null;

  return {
    impliedGrowth: midpoint,
    historicalCagr,
    plausibility,
    iterations,
    converged: true,
  };
}
