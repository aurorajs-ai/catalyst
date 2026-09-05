import { BillerBillingRunStageStageEnum, BillerRemittanceStatusEnum } from '@api/graphql';
import { BillerBillingRunRollupService, BillerBillingRunStageProgressService } from '@app/biller/billing-run/shared';
import { BillerFindInvoiceByIdService, BillerUpdateInvoicesService } from '@app/biller/invoice';
import {
  BillerCreateRemittanceService,
  BillerGetRemittancesService,
  BillerUpdateRemittanceByIdService,
} from '@app/biller/remittance';
import { uuid } from '@aurorajs.dev/core-back';
import { BILLING_INVOICE_QUEUE, BILLING_PDF_QUEUE, BILLING_REMITTANCE_QUEUE } from '@config/bullmq';
import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export interface BillerInvoiceJobPayload {
  runId: string;
  invoiceId: string;
}

/**
 * The `invoice` worker (design D15, tasks 7.7/7.8) — one job per invoice. The invoice header and
 * its lines were already composed inside the customer worker's transaction (D2); this stage only
 * moves the pipeline forward: enqueues the `pdf` job for this invoice, and — exactly once, when
 * draining THIS call's own decrement takes the INVOICE stage's pending count to zero — settles the
 * run's remittance. The "exactly once" guarantee comes from
 * `BillerBillingRunStageProgressService.completeJob`'s race-free `closed` flag (see that
 * service's header comment), not from a second read here.
 *
 * A retried customer can reopen an already-drained INVOICE stage, so this stage can close MORE
 * THAN ONCE per run. The first close has no remittance yet — enqueue the single `remittance` job
 * as usual. A LATER close finds one or more existing remittances: if one of them is still `GENERATED`
 * (open), the retried invoice JOINS it directly (spec: "A retried invoice joins the existing
 * remittance"); once every remittance of the run is `SENT`, joining is no longer possible — the
 * bank already has that file — so a NEW remittance is created for the same run instead. "Complementary
 * remittance" is not a distinct kind of row: it is simply another remittance for the run. Either way,
 * a refund-flagged invoice is skipped, mirroring the remittance worker's own collection filter (CN-12).
 */
@Injectable()
@Processor(BILLING_INVOICE_QUEUE)
export class BillerInvoiceWorker extends WorkerHost {
  private readonly logger = new Logger(BillerInvoiceWorker.name);

  constructor(
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
    private readonly getRemittancesService: BillerGetRemittancesService,
    private readonly findInvoiceByIdService: BillerFindInvoiceByIdService,
    private readonly updateInvoicesService: BillerUpdateInvoicesService,
    private readonly updateRemittanceByIdService: BillerUpdateRemittanceByIdService,
    private readonly createRemittanceService: BillerCreateRemittanceService,
    @InjectQueue(BILLING_PDF_QUEUE) private readonly pdfQueue: Queue,
    @InjectQueue(BILLING_REMITTANCE_QUEUE) private readonly remittanceQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<BillerInvoiceJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerInvoiceJobPayload): Promise<void> {
    const { runId, invoiceId } = payload;

    const { closed } = await this.progressService.completeJob(
      runId,
      BillerBillingRunStageStageEnum.INVOICE,
    );

    await this.progressService.growStageTotal(runId, BillerBillingRunStageStageEnum.PDF, 1);
    await this.pdfQueue.add('pdf', { runId, invoiceId });

    if (closed) {
      await this.settleRemittance(runId, invoiceId);
    }

    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  private async settleRemittance(runId: string, invoiceId: string): Promise<void> {
    const existingRemittances = await this.getRemittancesService.main({
      where: { billingRunId: { eq: runId } },
    });

    if (existingRemittances.length === 0) {
      await this.progressService.growStageTotal(runId, BillerBillingRunStageStageEnum.REMITTANCE, 1);
      await this.remittanceQueue.add('remittance', { runId });
      return;
    }

    const invoice = await this.findInvoiceByIdService.main(invoiceId);

    if (invoice.toRefund) {
      return;
    }

    const openRemittance = existingRemittances.find(
      (candidate) => candidate.status === BillerRemittanceStatusEnum.GENERATED,
    );

    if (openRemittance === undefined) {
      // Every remittance of the run has already been SENT — the bank has that file, so it can no
      // longer receive an invoice. Produce a new one for the same run instead of reopening a sent
      // one. This is "the complementary remittance" the product owner settled: not a special kind
      // of row, simply another remittance.
      const newRemittanceId = uuid();
      await this.createRemittanceService.main({
        id: newRemittanceId,
        billingRunId: runId,
        period: existingRemittances[0].period,
        status: BillerRemittanceStatusEnum.GENERATED,
        isPartial: false,
        invoiceCount: 1,
        totalAmount: Number(invoice.grossTotal),
        generatedAt: new Date().toISOString(),
      });
      await this.updateInvoicesService.main(
        { remittanceId: newRemittanceId },
        { where: { id: { eq: invoiceId } } },
      );
      return;
    }

    await this.updateInvoicesService.main(
      { remittanceId: openRemittance.id },
      { where: { id: { eq: invoiceId } } },
    );
    await this.updateRemittanceByIdService.main({
      id: openRemittance.id,
      invoiceCount: openRemittance.invoiceCount + 1,
      totalAmount: Number(openRemittance.totalAmount) + Number(invoice.grossTotal),
    });
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<BillerInvoiceJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(`[BillerInvoiceWorker] onWorkerFailed: job has no runId. error=${error.message}`);
      return;
    }

    await this.failureRecorder.handleFailure({
      runId: job.data.runId,
      stage: BillerBillingRunStageStageEnum.INVOICE,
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
