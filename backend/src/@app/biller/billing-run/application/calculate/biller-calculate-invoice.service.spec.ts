import type { BillerBillingInput } from '@app/biller/billing-run/domain';

import { BillerCalculateInvoiceService } from './biller-calculate-invoice.service';

/**
 * The FIXTURE changed with change 3b; the CONTRACT did not (design D3).
 *
 * This builder used to deliver its annual device on `2020-01-01` while billing period `202607` —
 * July, not the anniversary. Under change 3a's input-based nothing-to-bill criterion that customer
 * still produced a draft, because it HAD a device. Under CN-11's refined, result-based criterion it
 * produces no line at all, so `main()` returns `null`, and the shape assertion below would fail on
 * a fixture that no longer describes a billable customer.
 *
 * The fix is the fixture: the device is now delivered in JULY, so the period is its anniversary
 * month and the customer is genuinely billable. Not one assertion below was weakened — each still
 * pins exactly what it pinned before, now against a draft carrying a real amount instead of an
 * empty one, which is strictly stronger evidence.
 */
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
    devices: [
      {
        id: 'device-1',
        code: 'D001',
        feeMode: 'ANNUAL',
        // July, so period 202607 IS this device's anniversary month — see the note above.
        deliveredAt: '2020-07-01',
        deregisteredAt: null,
        tariff: {
          id: 'tariff-1',
          code: 'T001',
          feeAmount: '120.00',
          validFrom: '2020-01-01',
          validTo: null,
        },
      },
    ],
    transits: [],
    services: [],
    charges: [],
    ...overrides,
  };
}

/**
 * These assertions constrain the CONTRACT (design D4) that change 3b's twelve calculation rules
 * must keep satisfying, not the placeholder body this change ships. Each one is chosen to still
 * hold once `main()` computes real amounts — see the per-assertion note on why it survives.
 */
describe('BillerCalculateInvoiceService', () => {
  it('constructs with no dependencies at all — no repository, no queue, no clock', () => {
    // Mutation this catches: adding a constructor parameter (a repository, a queue client, a
    // config service) — the machine-checkable form of "no database, no queues" (design D4).
    // Survives 3b: the twelve rules are pure arithmetic over the already-gathered input: nothing
    // 3b adds needs a new collaborator injected into this class.
    expect(() => new BillerCalculateInvoiceService()).not.toThrow();
    expect(BillerCalculateInvoiceService.length).toBe(0);
  });

  it('returns null for a customer with no billable item in the period (CN-11)', () => {
    // Mutation this catches: an implementation that returns the zero draft instead of null when
    // there is nothing at all to bill — the biller-billing-run spec requires "no invoice row at
    // all" for this exact case ("A customer with no fee, no refund, no transit, no service and
    // no pending charge... SHALL produce no invoice"), and null is declared the ONLY way a
    // calculator implementation expresses that (design D4).
    // Survives 3b: CN-11 is a spec invariant on the SEAM itself, not a property of the
    // placeholder body — 3b must keep returning null for this exact input shape.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildInput({ devices: [], transits: [], services: [], charges: [] }),
    );

    expect(draft).toBeNull();
  });

  it('returns a draft with the documented shape and field types for a fully populated input', () => {
    // Mutation this catches: renaming a field, changing netTotal/taxTotal/grossTotal from string
    // to number, dropping `toRefund`, or returning lines as anything but an array — the
    // structural contract every consumer (the customer worker, the invoice composer) depends on,
    // independent of the actual numbers a real calculator computes.
    // Survives 3b: this asserts the SHAPE of `BillerInvoiceDraft`, not its values — a real
    // calculator with a nonzero fee still returns this exact shape, with real numbers as strings.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(buildInput());

    expect(draft).not.toBeNull();
    expect(Array.isArray(draft?.lines)).toBe(true);
    expect(typeof draft?.netTotal).toBe('string');
    expect(typeof draft?.taxTotal).toBe('string');
    expect(typeof draft?.grossTotal).toBe('string');
    expect(typeof draft?.toRefund).toBe('boolean');
    expect(Object.keys(draft ?? {}).sort()).toEqual(
      ['grossTotal', 'lines', 'netTotal', 'taxTotal', 'toRefund'].sort(),
    );
  });

  it('is deterministic — the same input yields an equal result on repeated calls', () => {
    // Mutation this catches: any hidden nondeterminism (a generated id, Math.random, an
    // incrementing counter leaking into the draft) — change 3b's own tests are table-driven
    // fixtures with no mocks (design D4, point 2), which only works if the function is a pure
    // mapping from input to output.
    // Survives 3b: determinism is a property expected of ANY correct arithmetic rule set, not of
    // the placeholder's constant return value.
    const service = new BillerCalculateInvoiceService();
    const input = buildInput();

    const first = service.main(input);
    const second = service.main(input);

    expect(first).toEqual(second);
  });

  it('does not mutate its input', () => {
    // Mutation this catches: an implementation that sorts, strips, or annotates the input's
    // arrays/objects in place — the customer worker builds `input` once per customer; a mutation
    // here would corrupt data a later step in the same worker still reads.
    // Survives 3b: "do not mutate your argument" is a general purity requirement, unrelated to
    // which numbers the twelve rules eventually compute.
    const service = new BillerCalculateInvoiceService();
    const input = buildInput();
    const before = JSON.parse(JSON.stringify(input));

    service.main(input);

    expect(input).toEqual(before);
  });

  it('does not read the clock — the same input yields the same result at two different system times', () => {
    // Mutation this catches: an implementation that reads Date.now()/`new Date()` to timestamp or
    // otherwise vary the draft — design D4 declares the calculator reads "no clock". Fake timers
    // are used rather than spying on the `Date` constructor because they also catch Date.now()
    // and any other now-reading API, not just `new Date()` — the mechanism that actually works
    // here, since the seam has no injectable clock port to spy on instead.
    // Survives 3b: nothing in the twelve calculation rules (BR-BILLER-003 through BR-BILLER-007)
    // needs "now" — every date it reasons about (deliveredAt, validFrom/validTo, periodStart/End)
    // arrives through the input.
    const service = new BillerCalculateInvoiceService();

    jest.useFakeTimers().setSystemTime(new Date('2020-01-01T00:00:00.000Z'));
    const atPastTime = service.main(buildInput());

    jest.setSystemTime(new Date('2030-06-15T12:00:00.000Z'));
    const atFutureTime = service.main(buildInput());

    jest.useRealTimers();

    expect(atPastTime).toEqual(atFutureTime);
  });
});

/**
 * One customer whose period produces EVERY concept at once — the fixture that pins CN-7's fixed
 * order (design D4), which the composer persists as each line's `sort`.
 *
 * Composed so each rule contributes exactly one identifiable line:
 * - `device-annual` is in its July anniversary month → the annual fee, 120.00.
 * - `device-usage` is pay-per-use and recorded a highway CHARGE → the monthly fee, 3.50.
 * - `device-leaving` is annual with a JANUARY anniversary (so no fee this month) and is
 *   deregistered inside the period → the refund alone, five twelfths of 60.00 = -25.00.
 * - two highway transits (one carrying the OPERATOR's 0.1000 rate) and one `OTHER`-line transit →
 *   `Peajes Autopistas` for 22.25 over two devices, with the invoice's own rate.
 * - one `ORA` service and two others, one of them discounted → the two service lines.
 * - two charges supplied newest-first → two lines ordered by `chargedAt`.
 */
function buildEveryConceptInput(overrides: Partial<BillerBillingInput> = {}): BillerBillingInput {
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
    devices: [
      {
        id: 'device-annual',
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
      },
      {
        id: 'device-usage',
        code: 'D002',
        feeMode: 'PAY_PER_USE',
        deliveredAt: '2021-03-01',
        deregisteredAt: null,
        tariff: {
          id: 'tariff-2',
          code: 'T002',
          feeAmount: '3.50',
          validFrom: '2020-01-01',
          validTo: null,
        },
      },
      {
        id: 'device-leaving',
        code: 'D003',
        feeMode: 'ANNUAL',
        deliveredAt: '2019-01-10',
        deregisteredAt: '2026-07-20',
        tariff: {
          id: 'tariff-3',
          code: 'T003',
          feeAmount: '60.00',
          validFrom: '2020-01-01',
          validTo: null,
        },
      },
    ],
    transits: [
      {
        id: 'transit-usage',
        deviceId: 'device-usage',
        eventType: 'CHARGE',
        businessLine: 'HIGHWAY',
        occurredAt: '2026-07-10T08:30:00.000Z',
        netAmount: '9.90',
        taxRate: '0.1000',
        grossAmount: '10.89',
      },
      {
        id: 'transit-annual',
        deviceId: 'device-annual',
        eventType: 'CHARGE',
        businessLine: 'HIGHWAY',
        occurredAt: '2026-07-12T19:05:00.000Z',
        netAmount: '12.35',
        taxRate: '0.2100',
        grossAmount: '14.94',
      },
      {
        id: 'transit-other-line',
        deviceId: 'device-annual',
        eventType: 'CHARGE',
        businessLine: 'OTHER',
        occurredAt: '2026-07-13T09:00:00.000Z',
        netAmount: '5.00',
        taxRate: '0.2100',
        grossAmount: '6.05',
      },
    ],
    services: [
      {
        id: 'service-ora',
        serviceType: 'ORA',
        occurredAt: '2026-07-11T10:00:00.000Z',
        amount: '2.40',
        discountAmount: null,
      },
      {
        id: 'service-fuel',
        serviceType: 'EESS',
        occurredAt: '2026-07-14T07:20:00.000Z',
        amount: '45.00',
        discountAmount: '5.00',
      },
      {
        id: 'service-food',
        serviceType: 'REST',
        occurredAt: '2026-07-18T13:40:00.000Z',
        amount: '12.50',
        discountAmount: null,
      },
    ],
    charges: [
      {
        id: 'charge-b',
        deviceId: null,
        concept: 'Gestión de multa',
        amount: '6.50',
        chargedAt: '2026-07-20',
      },
      {
        id: 'charge-a',
        deviceId: 'device-annual',
        concept: 'Reposición de dispositivo',
        amount: '15.00',
        chargedAt: '2026-07-08',
      },
    ],
    ...overrides,
  };
}

describe('BillerCalculateInvoiceService — line composition (CN-7, §4b.2)', () => {
  it('emits the six concepts in the specified order, with the annual fee before the pay-per-use one', () => {
    // Mutation this catches: any reordering of the seven calls in `main()`. The order is normative
    // — §4b.2 of the printed invoice — and the composer persists the array index as `sort`.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(buildEveryConceptInput());

    expect(draft?.lines).toEqual([
      {
        concept: 'Cuota de Servicio (anual 07/2026 – 06/2027)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '120.00',
        taxRate: '0.2100',
        grossAmount: '145.20',
        sourceRef: null,
      },
      {
        concept: 'Cuota de Servicio',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '3.50',
        taxRate: '0.2100',
        grossAmount: '4.24',
        sourceRef: null,
      },
      {
        concept: 'Devolución cuota (prorrateo 01/08/2026 – 31/12/2026)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-25.00',
        taxRate: '0.2100',
        grossAmount: '-30.25',
        sourceRef: null,
      },
      {
        concept: 'Peajes Autopistas',
        deviceCount: 2,
        quantity: '2.00',
        netAmount: '22.25',
        taxRate: '0.2100',
        grossAmount: '26.92',
        sourceRef: null,
      },
      {
        concept: 'Parkings / Zona regulada',
        deviceCount: 0,
        quantity: '1.00',
        netAmount: '2.40',
        taxRate: '0.2100',
        grossAmount: '2.90',
        sourceRef: null,
      },
      {
        concept: 'Otros servicios',
        deviceCount: 0,
        quantity: '2.00',
        netAmount: '52.50',
        taxRate: '0.2100',
        grossAmount: '63.53',
        sourceRef: null,
      },
      {
        concept: 'Cargos adicionales – Reposición de dispositivo',
        deviceCount: 0,
        quantity: '1.00',
        netAmount: '15.00',
        taxRate: '0.2100',
        grossAmount: '18.15',
        sourceRef: 'charge-a',
      },
      {
        concept: 'Cargos adicionales – Gestión de multa',
        deviceCount: 0,
        quantity: '1.00',
        netAmount: '6.50',
        taxRate: '0.2100',
        grossAmount: '7.87',
        sourceRef: 'charge-b',
      },
    ]);
  });

  it('balances the invoice on total = base + tax over the composed line set (§4b.5)', () => {
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(buildEveryConceptInput());

    expect(draft?.netTotal).toBe('197.15');
    expect(draft?.taxTotal).toBe('41.40');
    expect(draft?.grossTotal).toBe('238.55');
    expect(draft?.toRefund).toBe(false);
  });

  it('shows the invoice own rate on the toll line, not the rate the operator delivered', () => {
    // `transit-usage` arrives with `taxRate: '0.1000'`; the summary shows the NET sum of the
    // transits and one VAT figure over the whole base (design D5).
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(buildEveryConceptInput());
    const tollLine = draft?.lines.find((line) => line.concept === 'Peajes Autopistas');

    expect(tollLine?.taxRate).toBe('0.2100');
    expect(tollLine?.netAmount).toBe('22.25');
  });

  it('produces an identical line set when the transits, services and charges arrive in a different order', () => {
    // Mutation this catches: any dependence on input order — two runs over the same data must
    // produce byte-identical lines, which is what lets a fixture assert the set whole.
    const service = new BillerCalculateInvoiceService();
    const asDelivered = buildEveryConceptInput();
    const shuffled = buildEveryConceptInput({
      transits: [...buildEveryConceptInput().transits].reverse(),
      services: [...buildEveryConceptInput().services].reverse(),
      charges: [...buildEveryConceptInput().charges].reverse(),
      devices: [...buildEveryConceptInput().devices].reverse(),
    });

    expect(service.main(shuffled)).toEqual(service.main(asDelivered));
  });

  it('emits exactly one line for a month that produces only transits, and no zero-amount line', () => {
    // The "a zero concept is not emitted" requirement, asserted on the composed invoice: no fee,
    // no refund, no service and no charge line — not even at 0.00.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [],
        services: [],
        charges: [],
        transits: [buildEveryConceptInput().transits[1]],
      }),
    );

    expect(draft?.lines).toHaveLength(1);
    expect(draft?.lines[0].concept).toBe('Peajes Autopistas');
    expect(draft?.netTotal).toBe('12.35');
  });
});

describe('BillerCalculateInvoiceService — nothing to bill (CN-11, extends BR-BILLER-015)', () => {
  it('returns null for a customer whose only device is an annual one OUTSIDE its anniversary month — the case the input-based criterion could not see', () => {
    // The refinement itself (design D3). BR-BILLER-015's criterion tested the INPUT: no devices, no
    // transits, no services, no charges. CN-11's tests the RESULT: no fee, no refund, no transit
    // amount, no service amount, no charge. This customer HAS a device, so the old criterion
    // produced an invoice with an empty line set; the new one produces no invoice.
    // BR-BILLER-015's own [ASUNCIÓN] anticipated this in writing, so the invariant it fixes — no
    // invoice, no number, no remittance entry, but PROCESSED all the same — is untouched.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [
          {
            id: 'device-quiet',
            code: 'D009',
            feeMode: 'ANNUAL',
            deliveredAt: '2020-01-10',
            deregisteredAt: null,
            tariff: {
              id: 'tariff-1',
              code: 'T001',
              feeAmount: '120.00',
              validFrom: '2020-01-01',
              validTo: null,
            },
          },
        ],
        transits: [],
        services: [],
        charges: [],
      }),
    );

    expect(draft).toBeNull();
  });

  it('returns null for a customer with no device, no transit, no service and no charge, exactly as before this change', () => {
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({ devices: [], transits: [], services: [], charges: [] }),
    );

    expect(draft).toBeNull();
  });

  it('returns a draft as soon as ONE non-zero concept exists', () => {
    // Mutation this catches: a criterion that suppresses an invoice a customer is genuinely owed.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [],
        transits: [],
        services: [],
        charges: [
          {
            id: 'charge-a',
            deviceId: null,
            concept: 'Reposición de dispositivo',
            amount: '15.00',
            chargedAt: '2026-07-08',
          },
        ],
      }),
    );

    expect(draft?.lines).toHaveLength(1);
    expect(draft?.netTotal).toBe('15.00');
    expect(draft?.taxTotal).toBe('3.15');
    expect(draft?.grossTotal).toBe('18.15');
  });

  it('returns null for a device whose concepts all cancel to zero, because a zero concept is no line', () => {
    // A pay-per-use device with a highway charge and a credit that cancel out, and a zero tariff:
    // every concept is zero, so no line is emitted and there is nothing to bill.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [
          {
            id: 'device-free',
            code: 'D010',
            feeMode: 'PAY_PER_USE',
            deliveredAt: '2020-03-01',
            deregisteredAt: null,
            tariff: {
              id: 'tariff-0',
              code: 'T000',
              feeAmount: '0.00',
              validFrom: '2020-01-01',
              validTo: null,
            },
          },
        ],
        transits: [
          {
            id: 'transit-charge',
            deviceId: 'device-free',
            eventType: 'CHARGE',
            businessLine: 'HIGHWAY',
            occurredAt: '2026-07-10T08:30:00.000Z',
            netAmount: '10.00',
            taxRate: '0.2100',
            grossAmount: '12.10',
          },
          {
            id: 'transit-credit',
            deviceId: 'device-free',
            eventType: 'CREDIT',
            businessLine: 'HIGHWAY',
            occurredAt: '2026-07-11T08:30:00.000Z',
            netAmount: '-10.00',
            taxRate: '0.2100',
            grossAmount: '-12.10',
          },
        ],
        services: [],
        charges: [],
      }),
    );

    expect(draft).toBeNull();
  });
});

/** An annual device deregistered in the period, refunding five twelfths of 60.00 = -25.00. */
const DEVICE_LEAVING = {
  id: 'device-leaving',
  code: 'D003',
  feeMode: 'ANNUAL' as const,
  deliveredAt: '2019-01-10',
  deregisteredAt: '2026-07-20',
  tariff: {
    id: 'tariff-3',
    code: 'T003',
    feeAmount: '60.00',
    validFrom: '2020-01-01',
    validTo: null,
  },
};

describe('BillerCalculateInvoiceService — a negative total is marked for refund (CN-12, BR-BILLER-016)', () => {
  it('inverts the invoice when the early-termination refund outweighs the month consumption', () => {
    // CN-12 was unreachable until this change: the refund is the first concept that can outweigh a
    // period's consumption. The flag and the remittance exclusion already existed.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [DEVICE_LEAVING],
        transits: [],
        services: [],
        charges: [
          {
            id: 'charge-a',
            deviceId: null,
            concept: 'Gestión de multa',
            amount: '5.00',
            chargedAt: '2026-07-08',
          },
        ],
      }),
    );

    expect(draft?.netTotal).toBe('-20.00');
    expect(draft?.taxTotal).toBe('-4.20');
    expect(draft?.grossTotal).toBe('-24.20');
    expect(draft?.toRefund).toBe(true);
  });

  it('leaves a positive total unflagged, so the run remittance collects it as usual', () => {
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [DEVICE_LEAVING],
        transits: [],
        services: [],
        charges: [
          {
            id: 'charge-a',
            deviceId: null,
            concept: 'Gestión de multa',
            amount: '40.00',
            chargedAt: '2026-07-08',
          },
        ],
      }),
    );

    expect(draft?.netTotal).toBe('15.00');
    expect(draft?.toRefund).toBe(false);
  });

  it('does not flag a total of exactly zero, because nothing is owed back', () => {
    // Boundary row: an invoice IS produced — two non-zero lines exist, they merely cancel — and it
    // is not a refund.
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildEveryConceptInput({
        devices: [DEVICE_LEAVING],
        transits: [],
        services: [],
        charges: [
          {
            id: 'charge-a',
            deviceId: null,
            concept: 'Gestión de multa',
            amount: '25.00',
            chargedAt: '2026-07-08',
          },
        ],
      }),
    );

    expect(draft?.lines).toHaveLength(2);
    expect(draft?.netTotal).toBe('0.00');
    expect(draft?.taxTotal).toBe('0.00');
    expect(draft?.grossTotal).toBe('0.00');
    expect(draft?.toRefund).toBe(false);
  });
});
