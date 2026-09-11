import { BillerBillingRunStateEnum } from '@api/graphql';
import {
  BillerFindBillingRunByIdService,
  BillerUpdateBillingRunByIdService,
} from '@app/biller/billing-run';
// Deep import, NOT the `@app/biller/billing-run-error` barrel: billing-run-error's own field-schema
// (`billing-run-error/domain/biller-billing-run-error.field-schema.ts:5`) imports
// `@app/biller/billing-run` back, and this service is reachable from billing-run's own barrel graph
// (via `.../cancel-billing-run/...handler.ts` → `@app/biller/billing-run/shared`) — same DI-cycle
// boot-failure family as the billing-period deep import below.
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
// Deep import, NOT the `@app/biller/billing-run-stage` barrel: this service is reachable from
// billing-run's own barrel graph (via `.../cancel-billing-run/...handler.ts` →
// `@app/biller/billing-run/shared`), and
// `billing-run-stage/domain/biller-billing-run-stage.field-schema.ts:5` imports
// `@app/biller/billing-run` back — importing the billing-run-stage BARREL here would close that
// cycle. Same DI-cycle boot-failure family as the billing-period deep import right below — see its
// comment.
import { BillerGetBillingRunStagesService } from '@app/biller/billing-run-stage/application/get/biller-get-billing-run-stages.service';
// Deep imports, NOT the `@app/biller/billing-period` barrel:
// `billing-period/domain/biller-billing-period.field-schema.ts:5` imports `@app/biller/billing-run`
// back, so that barrel closes an import cycle through this module, and a cycle makes the
// constructor's design:paramtypes metadata resolve to undefined at decoration time — Nest then
// reports "argument at index [4] is not available" even though the provider IS registered.
// `nest build` stays green; only booting the module finds it.
import { BillerDeleteBillingPeriodsService } from '@app/biller/billing-period/application/delete/biller-delete-billing-periods.service';
import { BillerUpdateBillingPeriodsService } from '@app/biller/billing-period/application/update/biller-update-billing-periods.service';
import { DRIZZLE_CONNECTION, HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

/** The six stages of every billing run, in pipeline order (design D15). */
const ALL_STAGES = ['SYNC', 'CYCLE', 'CUSTOMER', 'INVOICE', 'PDF', 'REMITTANCE'] as const;

/** `FAILED` and `CANCELLED` never move again (spec: "A terminal state does not move again"). */
const TERMINAL_STATES = [BillerBillingRunStateEnum.FAILED, BillerBillingRunStateEnum.CANCELLED];

/** Minimal transaction-opening surface this service needs — same shape as every other
 * transaction-opening service in this module (e.g. `BillerBillingRunStageProgressService`). */
interface BillerBillingRunTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * The run-level state roll-up (design, spec "The run walks a single state machine", tasks group
 * 8.3). Three independent transitions, each idempotent:
 *
 * - `finalizeIfFullyClosed`: called after any stage's job settles. Moves `IN_PROGRESS` to
 *   `COMPLETED` (every one of the six stages closed, none with a failure) or
 *   `COMPLETED_WITH_ERRORS` (at least one stage closed with a failure) — but only once every
 *   stage row exists AND has drained its `jobsPending` to zero. Either transition also stamps
 *   `billedAt` on the run's period-registry row (design D7): this is the ONLY place that ever
 *   marks a period billed, which is what makes the launch handler's "already billed" refusal and
 *   the sync worker's `alreadyBilled` defence-in-depth branch reachable at all.
 * - `closeRunIfNoUnresolvedErrors`: called after a customer retry succeeds. Moves
 *   `COMPLETED_WITH_ERRORS` back to `COMPLETED` once no unresolved `billing-run-error` row remains
 *   for the run — a no-op for any other run state. `billedAt` is already set by the time a run
 *   reaches `COMPLETED_WITH_ERRORS`, so this transition does not touch it again.
 * - `failRun`: called by any worker whose stage cannot proceed (a dead-lettered `SYNC` job, or a
 *   business validation failure). Sets the run `FAILED` with the given reason AND releases the
 *   period-registry row, in the SAME transaction (spec: "A failed run releases the period") — a
 *   no-op when the run has already reached a terminal state, so a stray double-call cannot
 *   re-trigger the transaction.
 */
@Injectable()
export class BillerBillingRunRollupService {
  constructor(
    private readonly getStagesService: BillerGetBillingRunStagesService,
    private readonly getErrorsService: BillerGetBillingRunErrorsService,
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly updateRunService: BillerUpdateBillingRunByIdService,
    private readonly updateBillingPeriodsService: BillerUpdateBillingPeriodsService,
    private readonly deleteBillingPeriodsService: BillerDeleteBillingPeriodsService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: BillerBillingRunTransactionalConnection,
  ) {}

  async finalizeIfFullyClosed(runId: string, handlerMeta?: HandlerMeta): Promise<void> {
    const run = await this.findRunByIdService.main(runId, undefined, handlerMeta);

    if (!run || TERMINAL_STATES.includes(run.state)) {
      // A late settlement — a retry in flight when the month is cancelled, or a stalled-job
      // redelivery — must never resurrect a FAILED or CANCELLED run back to COMPLETED and
      // re-stamp the period as billed (spec: "A terminal state does not move again").
      return;
    }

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

    await this.updateBillingPeriodsService.main(
      { billedAt: new Date().toISOString() },
      { where: { currentBillingRunId: { eq: runId } } },
      undefined,
      handlerMeta,
    );
  }

  async failRun(runId: string, reason: string, handlerMeta?: HandlerMeta): Promise<void> {
    const run = await this.findRunByIdService.main(runId, undefined, handlerMeta);

    if (!run || TERMINAL_STATES.includes(run.state)) {
      return;
    }

    await this.db.transaction(async (tx) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      await this.updateRunService.main(
        {
          id: runId,
          state: BillerBillingRunStateEnum.FAILED,
          failureReason: reason,
          finishedAt: new Date().toISOString(),
        },
        undefined,
        txMeta,
      );

      await this.deleteBillingPeriodsService.main(
        { where: { currentBillingRunId: { eq: runId } } },
        undefined,
        txMeta,
      );
    });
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
