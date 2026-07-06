/**
 * Capability catalogue a source adapter can declare (PRD §4.3, full catalogue for forward
 * compatibility). FMP implements only fundamentals/estimates/peers/profile today (Solution
 * mode, HR-MODES-001) — the remaining capabilities arrive with their own sources/phases.
 */
export const CAPABILITY = {
  FUNDAMENTALS: 'fundamentals',
  ESTIMATES: 'estimates',
  QUOTES: 'quotes',
  PEERS: 'peers',
  PROFILE: 'profile',
  NEWS_SENTIMENT: 'news-sentiment',
  SOCIAL_SENTIMENT: 'social-sentiment',
  SHORT_INTEREST: 'short-interest',
  INSIDER_TRADES: 'insider-trades',
  MACRO_SERIES: 'macro-series',
  IDEAS: 'ideas',
  FILINGS: 'filings',
  ETF_FLOWS: 'etf-flows',
} as const;

export type Capability = (typeof CAPABILITY)[keyof typeof CAPABILITY];

/**
 * Matches `GapFinderSourceRegistryFieldSchema.health` enumOptions
 * (`sources/source-registry.aurora.yaml`).
 */
export const HEALTH_STATUS = {
  HEALTHY: 'HEALTHY',
  DEGRADED: 'DEGRADED',
  DOWN: 'DOWN',
  UNKNOWN: 'UNKNOWN',
} as const;

export type HealthStatus = (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS];

/**
 * Base contract every capability-scoped provider extends (PRD §4.3 `SourceAdapter`).
 * `healthcheck()` is part of the contract today but NOT wired to runtime in Fase 2a
 * (FR-36 runtime healthchecks are a Fase 2b non-goal — see design.md Risks/Trade-offs).
 */
export interface SourceAdapter {
  readonly id: string;
  readonly capabilities: Capability[];
  healthcheck(): Promise<HealthStatus>;
}
