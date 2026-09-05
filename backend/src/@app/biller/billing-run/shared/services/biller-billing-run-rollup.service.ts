import { BillerBillingRunStateEnum } from '@api/graphql';
import { BillerFindBillingRunByIdService, BillerUpdateBillingRunByIdService } from '@app/biller/billing-run';
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
import { BillerGetBillingRunStagesService } from '@app/biller/billing-run-stage/application/get/biller-get-billing-run-stages.service';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** The six stages of every billing run, in pipeline order (design D15). */
const ALL_STAGES = ['SYNC', 'CYCLE', 'CUSTOMER', 'INVOICE', 'PDF', 'REMITTANCE'] as const;

/**
 * The run-level state roll-up (design, spec "The run walks a single state machine", tasks group
 * 8.3). Two independent transitions, each idempotent:
 *
 * - `finalizeIfFullyClosed`: called after any stage's job settles. Moves `IN_PROGRESS` to
 *   `COMPLETED` (every one of the six stages closed, none with a failure) or
 *   `COMPLETED_WITH_ERRORS` (at least one stage closed with a failure) — but only once every
 *   stage row exists AND has drained its `jobsPending` to zero.
 * - `closeRunIfNoUnresolvedErrors`: called after a customer retry succeeds. Moves
 *   `COMPLETED_WITH_ERRORS` back to `COMPLETED` once no unresolved `billing-run-error` row remains
 *   for the run — a no-op for any other run state.
 */
@Injectable()
export class BillerBillingRunRollupService {
  constructor(
    private readonly getStagesService: BillerGetBillingRunStagesService,
    private readonly getErrorsService: BillerGetBillingRunErrorsService,
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly updateRunService: BillerUpdateBillingRunByIdService,
  ) {}

  async finalizeIfFullyClosed(runId: string, handlerMeta?: HandlerMeta): Promise<void> {
    const stages = await this.getStagesService.main(
      { where: { billingRunId: { eq: runId } } },
      undefined,
      handlerMeta,
    );

    const allClosed = ALL_STAGES.every((stageName) => {
      const row = stages.find((stage: { stage: string }) => stage.stage === stageName);
      return row !== undefined && row.jobsPending === 0;
    });

    if (!allClosed) {
      return;
    }

    const hadAnyFailure = stages.some((stage: { jobsFailed: number }) => stage.jobsFailed > 0);

    await this.updateRunService.main(
      {
        id: runId,
        state: hadAnyFailure
          ? BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS
          : BillerBillingRunStateEnum.COMPLETED,
        finishedAt: new Date().toISOString(),
      },
      undefined,
      handlerMeta,
    );
  }

  async closeRunIfNoUnresolvedErrors(runId: string, handlerMeta?: HandlerMeta): Promise<void> {
    const run = await this.findRunByIdService.main(runId, undefined, handlerMeta);

    if (!run || run.state !== BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS) {
      return;
    }

    const unresolved = await this.getErrorsService.main(
      { where: { billingRunId: { eq: runId }, isResolved: { eq: false } } },
      undefined,
      handlerMeta,
    );

    if (unresolved.length > 0) {
      return;
    }

    await this.updateRunService.main(
      { id: runId, state: BillerBillingRunStateEnum.COMPLETED },
      undefined,
      handlerMeta,
    );
  }
}
