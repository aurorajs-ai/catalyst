import { businessPartnerPortalChooseConvertedNetScale } from './business-partner-portal-choose-converted-net-scale.function.js';

const times = (count: number, value: number) => Array<number>(count).fill(value);

describe('businessPartnerPortalChooseConvertedNetScale (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
  it('chooses cents when only the per-line cent nets add up to the printed base (Malpensa Gestioni)', () => {
    // 58 x 87 and 42 x 27 at 10 %: lines at 4 decimals sum 5618.1832 (5618.18), lines in cents 5618.32.
    expect(
      businessPartnerPortalChooseConvertedNetScale({
        grossAmounts: [...times(58, 87), ...times(42, 27)],
        rate: 10,
        printedBase: 5618.32,
      }),
    ).toBe(2);
  });

  it('chooses 4 decimals when only the 4-decimal nets add up to the printed base (Barcelo)', () => {
    // 2838 gross at 21 %: 4 decimals sum 2345.4546 (2345.45); the cent nets give 2345.44.
    expect(
      businessPartnerPortalChooseConvertedNetScale({
        grossAmounts: [990, 990, 120, 120, 108, 108, 300, 300, -198],
        rate: 21,
        printedBase: 2345.45,
      }),
    ).toBe(4);
  });

  it('keeps 4 decimals when both methods add up to the printed base', () => {
    expect(
      businessPartnerPortalChooseConvertedNetScale({
        grossAmounts: [110, 220],
        rate: 10,
        printedBase: 300,
      }),
    ).toBe(4);
  });

  it('keeps 4 decimals when neither method adds up to the printed base', () => {
    expect(
      businessPartnerPortalChooseConvertedNetScale({
        grossAmounts: [...times(58, 87), ...times(42, 27)],
        rate: 10,
        printedBase: 5000,
      }),
    ).toBe(4);
  });

  it('keeps 4 decimals when the printed breakdown has no base for the rate', () => {
    expect(
      businessPartnerPortalChooseConvertedNetScale({
        grossAmounts: [...times(58, 87), ...times(42, 27)],
        rate: 10,
        printedBase: null,
      }),
    ).toBe(4);
  });
});
