import type {
  BillerBillingChargeSnapshot,
  BillerBillingInput,
} from '@app/biller/billing-run/domain';

import { billerBuildChargeConcepts } from './biller-build-charge-concepts.function';

function buildCharge(
  overrides: Partial<BillerBillingChargeSnapshot> = {},
): BillerBillingChargeSnapshot {
  return {
    id: 'charge-1',
    deviceId: null,
    concept: 'Reposición de dispositivo',
    amount: '15.00',
    chargedAt: '2026-07-08',
    ...overrides,
  };
}

function buildInput(charges: BillerBillingChargeSnapshot[]): BillerBillingInput {
  return {
    period: '202607',
    periodStart: '2026-07-01',
    periodEnd: '2026-07-31',
    parameters: {
      vatRate: 0.21,
      vatRounding: 'TOTAL',
      dueDays: 30,
      invoiceNumberFormat: 'FRA-{seq}-{period}',
      prorationBase: 'MONTHLY',
    },
    customer: {
      id: 'customer-1',
      code: 'C001',
      taxId: 'B12345678',
      status: 'ACTIVE',
      deregisteredAt: null,
    },
    devices: [],
    transits: [],
    services: [],
    charges,
  };
}

/**
 * CN-6 — one-off charges are INCORPORATED, never computed. A charge is issued by the CRM face and
 * priced there; the billing engine's whole responsibility is to carry it into the invoice of its
 * period, at the exact amount it carries.
 */
describe('billerBuildChargeConcepts', () => {
  it('turns each charge into its own line, naming its own concept text', () => {
    const concepts = billerBuildChargeConcepts(
      buildInput([
        buildCharge({
          id: 'charge-1',
          concept: 'Reposición de dispositivo',
          amount: '15.00',
          chargedAt: '2026-07-08',
        }),
        buildCharge({
          id: 'charge-2',
          concept: 'Gestión de multa',
          amount: '6.50',
          chargedAt: '2026-07-20',
        }),
      ]),
    );

    expect(concepts).toEqual([
      {
        concept: 'Cargos adicionales – Reposición de dispositivo',
        deviceCount: 0,
        quantity: '1.00',
        netAmount: '15.00',
        sourceRef: 'charge-1',
      },
      {
        concept: 'Cargos adicionales – Gestión de multa',
        deviceCount: 0,
        quantity: '1.00',
        netAmount: '6.50',
        sourceRef: 'charge-2',
      },
    ]);
  });

  it('carries the amount exactly, with no adjustment of any kind', () => {
    // Mutation this catches: any derivation, split or rounding of a charge amount — the engine
    // incorporates a charge, it never prices one.
    const concepts = billerBuildChargeConcepts(buildInput([buildCharge({ amount: '1234.56' })]));

    expect(concepts[0].netAmount).toBe('1234.56');
  });

  it('carries a negative charge amount through unchanged too', () => {
    const concepts = billerBuildChargeConcepts(buildInput([buildCharge({ amount: '-20.00' })]));

    expect(concepts[0].netAmount).toBe('-20.00');
  });

  it('emits the amount at the column scale, whatever shape it arrives in', () => {
    // Mutation this catches: emitting `charge.amount` verbatim. This was the ONE concept whose
    // amount escaped the two-decimal guarantee the composer relies on, so a value arriving as
    // '15' or '10.005' reached a `decimal[12,2]` payload without passing a rounding step. The
    // column cannot hold a third decimal today, but a driver handing the worker a number can
    // still produce '15', and the invoice would print an amount shaped unlike every other line.
    expect(
      billerBuildChargeConcepts(buildInput([buildCharge({ amount: '15' })]))[0].netAmount,
    ).toBe('15.00');
    expect(
      billerBuildChargeConcepts(buildInput([buildCharge({ amount: '10.005' })]))[0].netAmount,
    ).toBe('10.01');
  });

  it('bounds the derived concept at the invoice line column length', () => {
    // Mutation this catches: prepending the prefix without bounding the result. `biller_charge`
    // allows a 255-character concept and `biller_invoice_line.concept` is varchar(255), so the
    // 21-character prefix overflows anything past 234. That insert fails inside the customer's
    // transaction, so it rolls back, the job retries, exhausts its attempts and dead-letters —
    // the customer is never invoiced and no operator action inside the engine recovers it. The
    // composer calls the invoice-line SERVICE, not its handler, so `@ApplySchema` never fires on
    // this path and will not catch it either.
    const concepts = billerBuildChargeConcepts(
      buildInput([buildCharge({ concept: 'x'.repeat(255) })]),
    );

    expect(concepts[0].concept).toHaveLength(255);
    expect(concepts[0].concept.startsWith('Cargos adicionales – xxx')).toBe(true);
  });

  it('reports a device count of zero even for a charge issued against a device', () => {
    // §4b.4 prints a dash: a charge is not attributed to a set of devices (design D4, point 4).
    const concepts = billerBuildChargeConcepts(buildInput([buildCharge({ deviceId: 'device-1' })]));

    expect(concepts[0].deviceCount).toBe(0);
    expect(concepts[0].quantity).toBe('1.00');
  });

  it('orders the lines by chargedAt, then by id, whatever order the data arrived in', () => {
    // Design D4, point 2: the only order-sensitive concept of the six, so two runs over the same
    // data produce byte-identical line sets.
    const concepts = billerBuildChargeConcepts(
      buildInput([
        buildCharge({ id: 'charge-c', concept: 'Tercero', chargedAt: '2026-07-20' }),
        buildCharge({ id: 'charge-b', concept: 'Segundo', chargedAt: '2026-07-08' }),
        buildCharge({ id: 'charge-a', concept: 'Primero', chargedAt: '2026-07-08' }),
      ]),
    );

    expect(concepts.map((concept) => concept.sourceRef)).toEqual([
      'charge-a',
      'charge-b',
      'charge-c',
    ]);
  });

  it('emits no line for a charge whose amount is zero', () => {
    const concepts = billerBuildChargeConcepts(
      buildInput([
        buildCharge({ id: 'charge-1', amount: '0.00' }),
        buildCharge({ id: 'charge-2', amount: '9.00' }),
      ]),
    );

    expect(concepts).toHaveLength(1);
    expect(concepts[0].sourceRef).toBe('charge-2');
  });

  it('emits nothing at all when the period has no pending charge', () => {
    expect(billerBuildChargeConcepts(buildInput([]))).toEqual([]);
  });

  it('does not mutate the input charges, not even by sorting them in place', () => {
    // Mutation this catches: `input.charges.sort(...)`, which reorders the array the customer
    // worker still reads after this call.
    const input = buildInput([
      buildCharge({ id: 'charge-c', chargedAt: '2026-07-20' }),
      buildCharge({ id: 'charge-a', chargedAt: '2026-07-08' }),
    ]);
    const before = JSON.parse(JSON.stringify(input));

    billerBuildChargeConcepts(input);

    expect(input).toEqual(before);
  });
});
