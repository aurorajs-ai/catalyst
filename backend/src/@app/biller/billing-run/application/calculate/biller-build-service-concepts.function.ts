import type {
  BillerBillingInput,
  BillerBillingServiceSnapshot,
  BillerBillingServiceType,
} from '@app/biller/billing-run/domain';
import { billerAddAmounts, billerMultiplyAmount } from '@app/biller/billing-run/shared';

import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';

/** Parking and regulated-zone consumption is its own printed row; fuel and restaurant share one. */
const PARKING_SERVICE_TYPES: BillerBillingServiceType[] = ['ORA'];

/**
 * A service's billable amount: `amount − discountAmount`, with a null discount read as zero
 * (design assumption 2, **to validate with the client**).
 *
 * The service aggregate stores `amount` ("as delivered", source column `importe_servicio`) and a
 * nullable `discountAmount` (`importe_descuento`) and NO third net column — unlike a transit, which
 * carries `baseAmount`, `discountAmount` and `netAmount` with the import validating
 * `base − descuento = sin_impuesto`. Reading `amount` as the base is the reading consistent with
 * that parallel and with the invoice detail table, which prints Importe and Descuento as separate
 * columns for both. The alternative reading — that `importe_servicio` is already net — would raise
 * the service lines of every invoice by the discounts; reversing it is this one line.
 */
function billableAmountOf(service: BillerBillingServiceSnapshot): string {
  if (service.discountAmount === null) {
    return service.amount;
  }

  return billerAddAmounts(service.amount, billerMultiplyAmount(service.discountAmount, -1));
}

function conceptFor(
  concept: string,
  services: BillerBillingServiceSnapshot[],
): BillerInvoiceConceptDraft | null {
  const netAmount = billerAddAmounts(...services.map(billableAmountOf));

  if (netAmount === ZERO) {
    return null;
  }

  return {
    concept,
    // Verified, not chosen (design D4, point 3): `BillerBillingServiceSnapshot` carries no device
    // link at all — the `service` aggregate stores `deviceCode` as free text and the worker does
    // not project it — and §4b.2 renders the zero as a dash.
    deviceCount: 0,
    quantity: billerAddAmounts(services.length),
    netAmount,
    sourceRef: null,
  };
}

/**
 * The two one-off service concepts, §4b.2 rows 4 and 5, returned in their printed order:
 * `Parkings / Zona regulada` for `ORA`, then `Otros servicios` for `EESS` and `REST`. They are
 * never combined into one amount, and a concept whose services sum to zero is not emitted at all.
 *
 * @rule BR-BILLER-023 — los seis conceptos y la regla del cero
 */
export function billerBuildServiceConcepts(input: BillerBillingInput): BillerInvoiceConceptDraft[] {
  const parkings = input.services.filter((service) =>
    PARKING_SERVICE_TYPES.includes(service.serviceType),
  );
  const others = input.services.filter(
    (service) => !PARKING_SERVICE_TYPES.includes(service.serviceType),
  );

  const concepts = [
    conceptFor('Parkings / Zona regulada', parkings),
    conceptFor('Otros servicios', others),
  ];

  return concepts.filter((concept): concept is BillerInvoiceConceptDraft => concept !== null);
}
