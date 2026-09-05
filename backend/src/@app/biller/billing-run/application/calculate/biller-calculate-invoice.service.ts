import type { BillerBillingInput, BillerInvoiceDraft } from '@app/biller/billing-run/domain';
import { Injectable } from '@nestjs/common';

/**
 * The calculator seam (design D4). `main()` is a pure function of its argument: no repository, no
 * queue, no clock, no configuration read — the constructor takes no arguments at all, which is the
 * machine-checkable form of that guarantee. The `customer` worker gathers, calls this, and persists.
 *
 * In THIS change the twelve calculation rules of change 3b do not exist yet, so the body returns a
 * structurally complete but arithmetically empty draft for any customer with at least one billable
 * item, and `null` for a customer with none (CN-11) — the biller-billing-run spec requires that no
 * invoice at all is produced for such a customer, in this phase as much as in any later one.
 */
@Injectable()
export class BillerCalculateInvoiceService {
  main(input: BillerBillingInput): BillerInvoiceDraft | null {
    const hasNothingToBill =
      input.devices.length === 0 &&
      input.transits.length === 0 &&
      input.services.length === 0 &&
      input.charges.length === 0;

    if (hasNothingToBill) {
      return null;
    }

    return {
      lines: [],
      netTotal: '0.00',
      taxTotal: '0.00',
      grossTotal: '0.00',
      toRefund: false,
    };
  }
}
