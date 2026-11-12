import {
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE,
  BusinessPartnerPortalInvoiceOcrUnrecoverableError,
  type BusinessPartnerPortalInvoiceOcrAddress,
  type BusinessPartnerPortalInvoiceOcrClassification,
  type BusinessPartnerPortalInvoiceOcrExtraField,
  type BusinessPartnerPortalInvoiceOcrHeader,
  type BusinessPartnerPortalInvoiceOcrLine,
  type BusinessPartnerPortalInvoiceOcrResult,
  type BusinessPartnerPortalInvoiceOcrTax,
} from '@app/business-partner-portal/shared/index.js';

const MISMATCH = 'The Anthropic answer does not match the expected shape';

/** The reading without its reader: the adapter adds the model and the prompt version. */
export type BusinessPartnerPortalAnthropicStepOneReading = Omit<
  BusinessPartnerPortalInvoiceOcrResult,
  'reader'
>;

/**
 * Narrows the text the model returned to the port's result. The text crosses the trust boundary,
 * so every level is checked with a type guard and nothing is cast (HR-ACL-001). A value the model
 * did not read stays null; an extra field the document did not show, or one nobody requested, is
 * dropped. Any other deviation from the shape fails with a code retrying cannot fix.
 */
export function businessPartnerPortalAnthropicMapStepOneAnswer(
  text: string,
  requestedExtraFieldNames: readonly string[],
): BusinessPartnerPortalAnthropicStepOneReading {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw invalid('The Anthropic answer is not valid JSON.');
  }

  if (!isRecord(json)) {
    throw invalid(`${MISMATCH}: the answer must be an object.`);
  }

  if (!Array.isArray(json.lines) || !Array.isArray(json.taxBreakdown)) {
    throw invalid(`${MISMATCH}: lines and taxBreakdown must be lists.`);
  }

  return {
    classification: toClassification(json.classification),
    header: toHeader(json.header),
    lines: json.lines.map(toLine),
    taxes: json.taxBreakdown.map(toTax),
    extraFields: toExtraFields(json.extraFields, requestedExtraFieldNames),
    reading: json,
  };
}

function toClassification(value: unknown): BusinessPartnerPortalInvoiceOcrClassification {
  if (
    !isRecord(value) ||
    typeof value.isInvoice !== 'boolean' ||
    typeof value.needsReview !== 'boolean'
  ) {
    throw invalid(`${MISMATCH}: the classification needs isInvoice and needsReview.`);
  }

  return {
    isInvoice: value.isInvoice,
    needsReview: value.needsReview,
    reviewReason: readText(value.reviewReason, 'reviewReason'),
  };
}

function toHeader(value: unknown): BusinessPartnerPortalInvoiceOcrHeader {
  if (!isRecord(value)) {
    throw invalid(`${MISMATCH}: the header must be an object.`);
  }

  return {
    supplierTaxId: readText(value.supplierTaxId, 'supplierTaxId'),
    supplierName: readText(value.supplierName, 'supplierName'),
    supplierAddress: toAddress(value.supplierAddress),
    customerTaxId: readText(value.customerTaxId, 'customerTaxId'),
    invoiceNumber: readText(value.invoiceNumber, 'invoiceNumber'),
    invoiceDate: readText(value.invoiceDate, 'invoiceDate'),
    dueDate: readText(value.dueDate, 'dueDate'),
    paymentTerms: readText(value.paymentTerms, 'paymentTerms'),
    currencyCode: readText(value.currencyCode, 'currencyCode'),
    subtotal: readNumber(value.subtotal, 'subtotal'),
    totalTax: readNumber(value.totalTax, 'totalTax'),
    total: readNumber(value.total, 'total'),
  };
}

function toAddress(value: unknown): BusinessPartnerPortalInvoiceOcrAddress | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (!isRecord(value)) {
    throw invalid(`${MISMATCH}: the supplier address must be an object or null.`);
  }

  return {
    addressLine1: readText(value.addressLine1, 'addressLine1'),
    addressLine2: readText(value.addressLine2, 'addressLine2'),
    city: readText(value.city, 'city'),
    postalCode: readText(value.postalCode, 'postalCode'),
    province: readText(value.province, 'province'),
    country: readText(value.country, 'country'),
  };
}

function toLine(value: unknown): BusinessPartnerPortalInvoiceOcrLine {
  if (!isRecord(value)) {
    throw invalid(`${MISMATCH}: a line must be an object.`);
  }

  return {
    description: readText(value.description, 'description'),
    quantity: readNumber(value.quantity, 'quantity'),
    unitPrice: readNumber(value.unitPrice, 'unitPrice'),
    amount: readNumber(value.amount, 'amount'),
    taxRate: readNumber(value.taxRate, 'taxRate'),
  };
}

function toTax(value: unknown): BusinessPartnerPortalInvoiceOcrTax {
  if (!isRecord(value)) {
    throw invalid(`${MISMATCH}: a tax breakdown entry must be an object.`);
  }

  return {
    rate: readNumber(value.rate, 'rate'),
    taxableAmount: readNumber(value.taxableAmount, 'taxableAmount'),
    taxAmount: readNumber(value.taxAmount, 'taxAmount'),
  };
}

function toExtraFields(
  value: unknown,
  requestedNames: readonly string[],
): BusinessPartnerPortalInvoiceOcrExtraField[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw invalid(`${MISMATCH}: extraFields must be a list.`);
  }

  const extraFields: BusinessPartnerPortalInvoiceOcrExtraField[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.name !== 'string') {
      throw invalid(`${MISMATCH}: an extra field needs a text name.`);
    }

    const fieldValue = readText(entry.value, entry.name);
    const hasContent = fieldValue !== null && fieldValue.trim().length > 0;

    if (hasContent && requestedNames.includes(entry.name)) {
      extraFields.push({ name: entry.name, value: fieldValue });
    }
  }

  return extraFields;
}

// A value the model left out counts as not read; a value of another type is a broken answer.
function readText(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;

  throw invalid(`${MISMATCH}: "${field}" must be text or null.`);
}

function readNumber(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  throw invalid(`${MISMATCH}: "${field}" must be a number or null.`);
}

function invalid(message: string): BusinessPartnerPortalInvoiceOcrUnrecoverableError {
  return new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
    BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE.ANSWER_INVALID,
    message,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
