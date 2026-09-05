import { BillerBillingRunStageStageEnum } from '@api/graphql';
import {
  BillerBillingRunRemittanceSettlementService,
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
} from '@app/biller/billing-run/shared';
import { BILLING_INVOICE_QUEUE, BILLING_PDF_QUEUE } from '@config/bullmq';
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
 * run's remittance via `BillerBillingRunRemittanceSettlementService` (design F5). The "exactly
 * once" guarantee comes from `BillerBillingRunStageProgressService.completeJob`'s race-free
 * `closed` flag (see that service's header comment), not from a second read here.
 *
 * The settlement logic itself is SHARED with the customer worker (design F5): the INVOICE stage's
 * reserved-slot accounting (its `jobsTotal` is set to the customer population size at CYCLE time,
 * not grown one invoice at a time) means the stage can ALSO be drained to zero by a customer that
 * had nothing to bill or that permanently dead-lettered — neither of which produces an invoice for
 * THIS call to settle, hence `BillerBillingRunRemittanceSettlementService.settle()` taking an
 * OPTIONAL invoice id.
 */
@Injectable()
@Processor(BILLING_INVOICE_QUEUE)
export class BillerInvoiceWorker extends WorkerHost {
  private readonly logger = new Logger(BillerInvoiceWorker.name);

  constructor(
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
    private readonly remittanceSettlementService: BillerBillingRunRemittanceSettlementService,
    @InjectQueue(BILLING_PDF_QUEUE) private readonly pdfQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<BillerInvoiceJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerInvoiceJobPayload): Promise<void> {
    const { runId, invoiceId } = payload;

    // Work first, accounting last. BullMQ retries a job that throws, so any statement placed
    // BEFORE the stage decrement is re-run harmlessly, while the decrement itself would be spent
    // once per attempt — four times for one invoice with the default three attempts plus the
    // dead-letter's failJob. That closes the stage while other customers are still in flight,
    // which is the exact premature close F5 exists to remove, and then drives jobsPending
    // negative so the run can never be closed. Growing the PDF total before enqueuing keeps the
    // denominator ahead of the job, so a retry that re-enqueues stays self-consistent.
    await this.progressService.growStageTotal(runId, BillerBillingRunStageStageEnum.PDF, 1);
    await this.pdfQueue.add('pdf', { runId, invoiceId });

    const { closed } = await this.progressService.completeJob(
      runId,
      BillerBillingRunStageStageEnum.INVOICE,
    );

    if (closed) {
      await this.remittanceSettlementService.settle(runId, invoiceId);
    }

    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<BillerInvoiceJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(`[BillerInvoiceWorker] onWorkerFailed: job has no runId. error=${error.message}`);
      return;
    }

    const { deadLettered, closed } = await this.failureRecorder.handleFailure({
      runId: job.data.runId,
      stage: BillerBillingRunStageStageEnum.INVOICE,
      jobId: job.id ?? 'unknown',
      attemptsMade: job.attemptsMade,
      maxAttempts: job.opts?.attempts ?? 1,
      error,
    });

    if (!deadLettered) {
      return;
    }

    // A dead-letter drains the stage exactly like a success does, so it owes the same closure
    // work: without this, a run whose LAST invoice job dead-letters completes carrying no
    // remittance at all, while its other invoices are perfectly collectible (spec: "A run with
    // failures produces a partial remittance"). No invoice id is passed — this closure was not
    // produced by an invoice that completed, and the remittance worker collects the run's
    // collectible invoices itself.
    if (closed) {
      await this.remittanceSettlementService.settle(job.data.runId);
    }

    await this.rollupService.finalizeIfFullyClosed(job.data.runId);
  }
}
