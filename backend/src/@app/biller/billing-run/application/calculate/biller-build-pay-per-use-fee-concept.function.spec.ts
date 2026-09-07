import type {
  BillerBillingDeviceSnapshot,
  BillerBillingInput,
  BillerBillingServiceSnapshot,
  BillerBillingTransitSnapshot,
} from '@app/biller/billing-run/domain';

import { billerBuildPayPerUseFeeConcept } from './biller-build-pay-per-use-fee-concept.function';

function buildDevice(
  overrides: Partial<BillerBillingDeviceSnapshot> = {},
): BillerBillingDeviceSnapshot {
  return {
    id: 'device-1',
    code: 'D001',
    feeMode: 'PAY_PER_USE',
    deliveredAt: '2020-03-01',
    deregisteredAt: null,
    tariff: {
      id: 'tariff-1',
      code: 'T001',
      feeAmount: '3.50',
      validFrom: '2020-01-01',
      validTo: null,
    },
    ...overrides,
  };
}

function buildTransit(
  overrides: Partial<BillerBillingTransitSnapshot> = {},
): BillerBillingTransitSnapshot {
  return {
    id: 'transit-1',
    deviceId: 'device-1',
    eventType: 'CHARGE',
    businessLine: 'HIGHWAY',
    occurredAt: '2026-07-10T08:30:00.000Z',
    netAmount: '9.90',
    taxRate: '0.2100',
    grossAmount: '11.98',
    ...overrides,
  };
}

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

function buildInput(overrides: Partial<BillerBillingInput> = {}): BillerBillingInput {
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
    devices: [buildDevice()],
    transits: [],
    services: [],
    charges: [],
    ...overrides,
  };
}

/**
 * M-2 — a pay-per-use device is charged its tariff's `feeAmount` as a MONTHLY fee, and only in a
 * month in which it recorded at least one transit that is BOTH on the `HIGHWAY` business line and
 * of event type `CHARGE` (design assumption 3: the product definition's §4.1 states the trigger as
 * `id_linea_negocio = 1` AND `tipo_evento = 1`). The concept carries NO covered-window suffix,
 * because it covers the month being billed.
 */
describe('billerBuildPayPerUseFeeConcept', () => {
  it('charges the monthly fee in a month with a highway transit', () => {
    const concept = billerBuildPayPerUseFeeConcept(buildInput({ transits: [buildTransit()] }));

    expect(concept).toEqual({
      concept: 'Cuota de Servicio',
      deviceCount: 1,
      quantity: '1.00',
      netAmount: '3.50',
      sourceRef: null,
    });
  });

  it('charges the same single fee whatever the number of transits', () => {
    // Mutation this catches: multiplying the fee by the transit count — it is a MONTHLY fee that a
    // transit merely triggers, not a per-transit price.
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-1' }),
          buildTransit({ id: 'transit-2' }),
          buildTransit({ id: 'transit-3' }),
        ],
      }),
    );

    expect(concept?.netAmount).toBe('3.50');
    expect(concept?.deviceCount).toBe(1);
  });

  it('charges nothing in a month with no highway transit at all', () => {
    expect(billerBuildPayPerUseFeeConcept(buildInput({ transits: [] }))).toBeNull();
  });

  it('charges nothing when the only transits are on another business line', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({ transits: [buildTransit({ businessLine: 'OTHER' })] }),
    );

    expect(concept).toBeNull();
  });

  it('charges nothing when the customer consumed only one-off services — services never trigger it', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        services: [
          buildService({ serviceType: 'ORA' }),
          buildService({ id: 'service-2', serviceType: 'EESS' }),
        ],
      }),
    );

    expect(concept).toBeNull();
  });

  it('charges nothing when the only highway movement is a CREDIT rebate (design assumption 3)', () => {
    // A month whose only highway movement is a rebate is not a month of use. The credit is still
    // billed, inside `Peajes Autopistas` — it simply does not make the month chargeable. Reversing
    // this assumption is a one-line change plus this row.
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({ transits: [buildTransit({ eventType: 'CREDIT', netAmount: '-4.00' })] }),
    );

    expect(concept).toBeNull();
  });

  it('charges the fee when a highway credit accompanies a highway charge', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-credit', eventType: 'CREDIT', netAmount: '-4.00' }),
          buildTransit({ id: 'transit-charge' }),
        ],
      }),
    );

    expect(concept?.netAmount).toBe('3.50');
  });

  it('charges nothing when the highway transit belongs to a different device', () => {
    // Mutation this catches: testing "the period has a highway transit" instead of "THIS device
    // recorded one", which would bill every pay-per-use device of a customer whose other device
    // travelled.
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({ transits: [buildTransit({ deviceId: 'device-99' })] }),
    );

    expect(concept).toBeNull();
  });

  it('sums the fees of two pay-per-use devices that both used a highway, into ONE line', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        devices: [
          buildDevice({ id: 'device-1' }),
          buildDevice({
            id: 'device-2',
            tariff: {
              id: 'tariff-2',
              code: 'T002',
              feeAmount: '4.25',
              validFrom: '2020-01-01',
              validTo: null,
            },
          }),
        ],
        transits: [
          buildTransit({ deviceId: 'device-1' }),
          buildTransit({ id: 'transit-2', deviceId: 'device-2' }),
        ],
      }),
    );

    expect(concept).toEqual({
      concept: 'Cuota de Servicio',
      deviceCount: 2,
      quantity: '2.00',
      netAmount: '7.75',
      sourceRef: null,
    });
  });

  it('charges only the device that travelled when its sibling did not', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        devices: [buildDevice({ id: 'device-1' }), buildDevice({ id: 'device-2' })],
        transits: [buildTransit({ deviceId: 'device-2' })],
      }),
    );

    expect(concept?.deviceCount).toBe(1);
    expect(concept?.netAmount).toBe('3.50');
  });

  it('ignores an annual device that used a highway', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({ devices: [buildDevice({ feeMode: 'ANNUAL' })], transits: [buildTransit()] }),
    );

    expect(concept).toBeNull();
  });

  it('charges nothing for a device deregistered before the period, however much it travelled (CN-2)', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        devices: [buildDevice({ deregisteredAt: '2026-06-30' })],
        transits: [buildTransit()],
      }),
    );

    expect(concept).toBeNull();
  });

  it('charges in full a device deregistered inside the period', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        devices: [buildDevice({ deregisteredAt: '2026-07-15' })],
        transits: [buildTransit()],
      }),
    );

    expect(concept?.netAmount).toBe('3.50');
  });

  it('emits no line when the tariffs sum to zero, because a zero concept is not emitted', () => {
    const concept = billerBuildPayPerUseFeeConcept(
      buildInput({
        devices: [
          buildDevice({
            tariff: {
              id: 'tariff-free',
              code: 'T000',
              feeAmount: '0.00',
              validFrom: '2020-01-01',
              validTo: null,
            },
          }),
        ],
        transits: [buildTransit()],
      }),
    );

    expect(concept).toBeNull();
  });
});
