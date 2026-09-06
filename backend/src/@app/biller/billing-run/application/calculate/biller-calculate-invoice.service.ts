import type { BillerBillingInput, BillerInvoiceDraft } from '@app/biller/billing-run/domain';
import { Injectable } from '@nestjs/common';

import { billerBuildAnnualFeeConcept } from './biller-build-annual-fee-concept.function';
import { billerBuildChargeConcepts } from './biller-build-charge-concepts.function';
import { billerBuildHighwayTollConcept } from './biller-build-highway-toll-concept.function';
import { billerBuildPayPerUseFeeConcept } from './biller-build-pay-per-use-fee-concept.function';
import { billerBuildRefundConcept } from './biller-build-refund-concept.function';
import { billerBuildServiceConcepts } from './biller-build-service-concepts.function';
import { billerComposeInvoiceTotals } from './biller-compose-invoice-totals.function';
import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

/**
 * The calculator seam (design D4). `main()` is a pure function of its argument: no repository, no
 * queue, no clock, no configuration read — the constructor takes no arguments at all, which is the
 * machine-checkable form of that guarantee. The `customer` worker gathers, calls this, and persists.
 *
 * The body reads as the invoice reads (design D1): the six summary concepts of §4b.2, in their
 * normative order, one named pure function per rule. There is deliberately NO rule registry and no
 * configurable pipeline — the order is fixed by the printed invoice's specification and the set is
 * closed at six, so a fixed sequence of named calls says what happens where a registry would only
 * say that something happens.
 *
 * A concept whose amount comes out zero returns `null` (or nothing, for the multi-line concepts) and
 * is not emitted at all — not emitted as a zero line. When the whole set comes out empty the period
 * produced no line, so there is nothing to bill (CN-11) and the seam's only way to say so is `null`.
 *
 * @rule BR-BILLER-023 — el orden fijo de los seis conceptos
 * @rule BR-BILLER-025 — sin ninguna linea, no hay factura
 */
@Injectable()
export class BillerCalculateInvoiceService {
  main(input: BillerBillingInput): BillerInvoiceDraft | null {
    const concepts: BillerInvoiceConceptDraft[] = [
      billerBuildAnnualFeeConcept(input),
      billerBuildPayPerUseFeeConcept(input),
      billerBuildRefundConcept(input),
      billerBuildHighwayTollConcept(input),
      ...billerBuildServiceConcepts(input),
      ...billerBuildChargeConcepts(input),
    ].filter((concept): concept is BillerInvoiceConceptDraft => concept !== null);

    // CN-11's own criterion (design D3): no fee, no refund, no transits, no services, no charges —
    // a test on the RESULT, not on the input. It agrees with the earlier input-based check on every
    // case that one covered (empty collections produce no concept) and additionally covers the case
    // it could not see: a customer whose devices are outside their anniversary month with nothing
    // else in the period. This EXTENDS BR-BILLER-015, whose own [ASUNCIÓN] anticipated the
    // refinement; the invariant it fixes — no invoice, no number, no remittance entry, but
    // processed all the same — is unchanged.
    if (concepts.length === 0) {
      return null;
    }

    return billerComposeInvoiceTotals(concepts, input.parameters);
  }
}
