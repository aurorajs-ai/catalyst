/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunStageStageEnum, BillerBillingRunStateEnum } from '@api/graphql';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run';
import {
  BillerGetBillingRunErrorsService,
  BillerUpdateBillingRunErrorsService,
} from '@app/biller/billing-run-error';
// Deep import, NOT the `@app/biller/billing-run-stage` barrel: this handler is reachable from
// billing-run's own barrel (`billing-run/index.ts` imports it directly), and
// `billing-run-stage/domain/biller-billing-run-stage.field-schema.ts:5` imports
// `@app/biller/billing-run` back — importing the billing-run-stage BARREL here would close that
// cycle. Same DI-cycle boot-failure family documented at `biller-billing-run-rollup.service.ts`'s
// billing-period import.
import { BillerUpdateAndIncrementBillingRunStagesService } from '@app/biller/billing-run-stage/application/update/biller-update-and-increment-billing-run-stages.service';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BILLING_CUSTOMER_QUEUE } from '@config/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { ConflictException, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import { BillerRetryBillingRunCustomerPayload } from './biller-retry-billing-run-customer.types';

/**
 * Retries a failed customer inside its own run (design, tasks 9.3). Refuses a run that is not
 * `COMPLETED_WITH_ERRORS`. Marks the unresolved error `retriedAt` (an attempt was made — whether
 * it ultimately succeeds is decided later, by the customer worker's own success path, which marks
 * `isResolved` and may close the run — see `BillerBillingRunRollupService`), undoes the earlier
 * failure tally on the customer stage's counters, and enqueues exactly one `customer` job with
 * the SAME run id.
 */
@Injectable()
export class BillerRetryBillingRunCustomerBillingRunHandler {
  constructor(
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly getErrorsService: BillerGetBillingRunErrorsService,
    private readonly updateErrorsService: BillerUpdateBillingRunErrorsService,
    private readonly incrementStageService: BillerUpdateAndIncrementBillingRunStagesService,
    @InjectQueue(BILLING_CUSTOMER_QUEUE) private readonly customerQueue: Queue,
  ) {}

  async main(
    payload: BillerRetryBillingRunCustomerPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const run = await this.findRunByIdService.main(payload.runId);

    if (run.state !== BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS) {
      throw new ConflictException(
        `Billing run "${payload.runId}" is not COMPLETED_WITH_ERRORS; only such a run can retry a customer.`,
      );
    }

    const unresolved = await this.getErrorsService.main({
      where: {
        and: [
          { billingRunId: { eq: payload.runId } },
          { customerId: { eq: payload.customerId } },
          { isResolved: { eq: false } },
        ],
      },
    });

    // A run keeps its COMPLETED_WITH_ERRORS state while ANY of its customers is still unresolved,
    // so the state guard above still admits a second retry of a customer that already succeeded.
    // Such a job would find its invoice through the idempotency key, read as "nothing to bill",
    // and decrement the INVOICE stage a second time — jobsPending goes negative and the run can
    // never close. The unit of retry is one unresolved error, so refuse when there is none.
    if (unresolved.length === 0) {
      throw new ConflictException(
        `Customer "${payload.customerId}" has no unresolved error in billing run "${payload.runId}"; there is nothing to retry.`,
      );
    }

    for (const error of unresolved) {
      await this.updateErrorsService.main(
        { retriedAt: new Date().toISOString() },
        { where: { id: { eq: error.id } } },
      );
    }

    await this.incrementStageService.main(
      { jobsFailed: -1, jobsPending: 1 },
      {
        where: {
          billingRunId: { eq: payload.runId },
          stage: { eq: BillerBillingRunStageStageEnum.CUSTOMER },
        },
      },
      undefined,
      handlerMeta,
    );

    await this.customerQueue.add('customer', {
      runId: payload.runId,
      customerId: payload.customerId,
    });

    return true;
  }
}
