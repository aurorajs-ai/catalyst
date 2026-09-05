/**
 * Keys of the five billing-run runtime parameters seeded into the `tools` key-value store
 * (design D12). Shared between the bounded-context seeder (`@app/biller/biller.seed.ts`, which
 * declares them with `value: null` so they exist from the first boot) and the parameter reader
 * that reads them back at launch time (`@app/biller/billing-run/shared`), following the
 * `BusinessPartnerKeysEnum` precedent (`@api/business-partner-portal/shared/types`).
 */
export enum BillerKeysEnum {
  BILLING_VAT_RATE = 'biller.billing.vat.rate',
  BILLING_VAT_ROUNDING = 'biller.billing.vat.rounding',
  BILLING_DUE_DAYS = 'biller.billing.due.days',
  BILLING_INVOICE_NUMBER_FORMAT = 'biller.billing.invoice.number.format',
  BILLING_PRORATION_BASE = 'biller.billing.proration.base',
}
