import type {
  BillerBillingDeviceSnapshot,
  BillerBillingInput,
  BillerBillingTransitSnapshot,
} from '@app/biller/billing-run/domain';

import { billerBuildHighwayTollConcept } from './biller-build-highway-toll-concept.function';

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
    devices: [],
    transits: [],
    services: [],
    charges: [],
    ...overrides,
  };
}

/**
 * CN-10 — every transit recorded in the period is billed at the amount the motorway operator
 * delivered, whether or not its device was registered on the transit date or on the run date, and
 * no transit amount is recomputed, rounded or re-signed here (implements BR-BILLER-003).
 */
describe('billerBuildHighwayTollConcept', () => {
  it('sums the delivered net amounts and counts the devices that used a highway', () => {
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-1', deviceId: 'device-1', netAmount: '9.90' }),
          buildTransit({ id: 'transit-2', deviceId: 'device-2', netAmount: '12.35' }),
          buildTransit({ id: 'transit-3', deviceId: 'device-3', netAmount: '4.05' }),
        ],
      }),
    );

    expect(concept).toEqual({
      concept: 'Peajes Autopistas',
      deviceCount: 3,
      quantity: '3.00',
      netAmount: '26.30',
      sourceRef: null,
    });
  });

  it('counts DISTINCT devices while the quantity counts transits', () => {
    // Mutation this catches: reporting the transit count as the device count — §4b.2 prints "how
    // many devices this amount was computed over", which is three transits of one device: one.
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-1', deviceId: 'device-1' }),
          buildTransit({ id: 'transit-2', deviceId: 'device-1' }),
          buildTransit({ id: 'transit-3', deviceId: 'device-1' }),
        ],
      }),
    );

    expect(concept?.deviceCount).toBe(1);
    expect(concept?.quantity).toBe('3.00');
    expect(concept?.netAmount).toBe('29.70');
  });

  it('lets a credit lower the total with its own negative amount, altering nothing on the way in', () => {
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-1', netAmount: '9.90' }),
          buildTransit({ id: 'transit-2', netAmount: '12.35' }),
          buildTransit({ id: 'transit-3', netAmount: '4.05' }),
          buildTransit({ id: 'transit-credit', eventType: 'CREDIT', netAmount: '-4.00' }),
        ],
      }),
    );

    expect(concept?.netAmount).toBe('22.30');
    expect(concept?.quantity).toBe('4.00');
  });

  it('excludes transits on another business line', () => {
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-1', netAmount: '9.90' }),
          buildTransit({ id: 'transit-other', businessLine: 'OTHER', netAmount: '50.00' }),
        ],
      }),
    );

    expect(concept?.netAmount).toBe('9.90');
    expect(concept?.quantity).toBe('1.00');
  });

  it('bills the transits of a device deregistered months earlier, which accrues no fee (CN-10)', () => {
    // Mutation this catches: filtering transits by the device's subscription window. Deregistering
    // a device stops its FEE; its consumption is still real and still billed (BR-BILLER-003).
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        devices: [buildDevice({ id: 'device-1', deregisteredAt: '2026-02-15' })],
        transits: [buildTransit({ deviceId: 'device-1', netAmount: '9.90' })],
      }),
    );

    expect(concept?.netAmount).toBe('9.90');
    expect(concept?.deviceCount).toBe(1);
  });

  it('bills a transit whose device is not among the customer devices at all', () => {
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        devices: [],
        transits: [buildTransit({ deviceId: 'device-gone', netAmount: '7.20' })],
      }),
    );

    expect(concept?.netAmount).toBe('7.20');
  });

  it('emits no line when the transits and credits cancel out to exactly zero', () => {
    // Boundary row: a zero concept is not emitted at all, not emitted as a zero line.
    const concept = billerBuildHighwayTollConcept(
      buildInput({
        transits: [
          buildTransit({ id: 'transit-1', netAmount: '10.00' }),
          buildTransit({ id: 'transit-credit', eventType: 'CREDIT', netAmount: '-10.00' }),
        ],
      }),
    );

    expect(concept).toBeNull();
  });

  it('emits no line when the period has no highway transit', () => {
    expect(billerBuildHighwayTollConcept(buildInput({ transits: [] }))).toBeNull();
    expect(
      billerBuildHighwayTollConcept(
        buildInput({ transits: [buildTransit({ businessLine: 'OTHER' })] }),
      ),
    ).toBeNull();
  });

  it('does not mutate the input transits', () => {
    const input = buildInput({
      transits: [
        buildTransit({ id: 'transit-2' }),
        buildTransit({ id: 'transit-1', netAmount: '1.00' }),
      ],
    });
    const before = JSON.parse(JSON.stringify(input));

    billerBuildHighwayTollConcept(input);

    expect(input).toEqual(before);
  });
});
