import { BillerInvoice } from '@api/graphql';

import { billerBuildInvoiceBlock } from './biller-build-invoice-block.function';

function buildInvoice(overrides: Partial<BillerInvoice> = {}): BillerInvoice {
  return {
    id: 'invoice-1',
    billingRunId: 'run-1',
    customerId: 'customer-1',
    // `periodStart`/`periodEnd`/`issuedAt`/`dueDate` are `timestamp(mode:'string',
    // withTimezone:true)` columns; Postgres returns them as `YYYY-MM-DD HH:mm:ss+00` (a space, a
    // timezone offset), never as a bare calendar date — this fixture mirrors that shape so a
    // regression to the wrong parser fails here instead of only in production.
    period: '202507',
    periodStart: '2025-07-01 00:00:00+00',
    periodEnd: '2025-07-31 00:00:00+00',
    issuedAt: '2025-07-31 00:00:00+00',
    dueDate: '2025-08-07 00:00:00+00',
    number: 'CI0012081237-0725',
    idempotencyKey: 'key-1',
    netTotal: '19.96',
    taxTotal: '4.19',
    grossTotal: '24.15',
    toRefund: false,
    ...overrides,
  } as BillerInvoice;
}

describe('billerBuildInvoiceBlock', () => {
  it('reads the invoice identity and total exactly as stored (PRD 4b.2)', () => {
    const block = billerBuildInvoiceBlock(buildInvoice());

    expect(block.number).toBe('CI0012081237-0725');
    expect(block.issuedAt).toBe('31/07/2025');
    expect(block.periodStart).toBe('01/07/2025');
    expect(block.periodEnd).toBe('31/07/2025');
    expect(block.dueDate).toBe('07/08/2025');
    expect(block.total).toBe('24,15 €');
  });

  // BR-BILLER-017 — the number comes from the backend sequence; the document neither assigns nor
  // reformats it, even when it contains letters and a dash that could tempt a numeric formatter.
  it('never reformats the invoice number (BR-BILLER-017)', () => {
    const block = billerBuildInvoiceBlock(buildInvoice({ number: 'CI0099999999-1225' }));

    expect(block.number).toBe('CI0099999999-1225');
  });

  it("highlights the total as the invoice's gross total, not a recomputed value", () => {
    const block = billerBuildInvoiceBlock(buildInvoice({ grossTotal: '-24.15', toRefund: true }));

    expect(block.total).toBe('-24,15 €');
  });
});
