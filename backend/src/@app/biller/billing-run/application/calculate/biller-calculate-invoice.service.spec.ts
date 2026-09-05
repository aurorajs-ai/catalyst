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

describe('BillerCalculateInvoiceService', () => {
  it('constructs with no dependencies at all — no repository, no queue, no clock', () => {
    // Mutation this catches: adding a constructor parameter (a repository, a queue client, a
    // config service) — the machine-checkable form of "no database, no queues" (design D4).
    expect(() => new BillerCalculateInvoiceService()).not.toThrow();
    expect(BillerCalculateInvoiceService.length).toBe(0);
  });

  it('returns a zero draft — empty lines, "0.00" totals, toRefund false — for a fully populated input', () => {
    // Mutation this catches: any implementation that returns undefined, throws, or shapes the
    // draft differently (wrong field names, numeric totals instead of strings, non-empty lines).
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(buildInput());

    expect(draft).toEqual({
      lines: [],
      netTotal: '0.00',
      taxTotal: '0.00',
      grossTotal: '0.00',
      toRefund: false,
    });
    // Pin the string-typed contract (design D4, point 3): a regression to `number` breaks this.
    expect(typeof draft?.netTotal).toBe('string');
    expect(typeof draft?.taxTotal).toBe('string');
    expect(typeof draft?.grossTotal).toBe('string');
    expect(Array.isArray(draft?.lines)).toBe(true);
  });

  it('returns null for a customer with no billable item in the period (CN-11)', () => {
    // Mutation this catches: an implementation that returns the zero draft instead of null when
    // there is nothing at all to bill — the biller-billing-run spec requires "no invoice row at
    // all" for this exact case ("A customer with no fee, no refund, no transit, no service and
    // no pending charge... SHALL produce no invoice"), and null is declared the ONLY way a
    // calculator implementation expresses that (design D4).
    const service = new BillerCalculateInvoiceService();

    const draft = service.main(
      buildInput({ devices: [], transits: [], services: [], charges: [] }),
    );

    expect(draft).toBeNull();
  });
});
