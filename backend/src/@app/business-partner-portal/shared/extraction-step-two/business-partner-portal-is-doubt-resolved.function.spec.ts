import { businessPartnerPortalIsDoubtResolved } from './business-partner-portal-is-doubt-resolved.function.js';

const resolved = {
  askedReasonCount: 2,
  review: {
    reconciled: true,
    reasonAnswers: [
      { reasonIndex: 0, answered: true, explanation: 'A' },
      { reasonIndex: 1, answered: true, explanation: 'B' },
    ],
  },
  invalidOperationCount: 0,
  lineTax: { isApplied: true as const, positions: [] },
  taxBreakdownRemoval: { isApplied: true as const, breakdownNumbers: [] },
  hasCatalog: true,
};

describe('businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
  it('resolves when every term holds', () => {
    expect(businessPartnerPortalIsDoubtResolved(resolved)).toBe(true);
  });

  it('does not resolve when the removal of tax breakdown rows was rejected (BR-BPP-PURCHASE-INVOICE-HEADER-086)', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        taxBreakdownRemoval: { isApplied: false, cause: 'TOTALS_MISMATCH', detail: 'x' },
      }),
    ).toBe(false);
  });

  it('resolves when the removal was applied', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        taxBreakdownRemoval: { isApplied: true, breakdownNumbers: [3] },
      }),
    ).toBe(true);
  });

  it('does not resolve without a review', () => {
    expect(businessPartnerPortalIsDoubtResolved({ ...resolved, review: null })).toBe(false);
  });

  it('does not resolve when a reason is answered false', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        review: {
          reconciled: true,
          reasonAnswers: [
            { reasonIndex: 0, answered: true, explanation: 'A' },
            { reasonIndex: 1, answered: false, explanation: 'B' },
          ],
        },
      }),
    ).toBe(false);
  });

  it('does not resolve when a reason has no answer', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        review: {
          reconciled: true,
          reasonAnswers: [{ reasonIndex: 0, answered: true, explanation: 'A' }],
        },
      }),
    ).toBe(false);
  });

  it('reads the first answer of a repeated reasonIndex, like the record', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        askedReasonCount: 1,
        review: {
          reconciled: true,
          reasonAnswers: [
            { reasonIndex: 0, answered: false, explanation: 'first' },
            { reasonIndex: 0, answered: true, explanation: 'second' },
          ],
        },
      }),
    ).toBe(false);
  });

  it('does not resolve when the correction set was not applied', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        lineTax: { isApplied: false, cause: 'TOTAL_MISMATCH', detail: null },
      }),
    ).toBe(false);
  });

  it('does not resolve without a line tax verdict', () => {
    expect(businessPartnerPortalIsDoubtResolved({ ...resolved, lineTax: null })).toBe(false);
  });

  it('does not resolve when an operation was invalid', () => {
    expect(businessPartnerPortalIsDoubtResolved({ ...resolved, invalidOperationCount: 1 })).toBe(
      false,
    );
  });

  it('does not resolve when the model could not reconcile', () => {
    expect(
      businessPartnerPortalIsDoubtResolved({
        ...resolved,
        review: { ...resolved.review, reconciled: false },
      }),
    ).toBe(false);
  });

  it('does not resolve without a located supplier (no catalog)', () => {
    expect(businessPartnerPortalIsDoubtResolved({ ...resolved, hasCatalog: false })).toBe(false);
  });
});
