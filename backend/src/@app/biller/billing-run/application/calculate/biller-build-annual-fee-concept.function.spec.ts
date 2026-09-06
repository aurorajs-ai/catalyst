import type {
  BillerBillingDeviceSnapshot,
  BillerBillingInput,
} from '@app/biller/billing-run/domain';

import { billerBuildAnnualFeeConcept } from './biller-build-annual-fee-concept.function';

function buildDevice(
  overrides: Partial<BillerBillingDeviceSnapshot> = {},
): BillerBillingDeviceSnapshot {
  return {
    id: 'device-1',
    code: 'D001',
    feeMode: 'ANNUAL',
    deliveredAt: '2020-07-15',
    deregisteredAt: null,
    tariff: {
      id: 'tariff-1',
      code: 'T001',
      feeAmount: '120.00',
      validFrom: '2020-01-01',
      validTo: null,
    },
    ...overrides,
  };
}

function buildInput(devices: BillerBillingDeviceSnapshot[]): BillerBillingInput {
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
    devices,
    transits: [],
    services: [],
    charges: [],
  };
}

/**
 * M-1 / CN-1 — an annual device is charged its tariff's FULL `feeAmount` once a year, in the month
 * of the anniversary of `deliveredAt` (BR-BILLER-001), never prorated on charge. The amount is the
 * tariff's as it stands, because the tariff already carries any commercial discount (BR-BILLER-006)
 * and a device references exactly one tariff with no assignment history (BR-BILLER-007).
 */
describe('billerBuildAnnualFeeConcept', () => {
  it('charges the whole year in the anniversary month, with no reduction for the days elapsed', () => {
    const concept = billerBuildAnnualFeeConcept(
      buildInput([buildDevice({ deliveredAt: '2020-07-15' })]),
    );

    expect(concept).toEqual({
      concept: 'Cuota de Servicio (anual 07/2026 – 06/2027)',
      deviceCount: 1,
      quantity: '1.00',
      netAmount: '120.00',
      sourceRef: null,
    });
  });

  it('names the twelve-month window the fee covers, starting at the period own month', () => {
    // Mutation this catches: a window that starts at the anniversary YEAR (07/2020) or that ends
    // twelve months later instead of eleven (07/2027) — the printed invoice's §4b.4 text.
    const january = {
      ...buildInput([buildDevice({ deliveredAt: '2020-01-10' })]),
      period: '202601',
      periodStart: '2026-01-01',
      periodEnd: '2026-01-31',
    };

    expect(billerBuildAnnualFeeConcept(january)?.concept).toBe(
      'Cuota de Servicio (anual 01/2026 – 12/2026)',
    );
  });

  it('charges no fee in the month before and the month after the anniversary', () => {
    const june = {
      ...buildInput([buildDevice({ deliveredAt: '2020-07-15' })]),
      period: '202606',
      periodStart: '2026-06-01',
      periodEnd: '2026-06-30',
    };
    const august = {
      ...buildInput([buildDevice({ deliveredAt: '2020-07-15' })]),
      period: '202608',
      periodStart: '2026-08-01',
      periodEnd: '2026-08-31',
    };

    expect(billerBuildAnnualFeeConcept(june)).toBeNull();
    expect(billerBuildAnnualFeeConcept(august)).toBeNull();
  });

  it('charges the full annual fee in the delivery month itself, the first anniversary', () => {
    const concept = billerBuildAnnualFeeConcept(
      buildInput([buildDevice({ deliveredAt: '2026-07-20' })]),
    );

    expect(concept?.netAmount).toBe('120.00');
  });

  it('charges in full a device deregistered inside the period (CN-2, no proration on charge)', () => {
    const concept = billerBuildAnnualFeeConcept(
      buildInput([buildDevice({ deliveredAt: '2020-07-15', deregisteredAt: '2026-07-10' })]),
    );

    expect(concept?.netAmount).toBe('120.00');
  });

  it('charges nothing for a device deregistered before the period (CN-2)', () => {
    const concept = billerBuildAnnualFeeConcept(
      buildInput([buildDevice({ deliveredAt: '2020-07-15', deregisteredAt: '2026-06-30' })]),
    );

    expect(concept).toBeNull();
  });

  it('charges nothing for a device delivered after the period, anniversary month or not', () => {
    const concept = billerBuildAnnualFeeConcept(
      buildInput([buildDevice({ deliveredAt: '2027-07-05' })]),
    );

    expect(concept).toBeNull();
  });

  it('sums two annual devices sharing the period into ONE line, counting both devices', () => {
    // Design D4, point 1: every annual device charged in one period shares the same anniversary
    // MONTH, hence the same twelve-month window, so one line always suffices.
    const concept = billerBuildAnnualFeeConcept(
      buildInput([
        buildDevice({ id: 'device-1', deliveredAt: '2020-07-15' }),
        buildDevice({
          id: 'device-2',
          deliveredAt: '2022-07-02',
          tariff: {
            id: 'tariff-2',
            code: 'T002',
            feeAmount: '45.50',
            validFrom: '2020-01-01',
            validTo: null,
          },
        }),
      ]),
    );

    expect(concept).toEqual({
      concept: 'Cuota de Servicio (anual 07/2026 – 06/2027)',
      deviceCount: 2,
      quantity: '2.00',
      netAmount: '165.50',
      sourceRef: null,
    });
  });

  it('ignores a pay-per-use device even in its own anniversary month', () => {
    // Mutation this catches: dropping the fee-mode gate, which would charge a pay-per-use device a
    // full annual fee once a year on top of its monthly ones.
    const concept = billerBuildAnnualFeeConcept(
      buildInput([buildDevice({ feeMode: 'PAY_PER_USE', deliveredAt: '2020-07-15' })]),
    );

    expect(concept).toBeNull();
  });

  it('emits no line when the tariffs sum to zero, because a zero concept is not emitted', () => {
    const concept = billerBuildAnnualFeeConcept(
      buildInput([
        buildDevice({
          tariff: {
            id: 'tariff-free',
            code: 'T000',
            feeAmount: '0.00',
            validFrom: '2020-01-01',
            validTo: null,
          },
        }),
      ]),
    );

    expect(concept).toBeNull();
  });

  it('does not mutate the input devices', () => {
    const input = buildInput([
      buildDevice(),
      buildDevice({ id: 'device-2', deliveredAt: '2020-03-01' }),
    ]);
    const before = JSON.parse(JSON.stringify(input));

    billerBuildAnnualFeeConcept(input);

    expect(input).toEqual(before);
  });
});
