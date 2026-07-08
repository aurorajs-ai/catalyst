/**
 * TypeScript mirror of the `study.fullReport` JSONB slices the V3 verdict header reads (design.md
 * "Technical checks" #2 and #3, HR-ACL-001 — no `as unknown as`). `fullReport` is exposed over
 * GraphQL as the opaque `JSON` scalar (codegen types it `any`), same convention as
 * `backtest-run.params` (see `backtesting.types.ts`) — these interfaces are the ONLY thing standing
 * between the report view and a silent shape mismatch. They mirror, field for field:
 *   - backend/src/@app/gap-finder/engine/domain/models/study-delta-result.model.ts (`StudyDeltaResult`)
 *   - the `appendix.{engine_version,generated_at}` slice written by
 *     `compute-study.handler.ts` (`buildFullReport`)
 *
 * Do NOT hand-roll field access on the raw `fullReport` payload elsewhere — always go through
 * `parseStudyDelta` / `parseReportAppendix` (report.mapper.ts).
 */
import type { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';

export const STUDY_DELTA_ATTRIBUTION = {
  PRICE: 'price',
  FUNDAMENTALS: 'fundamentals',
  COMPOSITION_CHANGED: 'composition_changed',
} as const;

export type StudyDeltaAttribution =
  (typeof STUDY_DELTA_ATTRIBUTION)[keyof typeof STUDY_DELTA_ATTRIBUTION];

export interface StudyDeltaVerdictTransition {
  previous: GapFinderStudyVerdictEnum;
  current: GapFinderStudyVerdictEnum;
}

/**
 * Mirrors `StudyDeltaResult` (design.md technical check 2) — the engine's COARSE attribution of
 * why the study moved vs the previous one for the same company. NOT a per-driver euro breakdown.
 */
export interface StudyDeltaView {
  hasPrevious: boolean;
  reason?: string;
  deltaScore: number | null;
  deltaUpsideBasePct: number | null;
  deltaVerdict: StudyDeltaVerdictTransition | null;
  attribution: StudyDeltaAttribution | null;
  comparable: boolean;
}

/** Mirrors `fullReport.appendix.{engine_version,generated_at}` (design.md technical check 3). */
export interface StudyReportAppendix {
  engineVersion: string | null;
  generatedAt: string | null;
}

/**
 * One section of the 13-section narrative report template
 * (`gap-finder/plantilla-informe-estudio.md` §0-12), parsed out of `fullReport.narrative_md` — the
 * schema's ONLY narrative field (`Esquema del full_report (JSONB)`; there is no structured
 * per-section array yet). `narrative_md` is `null` today (no AI layer) — `parseReportSections`
 * returns `[]` in that case so `ReportSections` can render its first-class "sin dato" state
 * (V3 report layout, "Secciones del informe").
 */
export interface ReportSectionView {
  title: string;
  wordCount: number;
  body: string;
}
