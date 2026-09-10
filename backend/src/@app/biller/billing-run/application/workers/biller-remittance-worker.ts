import { BillerBillingRunStageStageEnum, BillerRemittanceStatusEnum } from '@api/graphql';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run';
// Deep-path imports, NOT the `@app/biller/billing-run-error`, `@app/biller/invoice` or
// `@app/biller/remittance` barrels: each sibling module's own field-schema
// (`billing-run-error/domain/biller-billing-run-error.field-schema.ts:5`,
// `invoice/domain/biller-invoice.field-schema.ts:5`,
// `remittance/domain/biller-remittance.field-schema.ts:5`) imports `@app/biller/billing-run` back.
// Reachability from billing-run's own barrel is not fully verified for this worker, so this is the
// same conservative call as the billing-period deep import in `biller-billing-run-rollup.service.ts`.
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
import {
  billerAddAmounts,
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
} from '@app/biller/billing-run/shared';
import { BillerGetInvoicesService } from '@app/biller/invoice/application/get/biller-get-invoices.service';
import { BillerUpdateInvoicesService } from '@app/biller/invoice/application/update/biller-update-invoices.service';
import { BillerCreateRemittanceService } from '@app/biller/remittance/application/create/biller-create-remittance.service';
import { uuid } from '@aurorajs.dev/core-back';
import { BILLING_REMITTANCE_QUEUE } from '@config/bullmq';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';

import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export interface BillerRemittanceJobPayload {
  runId: string;
}

/**
 * The `remittance` worker (design D15, tasks 7.7/7.8) — one job per run. Collects the run's
 * collectible invoices (refund flag clear — CN-12/CA-25), writes the remittance row as
 * `GENERATED`, flags it partial when the run had ANY error row (a dead-lettered job), and stamps
 * the remittance reference onto each collected invoice. Writing the SEPA file is out of scope for
 * this change; the record it would be written from is not (design D15).
 */
@Injectable()
@Processor(BILLING_REMITTANCE_QUEUE)
export class BillerRemittanceWorker extends WorkerHost {
  private readonly logger = new Logger(BillerRemittanceWorker.name);

  constructor(
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly getInvoicesService: BillerGetInvoicesService,
    private readonly updateInvoicesService: BillerUpdateInvoicesService,
    private readonly createRemittanceService: BillerCreateRemittanceService,
    private readonly getErrorsService: BillerGetBillingRunErrorsService,
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
  ) {
    super();
  }

  async process(job: Job<BillerRemittanceJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerRemittanceJobPayload): Promise<void> {
    const { runId } = payload;

    const run = await this.findRunByIdService.main(runId);
    const invoices = await this.getInvoicesService.main({
      where: { and: [{ billingRunId: { eq: runId } }, { toRefund: { eq: false } }] },
    });
    const errors = await this.getErrorsService.main({ where: { billingRunId: { eq: runId } } });

    const totalAmount = billerAddAmounts(
      ...invoices.map((invoice: { grossTotal: number | string }) => invoice.grossTotal),
    );

    const remittanceId = uuid();

    await this.createRemittanceService.main({
      id: remittanceId,
      billingRunId: runId,
      period: run.period,
      status: BillerRemittanceStatusEnum.GENERATED,
      isPartial: errors.length > 0,
      invoiceCount: invoices.length,
      totalAmount,
      generatedAt: new Date().toISOString(),
    });

    if (invoices.length > 0) {
      await this.updateInvoicesService.main(
        { remittanceId },
        { where: { id: { in: invoices.map((invoice: { id: string }) => invoice.id) } } },
      );
    }

    await this.progressService.completeJob(runId, BillerBillingRunStageStageEnum.REMITTANCE);
    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BillerRemittanceJobPayload> | undefined,
    error: Error,
  ): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(
        `[BillerRemittanceWorker] onWorkerFailed: job has no runId. error=${error.message}`,
      );
      return;
    }

    await this.failureRecorder.handleFailure({
      runId: job.data.runId,
      stage: BillerBillingRunStageStageEnum.REMITTANCE,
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
