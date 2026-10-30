import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '../services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { businessPartnerPortalApplyPurchaseInvoiceIssueChanges } from './business-partner-portal-apply-purchase-invoice-issue-changes.function.js';

describe('businessPartnerPortalApplyPurchaseInvoiceIssueChanges', () => {
  it('drops what a check owns and did not find, and adds what it found', () => {
    const issues = businessPartnerPortalApplyPurchaseInvoiceIssueChanges(
      [ISSUE.TAX_ERROR, ISSUE.WITHOUT_SUPPLIER],
      [
        { set: [], clear: [ISSUE.TAX_ERROR] },
        { set: [ISSUE.DUPLICATED], clear: [] },
      ],
    );

    expect(issues).toEqual([ISSUE.WITHOUT_SUPPLIER, ISSUE.DUPLICATED]);
  });

  it('keeps an issue no check owns in this pass: the person-owned ones survive a reprocess', () => {
    const issues = businessPartnerPortalApplyPurchaseInvoiceIssueChanges(
      [ISSUE.EXTENDING_FAILED, ISSUE.TAX_ERROR],
      [{ set: [], clear: [ISSUE.TAX_ERROR] }],
    );

    expect(issues).toEqual([ISSUE.EXTENDING_FAILED]);
  });

  it('holds a code once even when it was held and found again', () => {
    const issues = businessPartnerPortalApplyPurchaseInvoiceIssueChanges(
      [ISSUE.TAX_ERROR],
      [{ set: [ISSUE.TAX_ERROR], clear: [] }],
    );

    expect(issues).toEqual([ISSUE.TAX_ERROR]);
  });

  it('changes nothing for a check that did not run (empty change)', () => {
    expect(
      businessPartnerPortalApplyPurchaseInvoiceIssueChanges(
        [ISSUE.TAX_ERROR],
        [{ set: [], clear: [] }],
      ),
    ).toEqual([ISSUE.TAX_ERROR]);
  });
});
