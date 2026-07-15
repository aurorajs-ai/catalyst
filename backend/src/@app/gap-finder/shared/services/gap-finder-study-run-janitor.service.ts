import { GapFinderStudyRunStatusEnum } from '@api/graphql';
import {
  GapFinderGetStudyRunsHandler,
  GapFinderUpdateStudyRunByIdHandler,
} from '@app/gap-finder/study-run';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Staleness window (design D6, add-gap-finder-system-health), **exported** — the system-health
 * pipeline aggregator (`@app/gap-finder/system-health`) imports this SAME constant to compute
 * `stuckRuns`: single source of truth for "what counts as hung", so the view and the sweep can
 * never disagree. The V2 pipeline (INGESTION → CALCULATION → PERSISTENCE) completes in
 * seconds-to-a-few-minutes; a run 30 minutes in a non-terminal state is unambiguously a crashed
 * process, not a legitimately slow one.
 */
export const STALE_RUN_MINUTES = 30;

const NON_TERMINAL_STATUSES = [
  GapFinderStudyRunStatusEnum.QUEUED,
  GapFinderStudyRunStatusEnum.RUNNING,
];

export interface StudyRunJanitorRunResult {
  swept: number;
}

/**
 * Crash-recovery janitor (design D6, closes the V2 follow-up D5): sweeps `study_run` rows stuck in
 * a NON-terminal status (`QUEUED`/`RUNNING`) whose `updatedAt` is older than
 * {@link STALE_RUN_MINUTES} — a fire-and-forget pipeline whose process died mid-flight leaves
 * exactly this signature (no supervisor ever closes it otherwise). Transitions each to `FAILED`
 * with the EXACT BR-GAPFINDER-018 semantics: `error: 'timeout/crash janitor'`, `finishedAt: now`,
 * `currentStep: null`, and `studyId` left UNTOUCHED (stays `NULL` — an orphaned run never reached
 * PERSISTENCE). Barre `QUEUED` too (not just `RUNNING`): a process that crashes right after
 * creating the row, before flipping it to `RUNNING`, leaves the same orphan signature; the
 * staleness window already protects a freshly-created `QUEUED` row (its `updatedAt` is recent).
 *
 * Idempotent and honest, calque `GapFinderSurveillanceService`'s per-item skip: a run already
 * `DONE`/`FAILED` is never even fetched (only non-terminal statuses are queried), so it can never
 * be re-processed; each row's write is independent — one failure does not roll back the others.
 */
@Injectable()
export class GapFinderStudyRunJanitorService {
  private readonly logger = new Logger(GapFinderStudyRunJanitorService.name);

  constructor(
    private readonly getStudyRunsHandler: GapFinderGetStudyRunsHandler,
    private readonly updateStudyRunByIdHandler: GapFinderUpdateStudyRunByIdHandler,
  ) {}

  async run(): Promise<StudyRunJanitorRunResult> {
    const nonTerminalRuns = await this.getStudyRunsHandler.main({
      where: { status: { in: NON_TERMINAL_STATUSES } },
    });

    const now = new Date();
    const staleCutoff = now.getTime() - STALE_RUN_MINUTES * 60_000;

    const staleRuns = nonTerminalRuns.filter((run: any) => {
      const updatedAt = run.updatedAt ? new Date(run.updatedAt).getTime() : NaN;
      return !Number.isNaN(updatedAt) && updatedAt < staleCutoff;
    });

    let swept = 0;

    for (const run of staleRuns) {
      try {
        await this.updateStudyRunByIdHandler.main({
          id: run.id,
          status: GapFinderStudyRunStatusEnum.FAILED,
          error: 'timeout/crash janitor',
          finishedAt: now.toISOString(),
          currentStep: null,
        });
        swept += 1;
      } catch (error) {
        this.logger.warn(
          `Gap-finder study-run janitor: could not sweep run "${run.id}": ${String(error)}`,
        );
      }
    }

    return { swept };
  }
}
