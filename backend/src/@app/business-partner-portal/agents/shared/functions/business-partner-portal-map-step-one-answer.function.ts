import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS,
  BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES,
  type BusinessPartnerPortalInvoiceOcrAddress,
  type BusinessPartnerPortalInvoiceOcrResult,
  businessPartnerPortalCutTo,
  businessPartnerPortalIsCalendarDay,
  businessPartnerPortalToCurrencyCode,
} from '@app/business-partner-portal/shared/index.js';

import type { BusinessPartnerPortalInvoiceStepOneAgentOutput } from '../../invoice-step-one.agent.js';

// The columns these texts end up in (the same limits step 2 enforces on its answers).
const COLUMN = BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS.HEADER;

type StepOneMapped = Omit<BusinessPartnerPortalInvoiceOcrResult, 'reading'>;
type Header = BusinessPartnerPortalInvoiceStepOneAgentOutput['header'];
type Line = BusinessPartnerPortalInvoiceStepOneAgentOutput['lines'][number];

/**
 * Turns the answer of `invoice-step-one`, already validated against its schema, into the OCR port's
 * result (without its `reading`). A text the document does not show arrives as "" and is read as
 * null, a negative line stays a line, an extra field the model did not find is dropped, and the
 * answer itself is the raw response.
 * Each line the model returns stands for `printedCount` identical printed lines: it is expanded
 * here, so positions, the lines-vs-subtotal check and step 2 see one line per printed line
 * (BR-BPP-SUPPLIER-DOCUMENT-036). An answer that expands to more than 2000 lines is rejected.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 * @rule BR-BPP-SUPPLIER-DOCUMENT-036
 */
export function businessPartnerPortalMapStepOneAnswer(
  answer: BusinessPartnerPortalInvoiceStepOneAgentOutput,
): StepOneMapped {
  const { classification, header, lines, taxes, extraFields } = answer;

  return {
    classification: {
      isInvoice: classification.isInvoice,
      needsReview: classification.needsReview,
      reviewReason: readText(classification.reviewReason),
    },
    header: {
      supplierTaxId: readColumnText(header.supplierTaxId, COLUMN.supplierTin),
      supplierName: readColumnText(header.supplierName, COLUMN.supplierLegalName),
      supplierAddress: toAddress(header.supplierAddress),
      customerTaxId: readColumnText(header.customerTaxId, COLUMN.legalEntityTin),
      invoiceNumber: readColumnText(header.invoiceNumber, COLUMN.supplierInvoiceNumber),
      invoiceDate: readDate(header.invoiceDate),
      dueDate: readDate(header.dueDate),
      paymentTerms: readText(header.paymentTerms),
      currencyCode: readCurrency(header.currencyCode),
      subtotal: header.subtotal,
      totalTax: header.totalTax,
      total: header.total,
    },
    lines: expandPrintedLines(lines),
    taxes: taxes.map((tax) => ({ ...tax })),
    extraFields: extraFields.flatMap(({ name, value }) => (value === '' ? [] : [{ name, value }])),
    rawResponse: { ...answer },
  };
}

/**
 * Checks the expanded total BEFORE allocating, so a huge printedCount never reaches Array.from. A
 * printedCount lower than 1 counts as one printed line.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 */
function expandPrintedLines(lines: Line[]) {
  const groups = lines.map(({ printedCount, ...mapped }) => ({
    count: Math.max(printedCount, 1),
    mapped,
  }));

  const total = groups.reduce((sum, { count }) => sum + count, 0);
  if (total > BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES) {
    throw new Error(
      `The answer does not match the expected shape: the lines expand to ${total}, more than ${BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES}.`,
    );
  }

  return groups.flatMap(({ count, mapped }) =>
    Array.from({ length: count }, () => ({ ...mapped })),
  );
}

function toAddress(
  value: Header['supplierAddress'],
): BusinessPartnerPortalInvoiceOcrAddress | null {
  if (value === null) {
    return null;
  }
  const address: BusinessPartnerPortalInvoiceOcrAddress = {
    addressLine1: readText(value.addressLine1),
    addressLine2: readText(value.addressLine2),
    city: readText(value.city),
    postalCode: readText(value.postalCode),
    province: readText(value.province),
    country: readText(value.country),
  };

  return Object.values(address).every((part) => part === null) ? null : address;
}

// The schema asks for "" when the document does not show a text (no union types left for it).
function readText(value: string): string | null {
  return value === '' ? null : value;
}

// A text longer than its column would fail the whole header insert on every retry: it is cut here.
function readColumnText(value: string, { maxLength }: { maxLength: number }): string | null {
  return businessPartnerPortalCutTo(readText(value), maxLength);
}

// Anything but a real `YYYY-MM-DD` day is not a date: it would fail the insert, so it is read as none.
function readDate(value: string): string | null {
  return businessPartnerPortalIsCalendarDay(value) ? value : null;
}

function readCurrency(value: string): string | null {
  return value === '' ? null : businessPartnerPortalToCurrencyCode(value);
}
