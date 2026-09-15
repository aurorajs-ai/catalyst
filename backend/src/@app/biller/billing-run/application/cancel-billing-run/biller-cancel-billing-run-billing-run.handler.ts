/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunStateEnum } from '@api/graphql';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import { BillerUpdateBillingRunByIdService } from '@app/biller/billing-run/application/update/biller-update-billing-run-by-id.service';
import { BillerUpdateChargesService } from '@app/biller/charge';
import { BillerDeleteInvoicesService, BillerGetInvoicesService } from '@app/biller/invoice';
import { BillerDeleteInvoiceLinesService } from '@app/biller/invoice-line';
import { BillerDeleteRemittancesService } from '@app/biller/remittance';
import { DRIZZLE_CONNECTION, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Inject, Injectable } from '@nestjs/common';

import { BillerCancelBillingRunPayload } from './biller-cancel-billing-run.types';

interface BillerBillingRunTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

const CANCELLABLE_STATES = [
  BillerBillingRunStateEnum.COMPLETED,
  BillerBillingRunStateEnum.COMPLETED_WITH_ERRORS,
];

/**
 * Physically reverts a billed month (design D8, task 9.6). Order matters because
 * `avoidConstraint: true` means no `ON DELETE CASCADE` does it for us: invoice lines by run id,
 * then invoices by run id, then the remittance by run id, then `billedAt` cleared on the charges
 * the run consumed, then the run set to `CANCELLED` with its own `reservedPeriod` emptied. A
 * throw anywhere rolls the whole transaction back — deletion is all or nothing. The run row
 * itself is kept as the history entry the panel shows greyed out.
 *
 * The reservation is released on THIS run alone (design D1/D5): a sibling cycle's run for the
 * same period is a different row with its own `reservedPeriod` and is never touched here — unlike
 * the period-registry's old `delete … where period = run.period`, which released every cycle's
 * reservation for that month at once.
 *
 * The charges revert is scoped the same way: by `billedByBillingRunId`, the reference each
 * customer job stamps alongside `billedAt` (see `biller-customer-worker.ts`) — never by the
 * customer set on this run's own invoices intersected with the period window. A customer can move
 * to another cycle between two runs of the same period; scoping by customer + window would then
 * also reopen charges an EARLIER run billed, even though that run's invoice still stands. Only a
 * charge carrying THIS run's own id is ever touched.
 */
@Injectable()
export class BillerCancelBillingRunBillingRunHandler {
  constructor(
    private readonly findRunByIdService: BillerFindBillingRunByIdService,
    private readonly getInvoicesService: BillerGetInvoicesService,
    private readonly deleteInvoiceLinesService: BillerDeleteInvoiceLinesService,
    private readonly deleteInvoicesService: BillerDeleteInvoicesService,
    private readonly deleteRemittancesService: BillerDeleteRemittancesService,
    private readonly updateChargesService: BillerUpdateChargesService,
    private readonly updateRunService: BillerUpdateBillingRunByIdService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: BillerBillingRunTransactionalConnection,
  ) {}

  async main(payload: BillerCancelBillingRunPayload, handlerMeta?: HandlerMeta): Promise<boolean> {
    const run = await this.findRunByIdService.main(payload.runId);

    if (!CANCELLABLE_STATES.includes(run.state)) {
      throw new ConflictException(
        `Billing run "${payload.runId}" is in state "${run.state}"; only a COMPLETED or COMPLETED_WITH_ERRORS run can be cancelled.`,
      );
    }

    await this.db.transaction(async (tx) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };

      const invoices = await this.getInvoicesService.main(
        { where: { billingRunId: { eq: payload.runId } } },
        undefined,
        txMeta,
      );

      if (invoices.length > 0) {
        await this.deleteInvoiceLinesService.main(
          { where: { invoiceId: { in: invoices.map((invoice: { id: string }) => invoice.id) } } },
          undefined,
          txMeta,
        );
      }

      await this.deleteInvoicesService.main(
        { where: { billingRunId: { eq: payload.runId } } },
        undefined,
        txMeta,
      );

      await this.deleteRemittancesService.main(
        { where: { billingRunId: { eq: payload.runId } } },
        undefined,
        txMeta,
      );

      // No direct FK from charge to run/invoice (avoidConstraint convention), so the revert scopes
      // by `billedByBillingRunId` — the reference each customer job stamps alongside `billedAt`
      // (see `biller-customer-worker.ts`), never by the customer set on this run's own invoices
      // intersected with the period window. A customer can move to another cycle between two
      // runs of the same period: scoping by customer + window would then also reopen charges an
      // EARLIER run billed for that same customer, even though that run's invoice still stands.
      // Scoping by the run's own id touches only the charges THIS run itself billed. Unconditional
      // on `invoices.length`: the scope is the run id, not the run's own invoices, so a run with
      // no invoices left to delete can still hold charges that must be reverted.
      await this.updateChargesService.main(
        { billedAt: null, billedByBillingRunId: null },
        { where: { billedByBillingRunId: { eq: payload.runId } } },
        undefined,
        txMeta,
      );

      await this.updateRunService.main(
        {
          id: payload.runId,
          state: BillerBillingRunStateEnum.CANCELLED,
          cancelledAt: new Date().toISOString(),
          reservedPeriod: null,
        },
        undefined,
        txMeta,
      );
    });

    return true;
  }
}
