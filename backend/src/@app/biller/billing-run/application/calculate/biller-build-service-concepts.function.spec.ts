import type {
  BillerBillingInput,
  BillerBillingServiceSnapshot,
} from '@app/biller/billing-run/domain';

import { billerBuildServiceConcepts } from './biller-build-service-concepts.function';

function buildService(
  overrides: Partial<BillerBillingServiceSnapshot> = {},
): BillerBillingServiceSnapshot {
  return {
    id: 'service-1',
    serviceType: 'ORA',
    occurredAt: '2026-07-11T10:00:00.000Z',
    amount: '2.40',
    discountAmount: null,
    ...overrides,
  };
}

function buildInput(services: BillerBillingServiceSnapshot[]): BillerBillingInput {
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
    services,
    charges: [],
  };
}

/**
 * The two one-off service concepts, §4b.2 rows 4 and 5: `ORA` is parking and regulated-zone
 * consumption, `EESS` (fuel) and `REST` (restaurant) are everything else. They are NEVER combined
 * into one amount, because the printed invoice shows them as two lines.
 */
describe('billerBuildServiceConcepts', () => {
  it('aggregates ORA into Parkings / Zona regulada and the rest into Otros servicios, in that order', () => {
    const concepts = billerBuildServiceConcepts(
      buildInput([
        buildService({ id: 'service-1', serviceType: 'ORA', amount: '2.40' }),
        buildService({ id: 'service-2', serviceType: 'ORA', amount: '1.60' }),
        buildService({ id: 'service-3', serviceType: 'EESS', amount: '45.00' }),
        buildService({ id: 'service-4', serviceType: 'REST', amount: '12.50' }),
      ]),
    );

    expect(concepts).toEqual([
      {
        concept: 'Parkings / Zona regulada',
        deviceCount: 0,
        quantity: '2.00',
        netAmount: '4.00',
        sourceRef: null,
      },
      {
        concept: 'Otros servicios',
        deviceCount: 0,
        quantity: '2.00',
        netAmount: '57.50',
        sourceRef: null,
      },
    ]);
  });

  it('never merges the two into one combined amount', () => {
    // Mutation this catches: summing every service type into a single line, which would erase the
    // parking column the printed invoice has its own row for.
    const concepts = billerBuildServiceConcepts(
      buildInput([
        buildService({ id: 'service-1', serviceType: 'ORA', amount: '2.40' }),
        buildService({ id: 'service-2', serviceType: 'EESS', amount: '45.00' }),
      ]),
    );

    expect(concepts).toHaveLength(2);
    expect(concepts[0].netAmount).toBe('2.40');
    expect(concepts[1].netAmount).toBe('45.00');
  });

  it('reads a null discountAmount as zero (design assumption 2: amount is the BASE, discount is subtracted)', () => {
    // ASSUMPTION UNDER TEST, to validate with the client: `importe_servicio` is read as the base
    // and `importe_descuento` subtracted from it, by parallel with the transit's
    // `base − descuento = sin_impuesto`. If the client says `importe_servicio` is already net, this
    // row and one line of the implementation change together.
    const concepts = billerBuildServiceConcepts(
      buildInput([buildService({ amount: '2.40', discountAmount: null })]),
    );

    expect(concepts[0].netAmount).toBe('2.40');
  });

  it('subtracts a non-null discountAmount from the amount (design assumption 2)', () => {
    const concepts = billerBuildServiceConcepts(
      buildInput([
        buildService({ id: 'service-1', amount: '10.00', discountAmount: '2.50' }),
        buildService({ id: 'service-2', amount: '5.00', discountAmount: '0.05' }),
      ]),
    );

    expect(concepts[0].netAmount).toBe('12.45');
  });

  it('reports deviceCount 0 on both lines, because the service snapshot carries no device link', () => {
    // Verified, not chosen (design D4, point 3): `BillerBillingServiceSnapshot` has no device
    // member at all, and §4b.2 renders the zero as a dash.
    const concepts = billerBuildServiceConcepts(
      buildInput([
        buildService({ id: 'service-1', serviceType: 'ORA' }),
        buildService({ id: 'service-2', serviceType: 'REST' }),
      ]),
    );

    expect(concepts[0].deviceCount).toBe(0);
    expect(concepts[1].deviceCount).toBe(0);
  });

  it('emits only the concept that has services', () => {
    const onlyParkings = billerBuildServiceConcepts(
      buildInput([buildService({ serviceType: 'ORA' })]),
    );
    const onlyOthers = billerBuildServiceConcepts(
      buildInput([buildService({ serviceType: 'EESS' })]),
    );

    expect(onlyParkings).toHaveLength(1);
    expect(onlyParkings[0].concept).toBe('Parkings / Zona regulada');
    expect(onlyOthers).toHaveLength(1);
    expect(onlyOthers[0].concept).toBe('Otros servicios');
  });

  it('emits no line for a concept whose services sum to exactly zero', () => {
    const concepts = billerBuildServiceConcepts(
      buildInput([buildService({ amount: '2.40', discountAmount: '2.40' })]),
    );

    expect(concepts).toEqual([]);
  });

  it('emits nothing at all when the period has no service', () => {
    expect(billerBuildServiceConcepts(buildInput([]))).toEqual([]);
  });

  it('does not mutate the input services', () => {
    const input = buildInput([
      buildService({ id: 'service-2' }),
      buildService({ id: 'service-1', serviceType: 'EESS' }),
    ]);
    const before = JSON.parse(JSON.stringify(input));

    billerBuildServiceConcepts(input);

    expect(input).toEqual(before);
  });
});
