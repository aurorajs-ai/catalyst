import { BillerBillingRunStageStageEnum, BillerCustomer } from '@api/graphql';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import {
  BillerBillingRunRollupService,
  BillerBillingRunStageProgressService,
} from '@app/biller/billing-run/shared';
import { BillerGetCustomersService } from '@app/biller/customer';
import { BILLING_CUSTOMER_QUEUE, BILLING_CYCLE_QUEUE } from '@config/bullmq';
import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export interface BillerCycleJobPayload {
  runId: string;
}

const CUSTOMER_PAGE_LIMIT = 1000;

/**
 * The `cycle` worker (design D10/D15, tasks 7.3/7.4) — one job per run. Selects the billable
 * population by keyset — never `offset` — because `get()` applies no default limit (see
 * design.md Context): an unbounded read of the population would materialise every matching
 * customer in one process. Pages of `CUSTOMER_PAGE_LIMIT` rows, ordered by `rowId` ascending
 * (the DSL's own cap on an explicit `limit` is `DEFAULT_MAX_LIMIT = 10000`, comfortably above
 * this page size), looping until a short page signals the last one.
 *
 * Sets the `CUSTOMER` stage's `jobsTotal` BEFORE fanning out (so the progress line has a
 * denominator from the very first completion), and pre-creates the `INVOICE`/`PDF`/`REMITTANCE`
 * stage rows at zero — their totals grow dynamically as the `customer` and `invoice` workers
 * enqueue jobs for them (design D15), but the row itself must already exist for that atomic
 * increment to have something to match.
 */
@Injectable()
@Processor(BILLING_CYCLE_QUEUE)
export class BillerCycleWorker extends WorkerHost {
  private readonly logger = new Logger(BillerCycleWorker.name);

  constructor(
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly getCustomersService: BillerGetCustomersService,
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly rollupService: BillerBillingRunRollupService,
    private readonly failureRecorder: BillerWorkerFailureRecorderService,
    @InjectQueue(BILLING_CUSTOMER_QUEUE) private readonly customerQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<BillerCycleJobPayload>): Promise<void> {
    await this.dispatch(job.data);
  }

  async dispatch(payload: BillerCycleJobPayload): Promise<void> {
    const { runId } = payload;

    await this.progressService.startStage(runId, BillerBillingRunStageStageEnum.CYCLE, 1);

    const run = await this.findRunByIdService.main(runId);
    const customers = await this.selectPopulation(run.billingCycleId);

    await this.progressService.startStage(
      runId,
      BillerBillingRunStageStageEnum.CUSTOMER,
      customers.length,
    );
    // F5: the INVOICE stage's denominator is the SAME population size, known before the fan-out
    // — not grown one invoice at a time. Every customer resolves exactly one reserved slot here,
    // whether it produces a real invoice (the invoice worker's own completion resolves it), has
    // nothing to bill, or permanently dead-letters (the customer worker resolves it directly in
    // either case) — see BillerCustomerWorker's header comment. This is what makes the stage
    // close when the invoice work is GENUINELY done instead of when a transient per-invoice
    // counter happens to reach zero while other customers are still being processed.
    await this.progressService.startStage(
      runId,
      BillerBillingRunStageStageEnum.INVOICE,
      customers.length,
    );
    await this.progressService.startStage(runId, BillerBillingRunStageStageEnum.PDF, 0);
    await this.progressService.startStage(runId, BillerBillingRunStageStageEnum.REMITTANCE, 0);

    for (const customer of customers) {
      await this.customerQueue.add('customer', { runId, customerId: customer.id });
    }

    await this.progressService.completeJob(runId, BillerBillingRunStageStageEnum.CYCLE);

    // A zero-customer cycle already closed CUSTOMER/INVOICE/PDF/REMITTANCE at creation (see
    // BillerBillingRunStageProgressService.startStage()'s zero-total short-circuit), so THIS
    // completion may be the one that closes the last open stage. None of the downstream workers
    // will ever run to ask this themselves in that case — the CYCLE worker must ask.
    await this.rollupService.finalizeIfFullyClosed(runId);
  }

  private async selectPopulation(billingCycleId: string): Promise<BillerCustomer[]> {
    const customers: BillerCustomer[] = [];
    let lastSeenRowId = 0;

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const page = await this.getCustomersService.main({
        where: {
          and: [
            { status: { eq: 'ACTIVE' } },
            { billingCycleId: { eq: billingCycleId } },
            { rowId: { gt: lastSeenRowId } },
          ],
        },
        order: [{ field: 'rowId', dir: 'asc' }],
        limit: CUSTOMER_PAGE_LIMIT,
      });

      customers.push(...page);

      if (page.length < CUSTOMER_PAGE_LIMIT) {
        break;
      }

      lastSeenRowId = page[page.length - 1].rowId;
    }

    return customers;
  }

  @OnWorkerEvent('failed')
  async onWorkerFailed(job: Job<BillerCycleJobPayload> | undefined, error: Error): Promise<void> {
    if (!job?.data?.runId) {
      this.logger.error(
        `[BillerCycleWorker] onWorkerFailed: job has no runId. error=${error.message}`,
      );
      return;
    }

    await this.failureRecorder.handleFailure({
      runId: job.data.runId,
      stage: BillerBillingRunStageStageEnum.CYCLE,
      jobId: job.id ?? 'unknown',
      attemptsMade: job.attemptsMade,
      maxAttempts: job.opts?.attempts ?? 1,
      error,
    });

    if (job.attemptsMade >= (job.opts?.attempts ?? 1)) {
      // A dead-lettered CYCLE job never creates the downstream CUSTOMER/INVOICE/PDF/REMITTANCE
      // stage rows, so `finalizeIfFullyClosed`'s "every stage exists and is closed" check can
      // never become true on its own — the same terminal handling the sync worker uses (F2) is
      // the only way back: it sets the run FAILED and releases the period-registry row in one
      // transaction, so the month can be relaunched.
      await this.rollupService.failRun(job.data.runId, error.message);
    }
  }
}
