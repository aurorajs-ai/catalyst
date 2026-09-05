/**
 * The calculator seam's contract (design D4). Change 3b fills the twelve calculation rules inside
 * `BillerCalculateInvoiceService.main()`; this file is the type surface that makes that possible
 * without touching the pipeline. Every monetary value is `string` — the repository returns
 * `decimal[12,2]` / `decimal[5,4]` columns as strings, and routing them through IEEE-754 doubles is
 * how rounding defects enter a billing engine (see design.md D4, point 3).
 */
import type { BillerBillingParameters } from './biller-billing-parameters.types';

export type BillerBillingCustomerStatus = 'ACTIVE' | 'INACTIVE';

export type BillerBillingDeviceFeeMode = 'ANNUAL' | 'PAY_PER_USE';

export type BillerBillingTransitEventType = 'CHARGE' | 'CREDIT';

export type BillerBillingTransitBusinessLine = 'HIGHWAY' | 'OTHER';

export type BillerBillingServiceType = 'ORA' | 'EESS' | 'REST';

/** The customer as it stood at `periodEnd` — enough to decide CN-1/CN-2 (registration window). */
export interface BillerBillingCustomerSnapshot {
  id: string;
  code: string;
  taxId: string | null;
  status: BillerBillingCustomerStatus;
  deregisteredAt: string | null; // 'YYYY-MM-DD', null while still registered
}

/** One tariff window, resolved for `periodEnd` (BR-BILLER-007: one tariff per device, no history).
 * `feeAmount` is the single fee column; `feeMode` (on the device, not here) decides how it applies
 * — BR-BILLER-006: the tariff IS the promotion, its amount already includes the discount. */
export interface BillerBillingTariffSnapshot {
  id: string;
  code: string;
  feeAmount: string;
  validFrom: string; // 'YYYY-MM-DD'
  validTo: string | null;
}

/** One device of the customer, with its tariff already resolved. */
export interface BillerBillingDeviceSnapshot {
  id: string;
  code: string;
  feeMode: BillerBillingDeviceFeeMode;
  deliveredAt: string; // 'YYYY-MM-DD'
  deregisteredAt: string | null;
  tariff: BillerBillingTariffSnapshot;
}

/** A transit exactly as delivered — amounts are never recomputed here (BR-BILLER-003). */
export interface BillerBillingTransitSnapshot {
  id: string;
  deviceId: string;
  eventType: BillerBillingTransitEventType;
  businessLine: BillerBillingTransitBusinessLine;
  occurredAt: string; // ISO instant
  netAmount: string;
  taxRate: string;
  grossAmount: string;
}

/** A one-off service request (ORA/EESS/REST) billed in the period. */
export interface BillerBillingServiceSnapshot {
  id: string;
  serviceType: BillerBillingServiceType;
  occurredAt: string; // ISO instant
  amount: string;
  discountAmount: string | null;
}

/** A pending one-off charge — only those not yet billed reach the calculator. */
export interface BillerBillingChargeSnapshot {
  id: string;
  deviceId: string | null;
  concept: string;
  amount: string;
  chargedAt: string; // 'YYYY-MM-DD'
}

/** Everything a customer's invoice needs for one period — no repository, no queue, no clock. */
export interface BillerBillingInput {
  period: string; // 'AAAAMM'
  periodStart: string; // 'YYYY-MM-DD'
  periodEnd: string; // 'YYYY-MM-DD'
  parameters: BillerBillingParameters; // frozen on the run at launch (D12)
  customer: BillerBillingCustomerSnapshot;
  devices: BillerBillingDeviceSnapshot[];
  transits: BillerBillingTransitSnapshot[];
  services: BillerBillingServiceSnapshot[];
  charges: BillerBillingChargeSnapshot[];
}

/** One line of the draft invoice. */
export interface BillerInvoiceLineDraft {
  concept: string;
  deviceCount: number;
  quantity: string;
  netAmount: string;
  taxRate: string;
  grossAmount: string;
  sourceRef: string | null;
}

/** The calculator's output — `null` means "nothing to bill" (CN-11), the only way to express it. */
export interface BillerInvoiceDraft {
  lines: BillerInvoiceLineDraft[];
  netTotal: string;
  taxTotal: string;
  grossTotal: string;
  toRefund: boolean; // CN-12
}
