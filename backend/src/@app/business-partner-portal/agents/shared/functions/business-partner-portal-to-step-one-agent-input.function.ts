import type { BusinessPartnerPortalInvoiceOcrInput } from '@app/business-partner-portal/shared/invoice-ocr/index.js';

import type { BusinessPartnerPortalInvoiceStepOneAgentInput } from '../../invoice-step-one.agent.js';

/** The document keeps the id of its supplier document, so a test case can read it again. */
export function businessPartnerPortalToStepOneAgentInput({
  content,
  mediaType,
  documentReference,
  extraFieldNames,
  legalEntityTin,
}: BusinessPartnerPortalInvoiceOcrInput): BusinessPartnerPortalInvoiceStepOneAgentInput {
  return {
    document: { content, mediaType, reference: documentReference },
    extraFieldNames: [...extraFieldNames],
    legalEntityTin,
  };
}
