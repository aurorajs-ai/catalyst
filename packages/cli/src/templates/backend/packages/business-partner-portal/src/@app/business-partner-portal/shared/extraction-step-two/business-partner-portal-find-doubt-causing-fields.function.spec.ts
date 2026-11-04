import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';
import { businessPartnerPortalFindDoubtCausingFields } from './business-partner-portal-find-doubt-causing-fields.function.js';

const snapshot = (
  confidence: Record<string, number | null>,
): BusinessPartnerPortalExtractionStepTwoSnapshot => ({
  header: { confidence },
  positions: [],
});

describe('businessPartnerPortalFindDoubtCausingFields', () => {
  it('returns the key fields whose confidence is under the threshold', () => {
    expect(
      businessPartnerPortalFindDoubtCausingFields(
        snapshot({ supplierInvoiceNumber: 0.957, invoiceDate: 0.966, totalAmount: 0.658 }),
        0.8,
      ),
    ).toEqual(['totalAmount']);
  });

  it('returns every key field under the threshold', () => {
    expect(
      businessPartnerPortalFindDoubtCausingFields(
        snapshot({ supplierInvoiceNumber: 0.1, invoiceDate: 0.2, totalAmount: 0.3 }),
        0.8,
      ),
    ).toEqual(['supplierInvoiceNumber', 'invoiceDate', 'totalAmount']);
  });

  it('does not count a confidence equal to the threshold (the classification is a strict "under")', () => {
    expect(
      businessPartnerPortalFindDoubtCausingFields(
        snapshot({ supplierInvoiceNumber: 0.9, invoiceDate: 0.9, totalAmount: 0.8 }),
        0.8,
      ),
    ).toEqual([]);
  });

  it('counts a null confidence as 0, like the classifier, so the field is a causing field', () => {
    expect(
      businessPartnerPortalFindDoubtCausingFields(
        snapshot({ supplierInvoiceNumber: null, invoiceDate: 0.9, totalAmount: 0.9 }),
        0.8,
      ),
    ).toEqual(['supplierInvoiceNumber']);
  });

  it('counts a key field missing from the confidence map as 0 and ignores non-key fields', () => {
    expect(
      businessPartnerPortalFindDoubtCausingFields(
        snapshot({ supplierInvoiceNumber: 0.9, totalAmount: 0.9, taxAmount: 0.1 }),
        0.8,
      ),
    ).toEqual(['invoiceDate']);
  });

  it('returns nothing without a snapshot', () => {
    expect(businessPartnerPortalFindDoubtCausingFields(null, 0.8)).toEqual([]);
  });
});
