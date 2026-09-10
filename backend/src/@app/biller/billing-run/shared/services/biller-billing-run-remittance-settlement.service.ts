import { BillerBillingRunStageStageEnum, BillerRemittanceStatusEnum } from '@api/graphql';
// Deep import, NOT the `@app/biller/billing-run-error` barrel: billing-run-error's own field-schema
// (`billing-run-error/domain/biller-billing-run-error.field-schema.ts:5`) imports
// `@app/biller/billing-run` back, and this service is reachable from billing-run's own barrel graph
// (via `.../cancel-billing-run/...handler.ts` → `@app/biller/billing-run/shared`) — same DI-cycle
// boot-failure family as the billing-period deep import in `biller-billing-run-rollup.service.ts`.
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
// NOTE (pre-existing, not touched by this task): the invoice/remittance barrel imports below
// predate T-54 and carry the SAME field-schema back-import risk as the billing-run-error import
// above — see `invoice/domain/biller-invoice.field-schema.ts:5` and
// `remittance/domain/biller-remittance.field-schema.ts:5`. Left as-is: they are already barrel-form
// (nothing for HR-BARRELS-003 to flag) and reverting pre-existing, apparently-working code is out
// of this task's scope.
import { BillerFindInvoiceByIdService, BillerUpdateInvoicesService } from '@app/biller/invoice';
import {
  BillerCreateRemittanceService,
  BillerGetRemittancesService,
  BillerUpdateRemittanceByIdService,
} from '@app/biller/remittance';
import { uuid } from '@aurorajs.dev/core-back';
import { BILLING_REMITTANCE_QUEUE } from '@config/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import { billerAddAmounts } from '../functions';
import { BillerBillingRunStageProgressService } from './biller-billing-run-stage-progress.service';

/**
 * Settles the run's remittance once the INVOICE stage has GENUINELY closed (design F5, extracted
 * from what used to be `BillerInvoiceWorker`'s own private method). Reachable from more than one
 * worker because the INVOICE stage's reserved-slot accounting (design F5) resolves a customer's
 * slot from THREE different places: the invoice worker (a real invoice completed), and the
 * customer worker (a fresh customer had nothing to bill, or a customer permanently dead-lettered)
 * — whichever one drains the stage's `jobsPending` to zero is responsible for calling `settle()`.
 *
 * `invoiceId` is therefore OPTIONAL: a closure driven by a dead-lettered or nothing-to-bill
 * customer carries no invoice to join into an existing remittance — there is simply nothing new
 * for this call to attribute.
 */
@Injectable()
export class BillerBillingRunRemittanceSettlementService {
  constructor(
    private readonly progressService: BillerBillingRunStageProgressService,
    private readonly getErrorsService: BillerGetBillingRunErrorsService,
    private readonly getRemittancesService: BillerGetRemittancesService,
    private readonly findInvoiceByIdService: BillerFindInvoiceByIdService,
    private readonly updateInvoicesService: BillerUpdateInvoicesService,
    private readonly updateRemittanceByIdService: BillerUpdateRemittanceByIdService,
    private readonly createRemittanceService: BillerCreateRemittanceService,
    @InjectQueue(BILLING_REMITTANCE_QUEUE) private readonly remittanceQueue: Queue,
  ) {}

  async settle(runId: string, invoiceId?: string): Promise<void> {
    const existingRemittances = await this.getRemittancesService.main({
      where: { billingRunId: { eq: runId } },
    });

    if (existingRemittances.length === 0) {
      await this.progressService.growStageTotal(
        runId,
        BillerBillingRunStageStageEnum.REMITTANCE,
        1,
      );
      await this.remittanceQueue.add('remittance', { runId });
      return;
    }

    if (invoiceId === undefined) {
      // Nothing new to join — this closure was not produced by a real invoice.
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
      // isPartial is derived from the run's own error rows, exactly as the remittance worker
      // derives it for the primary remittance. Hardcoding false here would report a remittance of
      // a run that still holds dead-lettered jobs as complete.
      const errors = await this.getErrorsService.main({
        where: { billingRunId: { eq: runId } },
      });

      const newRemittanceId = uuid();
      await this.createRemittanceService.main({
        id: newRemittanceId,
        billingRunId: runId,
        period: existingRemittances[0].period,
        status: BillerRemittanceStatusEnum.GENERATED,
        isPartial: errors.length > 0,
        invoiceCount: 1,
        totalAmount: billerAddAmounts(invoice.grossTotal),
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
      totalAmount: billerAddAmounts(openRemittance.totalAmount, invoice.grossTotal),
    });
  }
}
