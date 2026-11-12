import type Anthropic from '@anthropic-ai/sdk';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE,
  BusinessPartnerPortalInvoiceOcrUnrecoverableError,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';

import { businessPartnerPortalAnthropicStepOneAnswerJsonSchema } from '../types/index.js';
import { businessPartnerPortalAnthropicBuildDocumentBlock } from './business-partner-portal-anthropic-build-document-block.function.js';

// Stored with every reading (the reader), so a new prompt can be measured against real invoices.
export const BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION = 'step-one-3';

// Fixed and first in the request, so every document shares the same cacheable prefix.
const SYSTEM_PROMPT = [
  'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.',
  'Read every page. Copy texts and identifiers exactly as printed. Never invent a value: use null when the document does not show it.',
  'Numbers use a dot as decimal separator and no thousands separator. Dates are YYYY-MM-DD. Tax rates are percentages as plain numbers (21 for 21%).',
  'lines: one entry per charged line, with its amount and the tax rate that applies to it.',
  'A discount or commission deducted from the invoice total is its own line with a negative amount and the tax rate that applies to it. Never report it as a separate discount.',
  'An advance or deposit already invoiced and deducted on this invoice is not a discount: leave it out of the lines and explain it in reviewReason.',
  'taxBreakdown: one row per tax rate printed in the tax summary, including 0%, exempt and non-taxable rows, with its taxable base and its tax amount as printed.',
  "When the printed tax summary does not include a deducted discount or commission, subtract that line's amount from the taxable base of its rate and its tax from the tax amount of its rate, so the summary matches the lines.",
  'subtotal is the sum of the taxable bases of taxBreakdown, totalTax the sum of its tax amounts, and total the amount the invoice charges after any discount or commission.',
  'total stays what the invoice charges even when the document says it was already collected, paid by card, settled by a third party or has a balance of 0.',
  'A printed label can be wrong: a box called "Total" may show the amount before a discount, or the sum of the bases. Derive each value from what the document means, not from the label alone.',
  'supplierTaxId is the tax id of the legal issuer of the invoice, not of a company the credit is assigned to.',
  'When no field is labelled as the invoice number, use the main document reference printed on the invoice.',
  'isInvoice is false when the document is not an invoice or a credit note.',
  'Set needsReview to true when the printed figures do not reconcile (lines, tax summary and total do not add up for a reason other than a deducted commission) or a value cannot be determined with confidence, and explain why in reviewReason.',
  'extraFields: read only the names listed below; omit a name the document does not show.',
].join('\n');

/**
 * The step 1 request: the stored document plus the names of the extra fields to read. The model
 * is passed in because it is read from key-value on every call.
 */
export function businessPartnerPortalAnthropicBuildStepOneRequest(
  input: BusinessPartnerPortalInvoiceOcrInput,
  model: string,
): Anthropic.MessageCreateParamsNonStreaming {
  const documentBlock = businessPartnerPortalAnthropicBuildDocumentBlock(
    input.content,
    input.mediaType,
  );

  if (!documentBlock) {
    throw new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
      BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE.UNSUPPORTED_MEDIA_TYPE,
      `The Anthropic provider reads PDF, PNG, JPEG and WebP documents; received "${input.mediaType}".`,
    );
  }

  return {
    model,
    max_tokens: 32000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [documentBlock, { type: 'text', text: userText(input.extraFieldNames) }],
      },
    ],
    // Thinking is left at the model default, like step 2.
    output_config: {
      format: {
        type: 'json_schema',
        schema: businessPartnerPortalAnthropicStepOneAnswerJsonSchema(input.extraFieldNames),
      },
      effort: 'high',
    },
  };
}

function userText(extraFieldNames: readonly string[]): string {
  if (extraFieldNames.length === 0) {
    return 'Read the attached invoice.';
  }

  return [
    'Read the attached invoice.',
    '',
    'Requested extra fields:',
    ...extraFieldNames.map((name) => `- ${name}`),
  ].join('\n');
}
