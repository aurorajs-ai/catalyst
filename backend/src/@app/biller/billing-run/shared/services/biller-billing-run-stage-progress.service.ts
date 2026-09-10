import { BillerBillingRunStageStageEnum } from '@api/graphql';
// Deep import, NOT the `@app/biller/billing-run-stage` barrel: this service is reachable from
// billing-run's own barrel graph (via `.../cancel-billing-run/...handler.ts` →
// `@app/biller/billing-run/shared`), and
// `billing-run-stage/domain/biller-billing-run-stage.field-schema.ts:5` imports
// `@app/biller/billing-run` back — importing the billing-run-stage BARREL here would close that
// cycle. Same DI-cycle boot-failure family documented at `biller-billing-run-rollup.service.ts`'s
// billing-period import.
import { BillerCreateBillingRunStageService } from '@app/biller/billing-run-stage/application/create/biller-create-billing-run-stage.service';
import { BillerFindBillingRunStageService } from '@app/biller/billing-run-stage/application/find/biller-find-billing-run-stage.service';
import { BillerUpdateAndIncrementBillingRunStagesService } from '@app/biller/billing-run-stage/application/update/biller-update-and-increment-billing-run-stages.service';
import { BillerUpdateBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/update/biller-update-billing-run-stage-by-id.service';
import { DRIZZLE_CONNECTION, HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

import { BillerBillingRunRollupService } from './biller-billing-run-rollup.service';

export type BillerBillingRunStageName = BillerBillingRunStageStageEnum;

/**
 * Minimal transaction-opening surface this service needs (kept structural so unit tests mock it
 * without a live Postgres) — same shape as `hub-create-app.handler.ts`'s connection interface.
 */
export interface BillerBillingRunTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

export interface BillerBillingRunStageSettleResult {
  jobsPending: number;
  /** true when THIS call's decrement drained the stage's pending count to zero. */
  closed: boolean;
}

/**
 * Stage-counter mechanics for the billing run pipeline (design D3/D15, tasks group 8).
 *
 * Every mutation goes through the generated `UpdateAndIncrement` service — one atomic
 * `UPDATE ... SET c = c + n` statement, never a read-then-write (the exact lost-update race design
 * D3 names: two workers reading `jobsCompleted = 5`, both computing 6, one completion vanishing).
 *
 * `completeJob`/`failJob` also need to know, race-free, whether THIS call is the one that drained
 * the stage's `jobsPending` to zero (so the caller enqueues the next stage's job exactly once).
 * A plain read after the write is NOT race-free: two concurrent completions could both read
 * "pending = 0" after each other's commits. The fix is to run the increment and the read inside
 * the SAME database transaction — the increment holds the row lock for the whole transaction
 * (not just the one statement), so no concurrent decrement can interleave before this call's own
 * read, and read-your-own-writes gives back exactly this call's result.
 */
@Injectable()
export class BillerBillingRunStageProgressService {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BillerBillingRunTransactionalConnection,
    private readonly createStageService: BillerCreateBillingRunStageService,
    private readonly incrementStageService: BillerUpdateAndIncrementBillingRunStagesService,
    private readonly updateStageService: BillerUpdateBillingRunStageByIdService,
    private readonly findStageService: BillerFindBillingRunStageService,
    private readonly rollupService: BillerBillingRunRollupService,
  ) {}

  /**
   * Creates the stage row when a stage begins; jobsPending starts equal to jobsTotal.
   *
   * A stage started with ZERO jobs (e.g. CUSTOMER when the cycle worker selects no billable
   * customer) is already closed the instant it is created — no worker will ever call
   * completeJob()/failJob() for it, because no job was ever enqueued. Without this, the run-level
   * rollup is never re-checked once such a stage is the last one standing, and the run is stuck
   * IN_PROGRESS forever even though every stage has, in fact, drained to zero (bug found in the
   * OpenSpec change's own group-10 integration pass — see design.md's deferred-follow-ups note).
   * Stamping `finishedAt` here too keeps a zero-job stage indistinguishable, to any reader, from
   * one a worker closed through settleJob().
   */
  async startStage(
    runId: string,
    stage: BillerBillingRunStageName,
    jobsTotal: number,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const isAlreadyClosed = jobsTotal === 0;

    await this.createStageService.main(
      {
        id: uuid(),
        billingRunId: runId,
        stage,
        jobsTotal,
        jobsPending: jobsTotal,
        jobsCompleted: 0,
        jobsFailed: 0,
        startedAt: new Date().toISOString(),
        finishedAt: isAlreadyClosed ? new Date().toISOString() : null,
      },
      handlerMeta,
    );

    if (isAlreadyClosed) {
      await this.rollupService.finalizeIfFullyClosed(runId, handlerMeta);
    }
  }

  /** Grows an already-started stage's denominator when a job is enqueued for it dynamically. */
  async growStageTotal(
    runId: string,
    stage: BillerBillingRunStageName,
    by: number,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.incrementStageService.main(
      { jobsTotal: by, jobsPending: by },
      { where: { billingRunId: { eq: runId }, stage: { eq: stage } } },
      undefined,
      handlerMeta,
    );
  }

  async completeJob(
    runId: string,
    stage: BillerBillingRunStageName,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStageSettleResult> {
    return this.settleJob(runId, stage, { jobsCompleted: 1, jobsPending: -1 }, handlerMeta);
  }

  async failJob(
    runId: string,
    stage: BillerBillingRunStageName,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStageSettleResult> {
    return this.settleJob(runId, stage, { jobsFailed: 1, jobsPending: -1 }, handlerMeta);
  }

  private async settleJob(
    runId: string,
    stage: BillerBillingRunStageName,
    incrementPayload: Record<string, number>,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStageSettleResult> {
    return this.db.transaction(async (tx) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const where = { where: { billingRunId: { eq: runId }, stage: { eq: stage } } };

      await this.incrementStageService.main(incrementPayload, where, undefined, txMeta);

      const stageRow = await this.findStageService.main(where, undefined, txMeta);
      const closed = stageRow.jobsPending === 0;

      if (closed) {
        await this.updateStageService.main(
          { id: stageRow.id, finishedAt: new Date().toISOString() },
          undefined,
          txMeta,
        );
      }

      return { jobsPending: stageRow.jobsPending, closed };
    });
  }
}
