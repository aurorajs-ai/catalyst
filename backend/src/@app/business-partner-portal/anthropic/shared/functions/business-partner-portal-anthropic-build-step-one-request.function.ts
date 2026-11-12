import type Anthropic from '@anthropic-ai/sdk';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA } from '../types/index.js';

/**
 * Identifies the prompt and the schema of step 1. Every reading records it, so a change of either
 * one MUST bump it (BR-BPP-PURCHASE-INVOICE-HEADER-069).
 */
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION = 'step-one-v4';

type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

// Fixed and first in the request, so every document shares the same cacheable prefix.
const SYSTEM_PROMPT = [
  'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.',
  'Read every page. Copy texts and identifiers exactly as printed. Never invent a value: use null when the document does not show it.',
  'Numbers use a dot as decimal separator and no thousands separator. Dates are YYYY-MM-DD.',
  'classification.isInvoice is false only when the document is not an invoice or credit note of a supplier.',
  'lines has one entry per printed line. A global discount or commission deducted from the invoice is one more entry of lines: its description as printed, a NEGATIVE amount and unitPrice, quantity 1 and the tax rate that applies to it. Never put a discount in a separate field.',
  'subtotal is the taxable base of the invoice after any discount or commission, totalTax the total tax and total the amount the invoice charges, after any discount or commission.',
  'A printed label can be wrong: a box called "Total" may show the amount before a discount, or the sum of the bases. Derive each value from what the document means, not from the label alone.',
  'The total equals what the invoice charges even when the document says it was already collected, paid by card, settled by a third party or has a balance of 0.',
  'An advance or deposit already invoiced and deducted on this invoice is not a discount: leave it out of lines.',
  'taxes has one entry per row of the printed tax summary, including 0%, exempt and non-taxable rows, as printed. Give each row its kind: TAX for VAT, IGIC or IPSI (also 0%, exempt and non-taxable rows), WITHHOLDING for a withholding such as IRPF, EQUIVALENCE_SURCHARGE for the recargo de equivalencia. A WITHHOLDING or EQUIVALENCE_SURCHARGE row repeats the base of the tax it applies to: copy it as printed.',
  'totalTax is the sum of the tax amounts of all the tax summary rows with their sign, a withholding being negative, so that subtotal plus totalTax equals total.',
  'supplierTaxId is the tax id of the legal issuer of the invoice, not of a company the credit is assigned to.',
  'When no field is labelled as the invoice number, use the main document reference printed on the invoice.',
  'Set classification.needsReview to true when the printed figures do not reconcile (lines, discount, tax and total do not add up) or a value cannot be determined with confidence, and explain why in reviewReason.',
].join('\n');

/**
 * The step 1 request: the document first, then the extra fields to look for and the tax id of our
 * own company. `output_config` asks for the JSON schema at `high` effort, the value the reading was
 * measured with. The size limit is the model's output cap, not a budget to spend.
 */
export function businessPartnerPortalAnthropicBuildStepOneRequest(
  input: BusinessPartnerPortalInvoiceOcrInput,
  model: string,
): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: 32000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          documentBlock(input.content, input.mediaType),
          { type: 'text', text: userText(input) },
        ],
      },
    ],
    output_config: {
      format: {
        type: 'json_schema',
        schema: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA,
      },
      effort: 'high',
    },
  };
}

function documentBlock(
  content: Buffer,
  mediaType: string,
): Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam {
  const data = content.toString('base64');

  if (mediaType === 'application/pdf') {
    return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } };
  }

  if (isImageMediaType(mediaType)) {
    return { type: 'image', source: { type: 'base64', media_type: mediaType, data } };
  }

  throw new BusinessPartnerPortalInvoiceOcrInvalidRequestError(
    `The Anthropic provider reads PDF, PNG, JPEG, WebP and GIF documents; received "${mediaType}".`,
  );
}

function isImageMediaType(mediaType: string): mediaType is ImageMediaType {
  return (
    mediaType === 'image/png' ||
    mediaType === 'image/jpeg' ||
    mediaType === 'image/webp' ||
    mediaType === 'image/gif'
  );
}

function userText(input: BusinessPartnerPortalInvoiceOcrInput): string {
  return [
    'Read the attached invoice.',
    '',
    input.extraFieldNames.length === 0
      ? 'There are no extra fields to look for: answer extraFields with an empty list.'
      : `Extra fields to look for (answer one entry per name, null when not shown): ${input.extraFieldNames.join(', ')}`,
    ...(input.legalEntityTin
      ? [
          '',
          `The tax id of our company is ${input.legalEntityTin}: it is the customer, never the supplier.`,
        ]
      : []),
  ].join('\n');
}
