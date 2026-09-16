import { BillerInvoiceLine } from '@api/graphql';

import { billerBuildSummaryRows } from './biller-build-summary-rows.function';

function buildLine(overrides: Partial<BillerInvoiceLine>): BillerInvoiceLine {
  return {
    id: `line-${Math.random()}`,
    invoiceId: 'invoice-1',
    concept: 'Cuota de Servicio',
    deviceCount: 1,
    quantity: '1.00',
    netAmount: '15.00',
    taxRate: '0.21',
    grossAmount: '18.15',
    sort: 1,
    ...overrides,
  } as BillerInvoiceLine;
}

describe('billerBuildSummaryRows', () => {
  it("prints one row per stored line in the line's own recorded order (BR-BILLER-023)", () => {
    const lines = [
      buildLine({
        id: 'l2',
        concept: 'Peajes Autopistas',
        deviceCount: 1,
        netAmount: '4.96',
        sort: 2,
      }),
      buildLine({
        id: 'l1',
        concept: 'Cuota de Servicio',
        deviceCount: 1,
        netAmount: '15.00',
        sort: 1,
      }),
    ];

    const rows = billerBuildSummaryRows(lines);

    expect(rows.map((row) => row.concept)).toEqual(['Cuota de Servicio', 'Peajes Autopistas']);
  });

  it('never adds a row for a concept absent from the lines', () => {
    const lines = [buildLine({ concept: 'Cuota de Servicio' })];

    const rows = billerBuildSummaryRows(lines);

    expect(rows).toHaveLength(1);
  });

  it("prints a dash, not zero, when the line's device count is zero", () => {
    const lines = [buildLine({ concept: 'Peajes Autopistas', deviceCount: 0 })];

    const rows = billerBuildSummaryRows(lines);

    expect(rows[0].deviceCountLabel).toBe('—');
  });

  it('prints the device count as-is when it is greater than zero', () => {
    const lines = [buildLine({ deviceCount: 3 })];

    const rows = billerBuildSummaryRows(lines);

    expect(rows[0].deviceCountLabel).toBe('3');
  });

  it('prints a negative line as negative, never suppressed or flipped (BR-BILLER-016)', () => {
    const lines = [buildLine({ concept: 'Devolución cuota', deviceCount: 0, netAmount: '-15.00' })];

    const rows = billerBuildSummaryRows(lines);

    expect(rows[0].amount).toBe('-15,00 €');
    expect(rows[0].rawAmount).toBe('-15.00');
  });

  it('exposes the raw unformatted amount alongside the display amount, for reconciliation', () => {
    const lines = [buildLine({ netAmount: '15.00' })];

    const rows = billerBuildSummaryRows(lines);

    expect(rows[0]).toMatchObject({ amount: '15,00 €', rawAmount: '15.00' });
  });
});
