import type {
  BillerBillingDeviceSnapshot,
  BillerBillingInput,
  BillerBillingProrationBase,
} from '@app/biller/billing-run/domain';

import { billerBuildRefundConcept } from './biller-build-refund-concept.function';

function buildDevice(
  overrides: Partial<BillerBillingDeviceSnapshot> = {},
): BillerBillingDeviceSnapshot {
  return {
    id: 'device-1',
    code: 'D001',
    feeMode: 'ANNUAL',
    deliveredAt: '2020-01-01',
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

interface BillerRefundCase {
  period: string;
  periodStart: string;
  periodEnd: string;
  devices: BillerBillingDeviceSnapshot[];
  prorationBase?: BillerBillingProrationBase;
}

function buildInput(billingCase: BillerRefundCase): BillerBillingInput {
  return {
    period: billingCase.period,
    periodStart: billingCase.periodStart,
    periodEnd: billingCase.periodEnd,
    parameters: {
      vatRate: 0.21,
      vatRounding: 'TOTAL',
      dueDays: 30,
      invoiceNumberFormat: 'FRA-{seq}-{period}',
      prorationBase: billingCase.prorationBase ?? 'MONTHLY',
    },
    customer: {
      id: 'customer-1',
      code: 'C001',
      taxId: 'B12345678',
      status: 'ACTIVE',
      deregisteredAt: null,
    },
    devices: billingCase.devices,
    transits: [],
    services: [],
    charges: [],
  };
}

/** March 2026, the period the design's worked refund case is billed in. */
const MARCH_2026 = { period: '202603', periodStart: '2026-03-01', periodEnd: '2026-03-31' };

/**
 * CN-4 — the early-termination refund, the ONLY proration in the engine.
 *
 * An annual device deregistered before completing the year it was charged for produces a NEGATIVE
 * concept for `feeAmount × (unconsumed / 12)`. Counting runs from the device's anniversary month,
 * which is consumed, and the month of the deregistration is consumed too (design D6) — so a January
 * anniversary with a March deregistration leaves NINE unconsumed months, April to December, not ten.
 * This deliberately deviates from the product definition's older illustrative example, on the
 * product owner's decision; see design.md D6.
 */
describe('billerBuildRefundConcept', () => {
  describe("under prorationBase 'MONTHLY'", () => {
    it('refunds nine twelfths for a January anniversary deregistered in March, because March itself is consumed', () => {
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          devices: [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2026-03-15' })],
        }),
      );

      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 01/04/2026 – 31/12/2026)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-90.00',
        sourceRef: null,
      });
    });

    it('refunds eleven twelfths for a deregistration in the anniversary month of a later year', () => {
      // The anniversary month itself is consumed, so only the eleven months after it come back.
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          devices: [buildDevice({ deliveredAt: '2020-03-10', deregisteredAt: '2026-03-20' })],
        }),
      );

      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 01/04/2026 – 28/02/2027)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-110.00',
        sourceRef: null,
      });
    });

    it('refunds eleven twelfths when the cancellation falls EARLIER in the anniversary month than the delivery day', () => {
      // Mutation this catches: deriving the charged year from the anniversary DATE while the fee is
      // charged on a MONTH comparison. A device delivered on the 15th and cancelled on the 10th of
      // its anniversary month is charged a whole fresh year by the annual fee rule, so the refund
      // must open that same fresh year. Reading the anniversary date instead puts the refund a year
      // behind — it believes the PREVIOUS year is all but consumed — and returns nothing at all,
      // leaving the customer paying a full year for a device that ceased on the 10th.
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202701',
          periodStart: '2027-01-01',
          periodEnd: '2027-01-31',
          devices: [buildDevice({ deliveredAt: '2025-01-15', deregisteredAt: '2027-01-10' })],
        }),
      );

      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 01/02/2027 – 31/12/2027)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-110.00',
        sourceRef: null,
      });
    });

    it('prints a window that spans exactly the months it refunds', () => {
      // Mutation this catches: closing the window on the day before the next anniversary while the
      // amount counts whole months. The money says nine months; a window running to 14/01/2027 says
      // nine months and fourteen days, so the invoice contradicts itself in print.
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          devices: [buildDevice({ deliveredAt: '2025-01-15', deregisteredAt: '2026-03-20' })],
        }),
      );

      expect(concept?.netAmount).toBe('-90.00');
      expect(concept?.concept).toBe('Devolución cuota (prorrateo 01/04/2026 – 31/12/2026)');
    });

    it('emits NO line for a deregistration in the twelfth month, because zero months are unconsumed', () => {
      // Boundary row: `unconsumed = 0` makes the amount zero, and a zero concept is not emitted at
      // all — not a zero line, no line.
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202612',
          periodStart: '2026-12-01',
          periodEnd: '2026-12-31',
          devices: [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2026-12-05' })],
        }),
      );

      expect(concept).toBeNull();
    });

    it('refunds nothing for a pay-per-use device — the refund reverses an ANNUAL fee only', () => {
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          devices: [buildDevice({ feeMode: 'PAY_PER_USE', deregisteredAt: '2026-03-15' })],
        }),
      );

      expect(concept).toBeNull();
    });

    it('refunds only in the period containing the deregistration, however recent it was', () => {
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202604',
          periodStart: '2026-04-01',
          periodEnd: '2026-04-30',
          devices: [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2026-03-15' })],
        }),
      );

      expect(concept).toBeNull();
    });

    it('refunds nothing for a device that is still registered', () => {
      const concept = billerBuildRefundConcept(
        buildInput({ ...MARCH_2026, devices: [buildDevice({ deregisteredAt: null })] }),
      );

      expect(concept).toBeNull();
    });

    it('lands a fraction that does not divide evenly on an exact cent, rounded at one step', () => {
      // Seven twelfths of 100.00 is 58.3333…; the value the composer persists must already be
      // exact at scale 2, because the persistence boundary would truncate silently (design D2).
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202605',
          periodStart: '2026-05-01',
          periodEnd: '2026-05-31',
          devices: [
            buildDevice({
              deliveredAt: '2020-01-01',
              deregisteredAt: '2026-05-20',
              tariff: {
                id: 'tariff-1',
                code: 'T001',
                feeAmount: '100.00',
                validFrom: '2020-01-01',
                validTo: null,
              },
            }),
          ],
        }),
      );

      expect(concept?.netAmount).toBe('-58.33');
    });

    it('counts a 29 February anniversary from the first of February, like every other month', () => {
      // The fee was charged in February 2026 and covers February to January. A cancellation on 15
      // May therefore consumes February, March, April and May — four months — and returns eight.
      // Counting from the anniversary DAY instead of the month gave nine, one month of the
      // customer's money too many, because it treated the year as running 28/02 to 27/02.
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202605',
          periodStart: '2026-05-01',
          periodEnd: '2026-05-31',
          devices: [buildDevice({ deliveredAt: '2020-02-29', deregisteredAt: '2026-05-15' })],
        }),
      );

      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 01/06/2026 – 31/01/2027)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-80.00',
        sourceRef: null,
      });
    });

    it('sums two devices deregistered in the same period into ONE line covering both windows', () => {
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          devices: [
            buildDevice({
              id: 'device-1',
              deliveredAt: '2020-01-01',
              deregisteredAt: '2026-03-15',
            }),
            buildDevice({
              id: 'device-2',
              deliveredAt: '2021-02-10',
              deregisteredAt: '2026-03-20',
              tariff: {
                id: 'tariff-2',
                code: 'T002',
                feeAmount: '60.00',
                validFrom: '2020-01-01',
                validTo: null,
              },
            }),
          ],
        }),
      );

      // -90.00 (nine twelfths of 120.00) plus -50.00 (ten twelfths of 60.00), over the widest
      // window the two refunds span.
      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 01/04/2026 – 31/01/2027)',
        deviceCount: 2,
        quantity: '2.00',
        netAmount: '-140.00',
        sourceRef: null,
      });
    });

    it('refunds eleven twelfths for a cancellation on the FIRST day of the anniversary month', () => {
      // Mutation this catches: `monthStartThisYear <= deregisteredAt` weakened to `<`. That is the
      // exact equality the month-aligned year rests on, and it is the one boundary no other fixture
      // reaches: every other row cancels later in the month. Under `<` the year falls back twelve
      // months, consumed becomes thirteen, unconsumed goes negative and the guard suppresses the
      // refund entirely — so the customer is invoiced a whole fresh year for ONE day of service.
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202605',
          periodStart: '2026-05-01',
          periodEnd: '2026-05-31',
          devices: [buildDevice({ deliveredAt: '2024-05-15', deregisteredAt: '2026-05-01' })],
        }),
      );

      expect(concept?.netAmount).toBe('-110.00');
      expect(concept?.concept).toBe('Devolución cuota (prorrateo 01/06/2026 – 30/04/2027)');
    });

    it('counts only the devices whose refund carries money', () => {
      // Mutation this catches: counting every device with unconsumed months, including one whose
      // amount rounds to zero. The zero rule applies one level down too: a device that returns
      // nothing must not inflate the device count, the quantity, or the printed window.
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          devices: [
            buildDevice({
              id: 'device-1',
              deliveredAt: '2020-01-01',
              deregisteredAt: '2026-03-15',
            }),
            buildDevice({
              id: 'device-2',
              deliveredAt: '2025-05-01',
              deregisteredAt: '2026-03-31',
              tariff: {
                id: 'tariff-free',
                code: 'FREE',
                feeAmount: '0.00',
                validFrom: '2020-01-01',
                validTo: null,
              },
            }),
          ],
        }),
      );

      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 01/04/2026 – 31/12/2026)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-90.00',
        sourceRef: null,
      });
    });

    it('does not mutate the input devices', () => {
      const input = buildInput({
        ...MARCH_2026,
        devices: [buildDevice({ deregisteredAt: '2026-03-15' }), buildDevice({ id: 'device-2' })],
      });
      const before = JSON.parse(JSON.stringify(input));

      billerBuildRefundConcept(input);

      expect(input).toEqual(before);
    });
  });

  describe("under prorationBase 'DAILY'", () => {
    it('refunds the calendar days after the deregistration over the days of the annual window', () => {
      // 291 days of 365: 120.00 × 291/365 = 95.6712…, one exact rounding step to 95.67. The window
      // printed is the one actually refunded, which under DAILY opens the day after the cancellation.
      const concept = billerBuildRefundConcept(
        buildInput({
          ...MARCH_2026,
          prorationBase: 'DAILY',
          devices: [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2026-03-15' })],
        }),
      );

      expect(concept).toEqual({
        concept: 'Devolución cuota (prorrateo 16/03/2026 – 31/12/2026)',
        deviceCount: 1,
        quantity: '1.00',
        netAmount: '-95.67',
        sourceRef: null,
      });
    });

    it('divides a leap annual window by 366, so the same 291 days refund less', () => {
      // Mutation this catches: a hard-coded 365 divisor. Same numerator, different denominator:
      // 120.00 × 291/366 = 95.4098… → 95.41, a cent-visible difference from the 365-day case.
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202403',
          periodStart: '2024-03-01',
          periodEnd: '2024-03-31',
          prorationBase: 'DAILY',
          devices: [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2024-03-15' })],
        }),
      );

      expect(concept?.netAmount).toBe('-95.41');
    });

    it('produces a different amount from MONTHLY for the SAME deregistration, each from its own frozen parameter (BR-BILLER-012)', () => {
      // Mutation this catches: reading the proration base from configuration instead of from the
      // parameters frozen on the run — the two runs must disagree, and only because of the input.
      const devices = [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2026-03-15' })];
      const monthly = billerBuildRefundConcept(
        buildInput({ ...MARCH_2026, prorationBase: 'MONTHLY', devices }),
      );
      const daily = billerBuildRefundConcept(
        buildInput({ ...MARCH_2026, prorationBase: 'DAILY', devices }),
      );

      expect(monthly?.netAmount).toBe('-90.00');
      expect(daily?.netAmount).toBe('-95.67');
      expect(monthly?.netAmount).not.toBe(daily?.netAmount);
    });

    it('emits NO line for a deregistration on the last day of the annual window', () => {
      const concept = billerBuildRefundConcept(
        buildInput({
          period: '202612',
          periodStart: '2026-12-01',
          periodEnd: '2026-12-31',
          prorationBase: 'DAILY',
          devices: [buildDevice({ deliveredAt: '2020-01-01', deregisteredAt: '2026-12-31' })],
        }),
      );

      expect(concept).toBeNull();
    });
  });
});
