import type { BillerBillingInput } from '@app/biller/billing-run/domain';

import { BillerCalculateInvoiceService } from './biller-calculate-invoice.service';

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
        deliveredAt: '2020-01-01',
        deregisteredAt: null,
        tariff: { id: 'tariff-1', code: 'T001', feeAmount: '120.00', validFrom: '2020-01-01', validTo: null },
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
