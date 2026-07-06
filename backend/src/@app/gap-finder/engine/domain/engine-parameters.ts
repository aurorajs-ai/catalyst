/**
 * Versioned parameters of the Valuation Gap Finder engine (design D3).
 *
 * `ENGINE_VERSION` plus every scoring parameter live in this single unit. Changing ANY value
 * here requires a version bump in the same commit — the golden datasets (block 5) pin the
 * current values and will fail visibly if a parameter drifts without a version change. This is
 * what makes two studies "comparable": same engineVersion ⇒ same parameters ⇒ same formulas.
 *
 * Reference: `gap-finder/valuation-gap-tool-v2.md` §4 (baremo), §5 (fair value + DCF inverso).
 */
export const ENGINE_VERSION = '1.1.0';

export const ENGINE_PARAMETERS = Object.freeze({
  version: ENGINE_VERSION,

  /**
   * §4 step 4 — composite score weights per multiple. PRD's suggested split: EV/EBITDA is the
   * highest-weighted because it is capital-structure neutral (best comparator across peers with
   * different leverage); EV/Sales is lowest because it is the fallback for companies without
   * earnings, not a primary valuation lens.
   */
  multipleWeights: Object.freeze({
    evEbitda: 0.35,
    peFwd: 0.3,
    pFcf: 0.25,
    evSales: 0.1,
  }),

  /** §4 step 5 — verdict classification boundaries, EXACT per the spec's table. */
  verdictThresholds: Object.freeze({
    low: 0.1,
    high: 0.3,
  }),

  /**
   * §4 step 2 — growth adjustment factor `k` in `gap_adj = gap - k * (CAGR_company - CAGR_peers)`.
   * Default k = 0.5: a 10-point CAGR advantage over peers shaves 5 points off the apparent
   * premium/discount. Chosen as a conservative midpoint (neither ignoring growth differentials
   * nor letting them fully cancel out the raw multiple gap) — Fase 3b calibrates this against
   * realized returns; the version bump mechanism is what makes that recalibration safe.
   */
  growthAdjustmentK: 0.5,

  /**
   * §4 step 3 — debt penalty. Triggers when company ND/EBITDA exceeds peer median + 1 turn.
   * `penaltyPerTurn`: each full turn of excess leverage adds 5 points to the composite score
   * (pushes the verdict AWAY from "undervalued" — a debt-driven discount is not a bargain).
   * `maxPenalty`: capped at 30 points so a single factor cannot alone flip a verdict across the
   * entire spectrum (bounds the penalty's influence to roughly one classification band).
   * Both defaults are reasoned starting points documented for Fase 3b's calibration.
   */
  debtPenalty: Object.freeze({
    thresholdOverPeerMedian: 1,
    penaltyPerTurn: 0.05,
    maxPenalty: 0.3,
  }),

  /** §4 border — fewer than 2 computable multiples yields NOT_RATED (no study persisted). */
  minComputableMultiples: 2,

  /** §4 border — fewer than 3 valid peers for a given multiple flags `peerGroupWeak`. */
  peerGroupWeakMinPeers: 3,

  /** §4 border / §1.4 — CAGR windows evaluated in this order; first with ≥3 data points wins. */
  cagrWindows: Object.freeze([10, 5, 3]),

  /**
   * §5 — inverse DCF constants. `wacc` default 10%: a standard mid-point discount rate for US
   * large/mid-cap equities (Damodaran's long-run average implied equity risk premium + risk-free
   * rate); `terminalGrowth` 2.5%: roughly long-run nominal GDP growth, a conservative perpetuity
   * assumption. Both are versioned defaults — Fase 3b recalibrates per sector once backtesting
   * data exists.
   */
  dcf: Object.freeze({
    years: 10,
    wacc: 0.1,
    terminalGrowth: 0.025,
    bisection: Object.freeze({
      tolerance: 0.0001,
      maxIterations: 100,
      lowerBoundGrowth: -0.5,
      upperBoundGrowth: 1,
    }),
    /**
     * Plausibility bands: implied growth within `plausibleMaxDelta` of the historical CAGR reads
     * as "plausible"; within `exigentMaxDelta` reads as "exigente" (demanding but not absurd);
     * beyond that, "implausible".
     */
    plausibility: Object.freeze({
      plausibleMaxDelta: 0.02,
      exigentMaxDelta: 0.08,
    }),
  }),

  /** §6 border — fewer than 2 evaluable vintages yields `insufficientData: true`, haircut 0. */
  trackRecord: Object.freeze({
    minEvaluableVintages: 2,
    maxHaircut: 0.5,
  }),

  /** §7 — both the market-share and relative-debt series look back this many fiscal years. */
  marketShare: Object.freeze({
    lookbackYears: 5,
  }),

  /**
   * Rounding scales mirrored from the `study` / `market-share` schemas (D4 decimal families):
   * scores and multiples [10,4], prices [12,4], percentages [8,4]. Calculators work with native
   * `number` internally; rounding happens only at the final result boundary (shared helper).
   */
  rounding: Object.freeze({
    scoresAndMultiples: Object.freeze([10, 4] as const),
    prices: Object.freeze([12, 4] as const),
    percentages: Object.freeze([8, 4] as const),
  }),
});
