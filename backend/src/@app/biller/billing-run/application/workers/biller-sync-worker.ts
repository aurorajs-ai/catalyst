import { BillerBillingRunStageStageEnum, BillerBillingRunStateEnum } from '@api/graphql';
// Deep import, NOT the `@app/biller/billing-period` barrel:
// `billing-period/domain/biller-billing-period.field-schema.ts:5` imports `@app/biller/billing-run`
// back. This worker is not reached through billing-run's own
// barrel today, but the same DI-cycle boot-failure family is documented at
// `biller-billing-run-rollup.service.ts`'s billing-period import, and confirming safety here needs
// the `test:e2e` app-boot probe, which this environment cannot run — left deep-path conservatively.
import { BillerGetBillingPeriodsService } from '@app/biller/billing-period/application/get/biller-get-billing-periods.service';
import {
  BillerFindBillingRunByIdService,
  BillerUpdateBillingRunByIdService,
} from '@app/biller/billing-run';
import {
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
} from '@app/biller/billing-run/shared';
import { BILLING_CYCLE_QUEUE, BILLING_SYNC_QUEUE } from '@config/bullmq';
import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export interface BillerSyncJobPayload {
  runId: string;
}

/**
 * The `sync` worker (design D15, tasks 7.1/7.2) — one job per run. In this proof of concept the
 * simulated CRM face and the biller share one database, so there is no external system to
 * reconcile; the stage instead performs the validation the state machine assigns to `VALIDATING`:
 * the period is free and not already billed (the launch handler's own unique-index guard is the
 * primary defence — see design D7 — this is the defence-in-depth check the state machine names).
 *
 * `process()` delegates to the public `dispatch()` method so tests can call it directly without
 * wiring the `@Processor` decorator, following `SapSyncWorker`'s documented reason (BullMQ's
 * import chain does not survive ts-jest).
 *
 * Both ways this stage can end the run FAILED — the `alreadyBilled` business refusal above, and a
 * genuine throw exhausting its retries below — go through `BillerBillingRunRollupService.failRun`,
 * which sets the run FAILED with the reason AND releases the period-registry row in one
 * transaction. Without that, a SYNC-stage throw would leave the run stuck IN_PROGRESS forever: no
 * later stage row ever gets created, so `finalizeIfFullyClosed`'s "every stage closed" check can
 * never become true.
 */
@Injectable()
@Processor(BILLING_SYNC_QUEUE)
export class BillerSyncWorker extends WorkerHost {
  private readonly logger = new Logger(BillerSyncWorker.name);

  constructor(
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly updateRunService: BillerUpdateBillingRunByIdService,
    private readonly getBillingPeriodsService: BillerGetBillingPeriodsService,
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
    @InjectQueue(BILLING_CYCLE_QUEUE) private readonly cycleQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<BillerSyncJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerSyncJobPayload): Promise<void> {
    const { runId } = payload;

    // CREATED → VALIDATING (spec: "The run walks a single state machine"). The SYNC stage IS the
    // validation the state machine names — see this class's header comment — so the run must be
    // observably VALIDATING for the whole duration of this job, not skip straight to IN_PROGRESS.
    // Guarded on CREATED, the way F4 guards every other transition: a BullMQ retry of this job
    // would otherwise write VALIDATING over a run that already reached IN_PROGRESS, walking the
    // panel's stepper backwards.
    const runBeforeValidation = await this.findRunByIdService.main(runId);

    if (runBeforeValidation.state !== BillerBillingRunStateEnum.CREATED) {
      this.logger.warn(
        `[BillerSyncWorker] run "${runId}" is already ${runBeforeValidation.state}; skipping the sync stage instead of restarting it.`,
      );
      return;
    }

    await this.updateRunService.main({ id: runId, state: BillerBillingRunStateEnum.VALIDATING });

    await this.progressService.startStage(runId, BillerBillingRunStageStageEnum.SYNC, 1);

    const run = await this.findRunByIdService.main(runId);
    const periods = await this.getBillingPeriodsService.main({
      where: { period: { eq: run.period } },
    });
    const registryRow = periods[0];

    const alreadyBilled = registryRow !== undefined && registryRow.billedAt !== null;

    if (alreadyBilled) {
      await this.rollupService.failRun(
        runId,
        `Period "${run.period}" is already billed; delete it before relaunching.`,
      );
      await this.progressService.completeJob(runId, BillerBillingRunStageStageEnum.SYNC);
      return;
    }

    await this.updateRunService.main({
      id: runId,
      state: BillerBillingRunStateEnum.IN_PROGRESS,
    });
    await this.progressService.completeJob(runId, BillerBillingRunStageStageEnum.SYNC);

    await this.cycleQueue.add('cycle', { runId });

    // Defensive, mirrors the same call every other worker makes after closing its own stage job
    // (see BillerCycleWorker for the scenario where this class of check is load-bearing: a
    // zero-customer cycle). Structurally a no-op here today — the CYCLE stage row cannot exist
    // yet when SYNC closes — but keeping the pattern uniform means a future change to the pipeline
    // order cannot silently reopen the same "nobody asks" hole this fix closes.
    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<BillerSyncJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(
        `[BillerSyncWorker] onWorkerFailed: job has no runId. error=${error.message}`,
      );
      return;
    }

    await this.failureRecorder.handleFailure({
      runId: job.data.runId,
      stage: BillerBillingRunStageStageEnum.SYNC,
      jobId: job.id ?? 'unknown',
      attemptsMade: job.attemptsMade,
      maxAttempts: job.opts?.attempts ?? 1,
      error,
    });

    if (job.attemptsMade >= (job.opts?.attempts ?? 1)) {
      await this.rollupService.failRun(job.data.runId, error.message);
    }
  }
}
