import { BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum } from '@api/graphql.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE_HOME_STATE,
} from './business-partner-portal-purchase-invoice-header-issue.types.js';

const HOME_STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE_HOME_STATE;

describe('purchase invoice header issues', () => {
  it('declares the 15 codes of the generated enum', () => {
    expect(Object.keys(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE)).toHaveLength(15);
    expect(Object.values(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE).sort()).toEqual(
      Object.values(BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum).sort(),
    );
  });

  it('maps every code to exactly one home state, among IN_REVIEW, BLOCKED, SENT and ERROR', () => {
    const codes = Object.values(BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum);

    expect(Object.keys(HOME_STATE).sort()).toEqual([...codes].sort());
    for (const code of codes) {
      expect(['IN_REVIEW', 'BLOCKED', 'SENT', 'ERROR']).toContain(HOME_STATE[code]);
    }
  });

  it('gives each code the home state of the lifecycle spec', () => {
    expect(HOME_STATE).toEqual({
      SUPPLIER_TIN_MISMATCH: 'IN_REVIEW',
      CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY: 'IN_REVIEW',
      SEVERAL_SUPPLIERS: 'IN_REVIEW',
      REQUIRED_FIELDS_MISSING: 'IN_REVIEW',
      TAX_ERROR: 'IN_REVIEW',
      DOUBTFUL_DOCUMENT: 'IN_REVIEW',
      EXTRACTION_FAILED: 'IN_REVIEW',
      EXTENDING_FAILED: 'IN_REVIEW',
      RULE_REVIEW: 'IN_REVIEW',
      WITHOUT_SUPPLIER: 'IN_REVIEW',
      DUPLICATED: 'IN_REVIEW',
      HELD: 'BLOCKED',
      ARCHIVE_FAILED: 'SENT',
      TIMEOUT: 'ERROR',
      SEND_ERP_ERROR: 'ERROR',
    });
  });

  it('makes HELD the only code whose home state is BLOCKED', () => {
    const blocked = Object.entries(HOME_STATE)
      .filter(([, state]) => state === 'BLOCKED')
      .map(([code]) => code);

    expect(blocked).toEqual(['HELD']);
  });
});
