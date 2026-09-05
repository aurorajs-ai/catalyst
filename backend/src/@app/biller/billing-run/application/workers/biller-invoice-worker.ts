import { BillerBillingRunStageStageEnum } from '@api/graphql';
import { BillerBillingRunRollupService, BillerBillingRunStageProgressService } from '@app/biller/billing-run/shared';
import { BillerFindInvoiceByIdService, BillerUpdateInvoicesService } from '@app/biller/invoice';
import { BillerGetRemittancesService, BillerUpdateRemittanceByIdService } from '@app/biller/remittance';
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
 * as usual. A LATER close, once a remittance already exists, must NOT enqueue a second one (its
 * insert would violate the run's unique index and dead-letter the job) — the retried invoice
 * JOINS the existing remittance directly instead (spec: "A retried invoice joins the existing
 * remittance"), skipped only when the invoice itself is refund-flagged, mirroring the remittance
 * worker's own collection filter (CN-12).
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
    const remittance = existingRemittances[0];

    if (remittance === undefined) {
      await this.progressService.growStageTotal(runId, BillerBillingRunStageStageEnum.REMITTANCE, 1);
      await this.remittanceQueue.add('remittance', { runId });
      return;
    }

    const invoice = await this.findInvoiceByIdService.main(invoiceId);

    if (invoice.toRefund) {
      return;
    }

    await this.updateInvoicesService.main(
      { remittanceId: remittance.id },
      { where: { id: { eq: invoiceId } } },
    );
    await this.updateRemittanceByIdService.main({
      id: remittance.id,
      invoiceCount: remittance.invoiceCount + 1,
      totalAmount: Number(remittance.totalAmount) + Number(invoice.grossTotal),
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
