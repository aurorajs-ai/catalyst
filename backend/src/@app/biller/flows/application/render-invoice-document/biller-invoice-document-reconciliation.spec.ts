import { BillerInvoice, BillerInvoiceLine } from '@api/graphql';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import { billerBuildSummaryRows } from './biller-build-summary-rows.function';
import { billerBuildTotalsBlock } from './biller-build-totals-block.function';

// Reverses `billerFormatAmount` ('1.234,05 €' -> '1234.05') so the PRINTED totals block can be fed
// back into `billerAddAmounts` — asserting the page's own figures reconcile, not the fixture's.
function toRawAmount(formatted: string): string {
  return formatted.replace(/\s?€$/, '').replace(/\./g, '').replace(',', '.');
}

/**
 * The fixture below is deliberately MULTI-line and MULTI-device, and every assertion below would
 * fail if the summary/totals builders dropped a line, summed the wrong column, or read the tax rate
 * from a literal (design D10's test table for this unit).
 */
function buildLine(overrides: Partial<BillerInvoiceLine>): BillerInvoiceLine {
  return {
    id: `line-${Math.random()}`,
    invoiceId: 'invoice-1',
    concept: 'concept',
    deviceCount: 1,
    quantity: '1.00',
    taxRate: '0.21',
    sort: 1,
    ...overrides,
  } as BillerInvoiceLine;
}

describe('biller invoice document — the arithmetic reconciliation', () => {
  it('balances a multi-line, multi-device invoice: sum(lines) = base, base + tax = total', () => {
    const lines = [
      buildLine({
        id: 'l1',
        concept: 'Cuota de Servicio',
        deviceCount: 2,
        netAmount: '30.00',
        grossAmount: '36.30',
        sort: 1,
      }),
      buildLine({
        id: 'l2',
        concept: 'Peajes Autopistas',
        deviceCount: 2,
        netAmount: '14.96',
        grossAmount: '18.10',
        sort: 2,
      }),
    ];
    const invoice = {
      netTotal: '44.96',
      taxTotal: '9.44',
      grossTotal: '54.40',
    } as BillerInvoice;

    const rows = billerBuildSummaryRows(lines);
    const sumOfPrintedRows = billerAddAmounts(...rows.map((row) => row.rawAmount));
    expect(sumOfPrintedRows).toBe(invoice.netTotal);

    const totals = billerBuildTotalsBlock(invoice, lines);
    expect(totals.baseAmount).toBe('44,96 €');
    expect(totals.taxAmount).toBe('9,44 €');
    expect(totals.total).toBe('54,40 €');
    // PRD 4b.5, "Cuadre obligatorio": the PRINTED base + the PRINTED tax must equal the PRINTED
    // total — read back off `totals`, never off the invoice fixture the block never recomputes.
    expect(billerAddAmounts(toRawAmount(totals.baseAmount), toRawAmount(totals.taxAmount))).toBe(
      toRawAmount(totals.total),
    );
  });

  it("reads the printed rate from the lines' own taxRate, never a literal", () => {
    const lines = [buildLine({ netAmount: '10.00', grossAmount: '11.00', taxRate: '0.10' })];
    const invoice = { netTotal: '10.00', taxTotal: '1.00', grossTotal: '11.00' } as BillerInvoice;

    const totals = billerBuildTotalsBlock(invoice, lines);

    expect(totals.taxLabel).toBe('IVA 10%');
  });

  // BR-BILLER-024: under TOTAL rounding the lines' GROSS amounts can sum to one cent more than
  // grossTotal. The printed total must stay the invoice's own stored figure, never a sum of gross
  // amounts — proven here by making that sum disagree and asserting the print is unaffected.
  it("never sums the lines' gross amounts — the discrepancy stays invisible on the page", () => {
    const lines = [
      buildLine({ netAmount: '9.98', grossAmount: '12.08' }),
      buildLine({ netAmount: '9.98', grossAmount: '12.08' }),
    ];
    // sum(grossAmount) = 24.16, one cent above the invoice's own grossTotal.
    const invoice = { netTotal: '19.96', taxTotal: '4.19', grossTotal: '24.15' } as BillerInvoice;

    const totals = billerBuildTotalsBlock(invoice, lines);

    expect(totals.total).toBe('24,15 €');
  });

  it('balances a negative (refund) invoice the same way (BR-BILLER-016)', () => {
    const lines = [
      buildLine({ concept: 'Devolución cuota', netAmount: '-19.96', grossAmount: '-24.15' }),
    ];
    const invoice = {
      netTotal: '-19.96',
      taxTotal: '-4.19',
      grossTotal: '-24.15',
    } as BillerInvoice;

    const rows = billerBuildSummaryRows(lines);
    expect(billerAddAmounts(...rows.map((row) => row.rawAmount))).toBe(invoice.netTotal);

    const totals = billerBuildTotalsBlock(invoice, lines);
    expect(totals.baseAmount).toBe('-19,96 €');
    expect(totals.taxAmount).toBe('-4,19 €');
    expect(totals.total).toBe('-24,15 €');
    expect(billerAddAmounts(toRawAmount(totals.baseAmount), toRawAmount(totals.taxAmount))).toBe(
      toRawAmount(totals.total),
    );
  });

  // BR-BILLER-024's own worked example (case 1), which is also the PRD sample invoice's figures.
  it('reconciles the BR-BILLER-024 worked example: 19,96 base -> 4,19 tax -> 24,15 total', () => {
    const lines = [buildLine({ netAmount: '19.96', grossAmount: '24.15', taxRate: '0.21' })];
    const invoice = { netTotal: '19.96', taxTotal: '4.19', grossTotal: '24.15' } as BillerInvoice;

    const totals = billerBuildTotalsBlock(invoice, lines);

    expect(totals.baseAmount).toBe('19,96 €');
    expect(totals.taxAmount).toBe('4,19 €');
    expect(totals.total).toBe('24,15 €');
  });
});
