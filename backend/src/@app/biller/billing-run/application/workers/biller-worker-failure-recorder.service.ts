import { BillerBillingRunErrorStageEnum, BillerBillingRunStageStageEnum } from '@api/graphql';
// Deep import, NOT the `@app/biller/billing-run-error` barrel: billing-run-error's own field-schema
// (`billing-run-error/domain/biller-billing-run-error.field-schema.ts:5`) imports
// `@app/biller/billing-run` back. Its siblings (`biller-customer-worker.ts`,
// `biller-remittance-worker.ts`, `biller-billing-run-rollup.service.ts`) use the same barrel and
// were reverted for the same reason — consistent deep-path here even though this file's own
// reachability from billing-run's barrel is not verified either way.
import { BillerCreateBillingRunErrorService } from '@app/biller/billing-run-error/application/create/biller-create-billing-run-error.service';
import { BillerBillingRunStageProgressService } from '@app/biller/billing-run/shared';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** Same six values, two generator-emitted enums (one per aggregate) — an explicit switch keeps
 * the conversion type-safe instead of forcing one enum's value into the other's type. */
function toErrorStage(stage: BillerBillingRunStageStageEnum): BillerBillingRunErrorStageEnum {
  switch (stage) {
    case BillerBillingRunStageStageEnum.SYNC:
      return BillerBillingRunErrorStageEnum.SYNC;
    case BillerBillingRunStageStageEnum.CYCLE:
      return BillerBillingRunErrorStageEnum.CYCLE;
    case BillerBillingRunStageStageEnum.CUSTOMER:
      return BillerBillingRunErrorStageEnum.CUSTOMER;
    case BillerBillingRunStageStageEnum.INVOICE:
      return BillerBillingRunErrorStageEnum.INVOICE;
    case BillerBillingRunStageStageEnum.PDF:
      return BillerBillingRunErrorStageEnum.PDF;
    case BillerBillingRunStageStageEnum.REMITTANCE:
      return BillerBillingRunErrorStageEnum.REMITTANCE;
  }
}

export interface BillerWorkerFailureParams {
  runId: string;
  stage: BillerBillingRunStageStageEnum;
  jobId: string;
  attemptsMade: number;
  maxAttempts: number;
  error: Error;
  /** Only customer-stage jobs have one; sync/cycle/pdf/remittance jobs pass none. */
  customerId?: string | null;
}

export interface BillerWorkerFailureResult {
  /** true when THIS attempt exhausted the retries, so an error row was recorded. */
  deadLettered: boolean;
  /**
   * true when this dead-letter's own decrement drained the stage's `jobsPending` to zero. A
   * dead-letter closes a stage exactly like a success does, so the caller owes the stage's
   * closure work — for the INVOICE stage, settling the run's remittance (design F5).
   */
  closed: boolean;
}

/**
 * Shared `@OnWorkerEvent('failed')` behaviour for all six billing-run workers (design D15/D3,
 * tasks group 7.9), mirroring `SapSyncWorker.onWorkerFailed`'s "only dead-letter once retries are
 * exhausted" rule: `attemptsMade >= maxAttempts`. An intermediate attempt records nothing — BullMQ
 * is still going to retry it, and counting it now would make the stage's failed count mean "any
 * attempt failed" instead of "dead-lettered" (spec: "An intermediate attempt is not an error
 * record").
 */
@Injectable()
export class BillerWorkerFailureRecorderService {
  constructor(
    private readonly createErrorService: BillerCreateBillingRunErrorService,
    private readonly progressService: BillerBillingRunStageProgressService,
  ) {}

  async handleFailure(params: BillerWorkerFailureParams): Promise<BillerWorkerFailureResult> {
    const exhausted = params.attemptsMade >= params.maxAttempts;

    if (!exhausted) {
      return { deadLettered: false, closed: false };
    }

    await this.createErrorService.main({
      id: uuid(),
      billingRunId: params.runId,
      stage: toErrorStage(params.stage),
      customerId: params.customerId ?? null,
      jobId: params.jobId,
      attempts: params.attemptsMade,
      error: params.error.message,
      recordedAt: new Date().toISOString(),
      retriedAt: null,
      isResolved: false,
    });

    const { closed } = await this.progressService.failJob(params.runId, params.stage);

    return { deadLettered: true, closed };
  }
}
