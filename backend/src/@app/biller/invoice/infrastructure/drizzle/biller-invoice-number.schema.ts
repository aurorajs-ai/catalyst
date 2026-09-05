/**
 * Postgres sequence backing `BillerInvoice.number` (design D5, Route B): the handler that
 * composes the invoice number reads it once per invoice with `nextval('biller_invoice_number_seq')`,
 * inside the same transaction that writes the invoice row, and builds the number string in
 * TypeScript. Declared here — not inside `biller-drizzle-invoice.schema.ts` — so it survives every
 * future regeneration of the `invoice` module untouched: drizzle-kit's schema glob
 * (`./src/@app/*\/*\/infrastructure/drizzle/*.schema.ts`, see `drizzle.config.ts`) picks up any file
 * matching that suffix for diffing, independently of whether Cliter owns it. There is no runtime
 * import of this object anywhere: the sequence is consumed by name via raw SQL, never as a
 * Drizzle column reference, so this file exists purely so `drizzle-kit generate`/`db:check` can
 * track the sequence's DDL.
 */
import { pgSequence } from 'drizzle-orm/pg-core';

export const billerInvoiceNumberSequence = pgSequence('biller_invoice_number_seq', {
  startWith: 1,
  increment: 1,
  minValue: 1,
});
