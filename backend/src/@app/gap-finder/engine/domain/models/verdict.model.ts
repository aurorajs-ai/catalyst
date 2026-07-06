/**
 * Five-level verdict of the baremo (§4 step 5), mirrored from `study.aurora.yaml`'s
 * `verdict` enum. `NOT_RATED` is NOT part of this enum — it lives only on `EngineResult` as a
 * separate `notRated: boolean` flag, because a NOT_RATED result is never persisted as a study
 * (design D4): the enum stays a pure mirror of the persisted contract.
 */
export const VERDICT = {
  HIGHLY_OVERVALUED: 'HIGHLY_OVERVALUED',
  OVERVALUED: 'OVERVALUED',
  FAIRLY_VALUED: 'FAIRLY_VALUED',
  UNDERVALUED: 'UNDERVALUED',
  HIGHLY_UNDERVALUED: 'HIGHLY_UNDERVALUED',
} as const;

export type Verdict = (typeof VERDICT)[keyof typeof VERDICT];
