import type Anthropic from '@anthropic-ai/sdk';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA } from '../types/index.js';
import { businessPartnerPortalAnthropicBuildDocumentBlock } from './business-partner-portal-anthropic-build-document-block.function.js';

/**
 * Identifies the prompt and the schema of step 1. Every reading records it, so a change of either
 * one MUST bump it (BR-BPP-PURCHASE-INVOICE-HEADER-069). The prompt reads a global discount or
 * commission, and an advance or deposit that the last printed base deducts, as a negative line
 * (BR-BPP-SUPPLIER-DOCUMENT-041, BR-BPP-SUPPLIER-DOCUMENT-038) and a customer tax id that differs from ours is
 * no reason for `needsReview`, because the code compares it (BR-BPP-SUPPLIER-DOCUMENT-032). Nor
 * is a rounding difference or tax-inclusive lines that reconcile, because the code checks the
 * arithmetic and converts the lines (BR-BPP-SUPPLIER-DOCUMENT-034). When the lines print no tax
 * rate and the summary prints an exempt or excluded base, the prompt gives each line the tax of the
 * nature of its charge instead of the rate of the accommodation (BR-BPP-SUPPLIER-DOCUMENT-035).
 * `lines` has one entry per DISTINCT printed line with its `printedCount`, and the mapper expands
 * it, because the model skips or duplicates lines when it must list dozens of identical ones
 * (BR-BPP-SUPPLIER-DOCUMENT-036). An advance, deposit or payment is a line only if the LAST printed
 * base reflects it: a payment received, a deposit collected or a balance still due that the base
 * does not deduct is informative, and a SUBTOTAL printed before the deduction is not the base
 * (BR-BPP-SUPPLIER-DOCUMENT-038). When the invoice prints several bases the last one, the base of
 * the totals after all operations, decides, and a deduction only that base reflects is a line when
 * an earlier printed total minus the deducted amounts gives the final total (tax-included with
 * tax-included, tax-excluded with tax-excluded); the amount to pay or balance due is never that
 * final total (BR-BPP-SUPPLIER-DOCUMENT-044). The discount or commission printed on a line goes in that line's
 * `discountAmount` / `discountPercent`, with `unitPrice` before it and `amount` after it
 * (BR-BPP-SUPPLIER-DOCUMENT-041).
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 * @rule BR-BPP-SUPPLIER-DOCUMENT-032
 * @rule BR-BPP-SUPPLIER-DOCUMENT-034
 * @rule BR-BPP-SUPPLIER-DOCUMENT-035
 * @rule BR-BPP-SUPPLIER-DOCUMENT-036
 * @rule BR-BPP-SUPPLIER-DOCUMENT-038
 * @rule BR-BPP-SUPPLIER-DOCUMENT-044
 */
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION = 'step-one-v14';

// Fixed and first in the request, so every document shares the same cacheable prefix.
const SYSTEM_PROMPT = [
  'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.',
  'Read every page. Copy texts and identifiers exactly as printed. Never invent a value: when the document does not show it, answer "" for a text and null for a number.',
  'Numbers use a dot as decimal separator and no thousands separator. Dates are YYYY-MM-DD.',
  'classification.isInvoice is false only when the document is not an invoice or credit note of a supplier.',
  'lines has one entry per DISTINCT printed line: when several printed lines are identical (same description, quantity, unitPrice, discountAmount, discountPercent, amount and taxRate), return ONE entry with printedCount set to how many times that line is printed in the whole document. A line printed once has printedCount 1. A discount, commission, advance or deposit entry included in lines has printedCount 1. A global discount or commission deducted from the invoice is one more entry of lines: its description as printed, a NEGATIVE amount and unitPrice, quantity 1 and the tax rate that applies to it. Never put a discount in a separate field.',
  'Each invoice prints the discount of a line its own way, so first reconcile ONE line with its columns: unit price x quantity - discount = line amount. That tells you which column is the unit price, which is the discount or commission, and which is only a calculation base that does not enter the line amount (for example a column that only prints the base a commission is computed on). Then read every other line the same way. unitPrice is the price before the discount of the line and amount is the NET amount of the line after its discount. discountAmount is the discount or commission of the line as a positive number and discountPercent its percentage. When a line prints a discount percentage, fill discountPercent with it AND fill discountAmount: if the line does not print the discount amount, compute it as the amount that percentage takes off the line (unit price x quantity - line amount). When no percentage is printed discountPercent is 0, and discountAmount is 0 when the line has no discount. The discount of a line is never a separate entry of lines; only a global discount or commission is, as above.',
  'subtotal is the taxable base of the invoice after any discount or commission and after any advance or deposit that the last printed base deducts, totalTax the total tax and total the amount the invoice charges, after any discount or commission.',
  'A printed label can be wrong: a box called "Total" may show the amount before a discount, or the sum of the bases. Derive each value from what the document means, not from the label alone.',
  'The total equals what the invoice charges even when the document says it was already collected, paid by card, settled by a third party or has a balance of 0.',
  'An advance, deposit or payment entry is a line of the invoice only if the LAST printed base already reflects it, whether the lines include tax or not, and any base row of the tax summary counts, including 0%, exempt or non-taxable rows. When the invoice prints several bases, the LAST one weighs most: the base of the totals after all operations, not an earlier tax summary or SUBTOTAL that does not deduct the entry. A deduction that only the last base reflects is an advance already invoiced, and therefore a line, when an earlier printed total minus the deducted amounts gives the final total, comparing tax-included amounts with tax-included amounts and tax-excluded amounts with tax-excluded amounts, never one with the other. The amount to pay or balance due is not the final total of the invoice, so an entry that only a payments block or the amount to pay subtracts is not a line, even if the printed total minus that entry equals the amount to pay. An advance, deposit or payment entry that the last printed base reflects is one more entry of lines: its description as printed, a NEGATIVE amount and unitPrice, quantity 1 and the tax rate that applies to it. If the last printed base does not reflect the entry and the entry only reduces the amount to pay, the entry is informative (a payment received, a deposit collected, a balance still due) and is not a line, even when the invoice shows it near the total. A global discount or commission is always a line, as above, whatever the tax base shows. A SUBTOTAL printed before the deduction is not the tax base: check the last printed base.',
  'taxes has one entry per row of the printed tax summary, including 0%, exempt and non-taxable rows, as printed. Give each row its kind: TAX for VAT, IGIC or IPSI (also 0%, exempt and non-taxable rows), WITHHOLDING for a withholding such as IRPF, EQUIVALENCE_SURCHARGE for the recargo de equivalencia. A WITHHOLDING or EQUIVALENCE_SURCHARGE row repeats the base of the tax it applies to: copy it as printed.',
  'totalTax is the sum of the tax amounts of all the tax summary rows with their sign, a withholding being negative, so that subtotal plus totalTax equals total.',
  'supplierTaxId is the tax id of the legal issuer of the invoice, not of a company the credit is assigned to.',
  'supplierTaxId and customerTaxId are only the identifier: leave out a printed label such as CIF, NIF, NIE, VAT No., RNC or Tax ID and the punctuation that follows it. Keep the country prefix and every other character of the identifier as printed.',
  'When no field is labelled as the invoice number, use the main document reference printed on the invoice.',
  'Set classification.needsReview to true when the printed figures do not reconcile (lines, discount, tax and total do not add up) or a value cannot be determined with confidence, and explain why in reviewReason.',
  'A difference that only comes from rounding each line or each amount to cents is not a reason for classification.needsReview, even when the rounding of many lines adds up to more than one cent: the code checks the arithmetic with its own tolerances.',
  'Lines printed with the tax included that add up to the total, when the taxable base plus the tax equals the total, are not a reason for classification.needsReview: the code converts them to net amounts.',
  'When the lines do not print a tax rate and the tax summary prints an exempt or excluded base (such as "Escluso art.15" or "Esente"), assign the taxRate of each line by the nature of the charge. A penalty, a cancellation charge, a no-show or a tourist tax belongs to the exempt or excluded base: give that line taxRate null (or the exempt rate printed in the summary), never the rate of the accommodation. Only the lines that sell the service itself, such as the accommodation, take the rate of the taxable summary row.',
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
          businessPartnerPortalAnthropicBuildDocumentBlock(
            input.content,
            input.mediaType,
            (message) => new BusinessPartnerPortalInvoiceOcrInvalidRequestError(message),
          ),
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

function userText(input: BusinessPartnerPortalInvoiceOcrInput): string {
  return [
    'Read the attached invoice.',
    '',
    input.extraFieldNames.length === 0
      ? 'There are no extra fields to look for: answer extraFields with an empty list.'
      : `Extra fields to look for (answer one entry per name, "" when not shown): ${input.extraFieldNames.join(', ')}`,
    ...(input.legalEntityTin
      ? [
          '',
          `The tax id of our company is ${input.legalEntityTin}: it is the customer, never the supplier.`,
          'If the customer tax id you read differs from ours, that is not a reason for classification.needsReview: the code compares it with ours.',
        ]
      : []),
  ].join('\n');
}
