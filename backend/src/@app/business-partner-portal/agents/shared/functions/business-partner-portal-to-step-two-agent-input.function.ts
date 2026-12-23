import type { BusinessPartnerPortalExtractionStepTwoRequest } from '@app/business-partner-portal/shared/extraction-step-two/index.js';

import type { BusinessPartnerPortalInvoiceFieldsAgentInput } from '../../invoice-fields.agent.js';
import type { BusinessPartnerPortalInvoiceReviewAgentInput } from '../../invoice-review.agent.js';

/**
 * The input of `invoice-review` when a doubt review is asked and of `invoice-fields` otherwise. Every
 * key is picked by hand: the agent refuses a key it does not declare. The parts of a doubt review go
 * as JSON text, because their shape depends on the reasons and on what step 1 read.
 */
export function businessPartnerPortalToStepTwoAgentInput({
  document: { content, mediaType, reference },
  requestedFields,
  positions,
  doubtReview,
  legalEntityTin,
}: BusinessPartnerPortalExtractionStepTwoRequest):
  BusinessPartnerPortalInvoiceFieldsAgentInput | BusinessPartnerPortalInvoiceReviewAgentInput {
  const input: BusinessPartnerPortalInvoiceFieldsAgentInput = {
    document: { content, mediaType, reference },
    requestedFields: requestedFields.map((field) => ({
      scope: field.scope,
      code: field.code,
      valueType: field.valueType,
      dictionaryContext: field.dictionaryContext,
      profileContext: field.profileContext,
      admittedValues: field.admittedValues,
      choices: field.choices && {
        isMultiple: field.choices.isMultiple,
        codes: field.choices.codes,
      },
    })),
    positions: positions.map((position) => ({
      positionNumber: position.positionNumber,
      description: position.description,
      quantity: position.quantity,
      unitPrice: position.unitPrice,
      positionTotal: position.positionTotal,
      discountAmount: position.discountAmount,
      discountPercent: position.discountPercent,
      taxRate: position.taxRate,
    })),
    legalEntityTin,
  };

  if (!doubtReview) return input;

  return {
    ...input,
    doubtReview: {
      reasonsJson: JSON.stringify(doubtReview.reasons),
      firstReadingJson: JSON.stringify(doubtReview.stepOneReading),
      printedTaxSummaryJson: JSON.stringify(doubtReview.printedTaxSummary),
      catalogTaxPercentages: doubtReview.catalogTaxPercentages,
    },
  };
}
