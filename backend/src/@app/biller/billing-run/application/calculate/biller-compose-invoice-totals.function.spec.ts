import type { BillerBillingParameters } from '@app/biller/billing-run/domain';

import { billerComposeInvoiceTotals } from './biller-compose-invoice-totals.function';
import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

function buildConcept(
  overrides: Partial<BillerInvoiceConceptDraft> = {},
): BillerInvoiceConceptDraft {
  return {
    concept: 'Cuota de Servicio',
    deviceCount: 1,
    quantity: '1.00',
    netAmount: '19.96',
    sourceRef: null,
    ...overrides,
  };
}

function buildParameters(
  overrides: Partial<BillerBillingParameters> = {},
): BillerBillingParameters {
  return {
    vatRate: 0.21,
    vatRounding: 'TOTAL',
    dueDays: 30,
    invoiceNumberFormat: 'FRA-{seq}-{period}',
    prorationBase: 'MONTHLY',
    ...overrides,
  };
}

/**
 * §4b.5 — the invoice's pre-tax base is the sum of its summary lines, its tax is
 * `parameters.vatRate` applied to that base, and its gross total is the base plus that tax. Both
 * parameters are read from the values FROZEN on the run (BR-BILLER-012).
 *
 * Design D5: every line gets a `taxRate` and a `grossAmount` regardless of the parameter, because
 * `BillerInvoiceLineDraft` requires both. What `vatRounding` decides is the INVOICE's `taxTotal`.
 */
describe('billerComposeInvoiceTotals', () => {
  it('applies the product definition worked example — 19,96 × 0,21 = 4,19', () => {
    const draft = billerComposeInvoiceTotals(
      [buildConcept({ netAmount: '19.96' })],
      buildParameters(),
    );

    expect(draft.netTotal).toBe('19.96');
    expect(draft.taxTotal).toBe('4.19');
    expect(draft.grossTotal).toBe('24.15');
    expect(draft.lines).toEqual([
      {
        concept: 'Cuota de Servicio',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '19.96',
        taxRate: '0.2100',
        grossAmount: '24.15',
        sourceRef: null,
      },
    ]);
  });

  it('sums the lines net amounts to the pre-tax base exactly', () => {
    const draft = billerComposeInvoiceTotals(
      [
        buildConcept({ concept: 'Cuota de Servicio', netAmount: '120.00' }),
        buildConcept({ concept: 'Peajes Autopistas', netAmount: '26.30' }),
        buildConcept({ concept: 'Otros servicios', netAmount: '57.50' }),
      ],
      buildParameters(),
    );

    expect(draft.netTotal).toBe('203.80');
    expect(draft.taxTotal).toBe('42.80');
    expect(draft.grossTotal).toBe('246.60');
  });

  it('rounds the tax once over the whole base under the default TOTAL rounding', () => {
    // Two lines of 0.50 each: 0.21 × 50 cents is exactly 10.5, which rounds AWAY from zero to 11
    // per line, while 0.21 × 100 cents is exactly 21. The two roundings differ by a cent, which is
    // the whole reason `vatRounding` exists.
    const concepts = [
      buildConcept({ concept: 'Peajes Autopistas', netAmount: '0.50' }),
      buildConcept({ concept: 'Otros servicios', netAmount: '0.50' }),
    ];

    const draft = billerComposeInvoiceTotals(concepts, buildParameters({ vatRounding: 'TOTAL' }));

    expect(draft.netTotal).toBe('1.00');
    expect(draft.taxTotal).toBe('0.21');
    expect(draft.grossTotal).toBe('1.21');
  });

  it('sums the per-line taxes under LINE rounding, which differs from the total-rounded figure by a cent', () => {
    const concepts = [
      buildConcept({ concept: 'Peajes Autopistas', netAmount: '0.50' }),
      buildConcept({ concept: 'Otros servicios', netAmount: '0.50' }),
    ];

    const draft = billerComposeInvoiceTotals(concepts, buildParameters({ vatRounding: 'LINE' }));

    expect(draft.netTotal).toBe('1.00');
    expect(draft.taxTotal).toBe('0.22');
    expect(draft.grossTotal).toBe('1.22');
  });

  it('gives every line its own tax regardless of vatRounding, so the two agree line by line', () => {
    // Design D5: `vatRounding` moves the INVOICE's tax total, never the per-line figures, which
    // `BillerInvoiceLineDraft` requires either way.
    const concepts = [buildConcept({ netAmount: '0.50' }), buildConcept({ netAmount: '0.50' })];
    const total = billerComposeInvoiceTotals(concepts, buildParameters({ vatRounding: 'TOTAL' }));
    const perLine = billerComposeInvoiceTotals(concepts, buildParameters({ vatRounding: 'LINE' }));

    expect(total.lines.map((line) => line.grossAmount)).toEqual(['0.61', '0.61']);
    expect(perLine.lines.map((line) => line.grossAmount)).toEqual(['0.61', '0.61']);
  });

  it('balances on total = base + tax, never on the sum of the lines gross amounts', () => {
    // §4b.5's identity, stated rather than hidden: under TOTAL rounding the lines' gross amounts
    // sum to 1.22 while the invoice's gross total is 1.21. The printed invoice sums the lines' NET
    // amounts and shows one VAT figure; it never sums their gross amounts (design D5).
    const draft = billerComposeInvoiceTotals(
      [buildConcept({ netAmount: '0.50' }), buildConcept({ netAmount: '0.50' })],
      buildParameters({ vatRounding: 'TOTAL' }),
    );

    expect(draft.grossTotal).toBe('1.21');
    expect(draft.lines[0].grossAmount).toBe('0.61');
    expect(draft.lines[1].grossAmount).toBe('0.61');
  });

  it('carries the invoice own rate on every line, at four decimals', () => {
    // Including the toll line: a transit arrives with the operator's own rate, but the summary
    // shows the net sum of the transits and ONE tax figure over the whole base (design D5).
    const draft = billerComposeInvoiceTotals(
      [
        buildConcept({ concept: 'Peajes Autopistas', netAmount: '26.30' }),
        buildConcept({ concept: 'Cargos adicionales – Gestión de multa', netAmount: '6.50' }),
      ],
      buildParameters(),
    );

    expect(draft.lines.map((line) => line.taxRate)).toEqual(['0.2100', '0.2100']);
  });

  it('keeps a rate that genuinely uses four decimals exact at four decimals', () => {
    const draft = billerComposeInvoiceTotals(
      [buildConcept({ netAmount: '100.00' })],
      buildParameters({ vatRate: 0.0525 }),
    );

    expect(draft.lines[0].taxRate).toBe('0.0525');
    expect(draft.taxTotal).toBe('5.25');
  });

  it('carries a negative base into a negative tax and a negative gross total', () => {
    const draft = billerComposeInvoiceTotals(
      [buildConcept({ concept: 'Devolución cuota', netAmount: '-90.00' })],
      buildParameters(),
    );

    expect(draft.netTotal).toBe('-90.00');
    expect(draft.taxTotal).toBe('-18.90');
    expect(draft.grossTotal).toBe('-108.90');
    expect(draft.lines[0].grossAmount).toBe('-108.90');
  });

  it('preserves the order the concepts arrived in, which the composer persists as the line sort', () => {
    const draft = billerComposeInvoiceTotals(
      [
        buildConcept({ concept: 'Cuota de Servicio', netAmount: '10.00' }),
        buildConcept({ concept: 'Peajes Autopistas', netAmount: '20.00' }),
        buildConcept({ concept: 'Otros servicios', netAmount: '30.00' }),
      ],
      buildParameters(),
    );

    expect(draft.lines.map((line) => line.concept)).toEqual([
      'Cuota de Servicio',
      'Peajes Autopistas',
      'Otros servicios',
    ]);
  });

  it('returns zero totals for an empty concept set', () => {
    const draft = billerComposeInvoiceTotals([], buildParameters());

    expect(draft).toEqual({
      lines: [],
      netTotal: '0.00',
      taxTotal: '0.00',
      grossTotal: '0.00',
      toRefund: false,
    });
  });

  it('does not mutate the concepts it is given', () => {
    const concepts = [buildConcept({ netAmount: '10.00' })];
    const before = JSON.parse(JSON.stringify(concepts));

    billerComposeInvoiceTotals(concepts, buildParameters());

    expect(concepts).toEqual(before);
  });
});
