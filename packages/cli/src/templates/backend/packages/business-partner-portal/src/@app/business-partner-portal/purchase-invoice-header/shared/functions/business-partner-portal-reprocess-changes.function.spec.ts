import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE_HOME_STATE as HOME_STATE } from '../services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  businessPartnerPortalRepeatStepTwoChanges,
  businessPartnerPortalReprocessChanges,
} from './business-partner-portal-reprocess-changes.function.js';

describe('the changes of a manual move', () => {
  it('into EXTRACTED clears the issues only a person clears, TIMEOUT and SEND_ERP_ERROR, and empties the discrepancies', () => {
    const { invoiceChanges, issueChanges } = businessPartnerPortalReprocessChanges();

    expect(invoiceChanges).toEqual({ stepTwoDiscrepancies: [] });
    expect([...issueChanges.remove].sort()).toEqual([
      'DOUBTFUL_DOCUMENT',
      'EXTENDING_FAILED',
      'EXTRACTION_FAILED',
      'SEND_ERP_ERROR',
      'TIMEOUT',
    ]);
  });

  it('into EXTRACTED clears no issue the checks own: the next PROCESSING clears or keeps them', () => {
    const { issueChanges } = businessPartnerPortalReprocessChanges();

    for (const code of issueChanges.remove) {
      expect(['IN_REVIEW', 'ERROR']).toContain(HOME_STATE[code]);
    }
    expect(issueChanges.remove).not.toContain('WITHOUT_SUPPLIER');
    expect(issueChanges.remove).not.toContain('TAX_ERROR');
  });

  it('into EXTENDING clears EXTENDING_FAILED and nothing else', () => {
    expect(businessPartnerPortalRepeatStepTwoChanges()).toEqual({
      issueChanges: { remove: ['EXTENDING_FAILED'] },
    });
  });
});
