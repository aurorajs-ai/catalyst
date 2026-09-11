/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunStateEnum } from '@api/graphql';
import {
  BillerFindBillingRunByIdService,
  BillerUpdateBillingRunByIdService,
} from '@app/biller/billing-run';
import { billerDerivePeriodBounds } from '@app/biller/billing-run/shared';
// Deep import, NOT the `@app/biller/billing-period` barrel:
// `billing-period/domain/biller-billing-period.field-schema.ts:5` imports `@app/biller/billing-run`
// back, and this handler is reachable from billing-run's own barrel (`billing-run/index.ts` imports
// it directly). Importing the billing-period barrel here risks the same DI-cycle boot failure
// documented at `biller-billing-run-rollup.service.ts`'s billing-period import ("nest build stays
// green; only booting the module finds it").
import { BillerDeleteBillingPeriodsService } from '@app/biller/billing-period/application/delete/biller-delete-billing-periods.service';
import { BillerUpdateChargesService } from '@app/biller/charge';
// Deep import: `invoice-line/domain/biller-invoice-line.field-schema.ts:6` →
// `invoice/domain/biller-invoice.field-schema.ts:5` → `@app/biller/billing-run` back.
import { BillerDeleteInvoiceLinesService } from '@app/biller/invoice-line/application/delete/biller-delete-invoice-lines.service';
// Deep import, NOT the `@app/biller/invoice` barrel: invoice's own field-schema
// (`invoice/domain/biller-invoice.field-schema.ts:5`) imports `@app/biller/billing-run` back, and
// this handler is reachable from billing-run's own barrel — same DI-cycle boot-failure family as
// the billing-period import above.
import { BillerDeleteInvoicesService } from '@app/biller/invoice/application/delete/biller-delete-invoices.service';
import { BillerGetInvoicesService } from '@app/biller/invoice/application/get/biller-get-invoices.service';
// Deep import, NOT the `@app/biller/remittance` barrel: remittance's own field-schema
// (`remittance/domain/biller-remittance.field-schema.ts:5`) imports `@app/biller/billing-run` back,
// and this handler is reachable from billing-run's own barrel — same DI-cycle boot-failure family
// as the billing-period import above.
import { BillerDeleteRemittancesService } from '@app/biller/remittance/application/delete/biller-delete-remittances.service';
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
 * the run consumed, then the run set to `CANCELLED`, then the period-registry row removed. A
 * throw anywhere rolls the whole transaction back — deletion is all or nothing. The run row
 * itself is kept as the history entry the panel shows greyed out.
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
    private readonly deleteBillingPeriodsService: BillerDeleteBillingPeriodsService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: BillerBillingRunTransactionalConnection,
  ) {}

  async main(payload: BillerCancelBillingRunPayload, handlerMeta?: HandlerMeta): Promise<boolean> {
    const run = await this.findRunByIdService.main(payload.runId);

    if (!CANCELLABLE_STATES.includes(run.state)) {
      throw new ConflictException(
        `Billing run "${payload.runId}" is in state "${run.state}"; only a COMPLETED or COMPLETED_WITH_ERRORS run can be cancelled.`,
      );
    }

    const { periodStartInstant, periodEndInstant } = billerDerivePeriodBounds(run.period);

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

      // No direct FK from charge to run/invoice (avoidConstraint convention). Since the period
      // registry allows at most one vigent run per period, every still-billed charge in this
      // period's window was necessarily consumed by THIS run.
      await this.updateChargesService.main(
        { billedAt: null },
        {
          where: {
            and: [
              { chargedAt: { between: [periodStartInstant, periodEndInstant] } },
              { billedAt: { isNull: false } },
            ],
          },
        },
        undefined,
        txMeta,
      );

      await this.updateRunService.main(
        {
          id: payload.runId,
          state: BillerBillingRunStateEnum.CANCELLED,
          cancelledAt: new Date().toISOString(),
        },
        undefined,
        txMeta,
      );

      await this.deleteBillingPeriodsService.main(
        { where: { period: { eq: run.period } } },
        undefined,
        txMeta,
      );
    });

    return true;
  }
}
