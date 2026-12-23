import type {
  BusinessPartnerPortalDoubtReviewAction,
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoAnswerField,
  BusinessPartnerPortalExtractionStepTwoAnswerLine,
  BusinessPartnerPortalExtractionStepTwoAnswerTaxBreakdown,
  BusinessPartnerPortalExtractionStepTwoReviewAnswer,
} from '@app/business-partner-portal/shared/index.js';

import type { BusinessPartnerPortalInvoiceFieldsAgentOutput } from '../../invoice-fields.agent.js';
import type { BusinessPartnerPortalInvoiceReviewAgentOutput } from '../../invoice-review.agent.js';

type Review = BusinessPartnerPortalInvoiceReviewAgentOutput['review'];

/**
 * Turns the answer of `invoice-fields` or `invoice-review`, already validated against its schema,
 * into the port's answer. A null value is the model not finding the field: it is kept, never dropped.
 */
export function businessPartnerPortalMapStepTwoAnswer(
  output:
    BusinessPartnerPortalInvoiceFieldsAgentOutput | BusinessPartnerPortalInvoiceReviewAgentOutput,
): BusinessPartnerPortalExtractionStepTwoAnswer {
  const answer: BusinessPartnerPortalExtractionStepTwoAnswer = {
    header: output.header,
    lines: output.lines,
  };

  // Only `invoice-review` answers a review, so a profile-only answer keeps its shape.
  return 'review' in output ? { ...answer, review: toReview(output.review) } : answer;
}

/** @rule BR-BPP-PURCHASE-INVOICE-HEADER-086 */
function toReview({
  fields,
  actions,
  humanReviewReason,
  ...review
}: Review): BusinessPartnerPortalExtractionStepTwoReviewAnswer {
  return {
    ...review,
    fields: {
      header: fields.header.map(toReviewField),
      lines: groupLineValues(fields.lines),
      taxBreakdowns: groupBreakdownValues(fields.taxBreakdowns),
    },
    actions: actions.map(toAction),
    // The schema asks for an empty text when there is nothing to say.
    humanReviewReason: humanReviewReason === '' ? null : humanReviewReason,
  };
}

// The schema asks for an empty text when there is no value.
function toAction(action: Review['actions'][number]): BusinessPartnerPortalDoubtReviewAction {
  return {
    ...action,
    from: action.from === '' ? null : action.from,
    to: action.to === '' ? null : action.to,
  };
}

// The review schema types a value as plain text, so "not found" arrives as an empty text: null,
// the way a profile field says it, or the empty text would replace the extracted value.
function toReviewField({
  code,
  value,
}: {
  code: string;
  value: string;
}): BusinessPartnerPortalExtractionStepTwoAnswerField {
  return { code, value: value === '' ? null : value };
}

/** The review lists one entry per changed value; the code works with one entry per line. */
function groupLineValues(
  entries: Review['fields']['lines'],
): BusinessPartnerPortalExtractionStepTwoAnswerLine[] {
  const lines = new Map<number, BusinessPartnerPortalExtractionStepTwoAnswerField[]>();

  for (const entry of entries) {
    lines.set(entry.positionNumber, [
      ...(lines.get(entry.positionNumber) ?? []),
      toReviewField(entry),
    ]);
  }

  return [...lines].map(([positionNumber, fields]) => ({ positionNumber, fields }));
}

function groupBreakdownValues(
  entries: Review['fields']['taxBreakdowns'],
): BusinessPartnerPortalExtractionStepTwoAnswerTaxBreakdown[] {
  const rows = new Map<number, BusinessPartnerPortalExtractionStepTwoAnswerField[]>();

  for (const entry of entries) {
    rows.set(entry.breakdownNumber, [
      ...(rows.get(entry.breakdownNumber) ?? []),
      toReviewField(entry),
    ]);
  }

  return [...rows].map(([breakdownNumber, fields]) => ({ breakdownNumber, fields }));
}
