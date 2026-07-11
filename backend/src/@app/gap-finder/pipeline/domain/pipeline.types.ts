/**
 * Hand-maintained — transport-agnostic contract of the study-pipeline orchestrator flow
 * (design D1-D3 of add-gap-finder-study-pipeline). Domain layer: no framework import, no
 * `@api/graphql` dependency — the composite handler (`application/launch-study.handler.ts`)
 * maps GraphQL enums onto these plain-string unions at the resolver boundary.
 *
 * `LaunchStudyOrigin`'s four literals mirror `GapFinderStudyRunOriginEnum` (study-run.aurora.yaml)
 * exactly — kept as a plain union here, not an import, to keep this file framework-free.
 */
export type LaunchStudyOrigin = 'MANUAL' | 'IDEA' | 'SPECIAL_SITUATION' | 'REQUARTERLY';

export const LAUNCH_STUDY_ORIGINS: readonly LaunchStudyOrigin[] = [
  'MANUAL',
  'IDEA',
  'SPECIAL_SITUATION',
  'REQUARTERLY',
];

export interface LaunchStudyPeerOverrides {
  add?: string[];
  remove?: string[];
}

/** Input of `LaunchStudyHandler.main` — the gate + fire-and-forget launch (design D3). */
export interface LaunchStudyRequest {
  ticker: string;
  origin: LaunchStudyOrigin;
  note?: string;
  /** Bypasses the FR-15 recent-study dedupe gate. Defaults to `false`. */
  force?: boolean;
  peerOverrides?: LaunchStudyPeerOverrides;
  /**
   * Accepted for forward-compatibility with the n8n contract (Fase 5) — NOT persisted or
   * enforced in v1 (design D6). Same-ticker double-submits are absorbed by the FR-15 gate alone.
   */
  idempotencyKey?: string;
}

/**
 * The ticker's most-recent `study`, surfaced informatively (dedupe blocked) or alongside a
 * proceeding launch (dedupe did not block — design D3 "en cualquier otro caso, viaja informativo").
 */
export interface ExistingRecentStudy {
  studyId: string;
  studyDate: string;
  verdict: string;
}

/**
 * `QUEUED` — a `study_run` was created and the background pipeline was scheduled.
 * `SKIPPED` — the FR-15 dedupe gate blocked the launch; no `study_run` was created.
 */
export type LaunchStudyStatus = 'QUEUED' | 'SKIPPED';

/** Response of `LaunchStudyHandler.main` — returned BEFORE the background pipeline completes. */
export interface LaunchStudyResponse {
  runId: string | null;
  status: LaunchStudyStatus;
  existingRecentStudy: ExistingRecentStudy | null;
}

export interface ValidateTickerResult {
  valid: boolean;
  name?: string;
  exchange?: string;
  currency?: string;
}

export interface PeersPreviewPeer {
  ticker: string;
}

export interface PeersPreviewResult {
  peers: PeersPreviewPeer[];
}
