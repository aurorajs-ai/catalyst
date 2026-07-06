/** §6 — one evaluated vintage (target fiscal year reached actuals). */
export interface EvaluatedVintage {
  targetFiscalYear: number;
  estimateDate: string;
  revenueEstimate: number;
  revenueActual: number;
  deviation: number;
}

/** §6 — consensus track record: deviation per fulfilled vintage, mean bias, suggested haircut. */
export interface TrackRecordResult {
  insufficientData: boolean;
  evaluatedVintages: EvaluatedVintage[];
  bias: number | null;
  suggestedHaircut: number;
}
