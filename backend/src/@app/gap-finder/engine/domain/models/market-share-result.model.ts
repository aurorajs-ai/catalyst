/** §7 — one fiscal year of the 5-year revenue-share series. */
export interface MarketShareYear {
  fiscalYear: number;
  revenueSharePct: number | null;
  peersIncluded: string[];
  reason?: string;
}

/** §7 — one fiscal year of the ND/EBITDA-vs-peer-median series. */
export interface RelativeDebtYear {
  fiscalYear: number;
  companyNetDebtToEbitda: number | null;
  peerMedianNetDebtToEbitda: number | null;
  validPeerCount: number;
}
