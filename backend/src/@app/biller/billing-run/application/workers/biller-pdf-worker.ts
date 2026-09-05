import { BillerBillingRunStageStageEnum } from '@api/graphql';
import { BillerBillingRunRollupService, BillerBillingRunStageProgressService } from '@app/biller/billing-run/shared';
import { BILLING_PDF_QUEUE } from '@config/bullmq';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';

import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export interface BillerPdfJobPayload {
  runId: string;
  invoiceId: string;
}

/**
 * The `pdf` worker (design D15, tasks 7.7/7.8) — one job per invoice, and in THIS change a
 * deliberate no-op: it exists so the decoupling the acceptance criteria require is structurally
 * real (the calculation completes without waiting for it). Rendering the actual PDF lands in a
 * later change; here the only work is closing this job's own stage counters.
 */
@Injectable()
@Processor(BILLING_PDF_QUEUE)
export class BillerPdfWorker extends WorkerHost {
  private readonly logger = new Logger(BillerPdfWorker.name);

  constructor(
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
  ) {
    super();
  }

  async process(job: Job<BillerPdfJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerPdfJobPayload): Promise<void> {
    await this.progressService.completeJob(payload.runId, BillerBillingRunStageStageEnum.PDF);
    await this.rollupService.finalizeIfFullyClosed(payload.runId);
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<BillerPdfJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(`[BillerPdfWorker] onWorkerFailed: job has no runId. error=${error.message}`);
      return;
    }

    await this.failureRecorder.handleFailure({
      runId: job.data.runId,
      stage: BillerBillingRunStageStageEnum.PDF,
      jobId: job.id ?? 'unknown',
      attemptsMade: job.attemptsMade,
      maxAttempts: job.opts?.attempts ?? 1,
      error,
    });

    if (job.attemptsMade >= (job.opts?.attempts ?? 1)) {
      await this.rollupService.finalizeIfFullyClosed(job.data.runId);
    }
  }
}
