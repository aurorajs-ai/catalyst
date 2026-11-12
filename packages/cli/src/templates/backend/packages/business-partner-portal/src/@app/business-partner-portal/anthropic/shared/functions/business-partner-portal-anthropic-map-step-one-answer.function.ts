import {
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND,
  type BusinessPartnerPortalInvoiceOcrAddress,
  type BusinessPartnerPortalInvoiceOcrResult,
  type BusinessPartnerPortalInvoiceOcrTaxKind,
} from '@app/business-partner-portal/shared/index.js';

const MISMATCH = 'The Anthropic answer does not match the expected shape';

type StepOneMapped = Omit<BusinessPartnerPortalInvoiceOcrResult, 'reading'>;

/**
 * Narrows the text the model returned in step 1 to the OCR port's result (without its `reading`).
 * The text crosses the trust boundary, so every level is checked with a type guard and nothing is
 * cast (HR-ACL-001). Nulls stay null, a negative line stays a line, an extra field the model did
 * not find is dropped, and the parsed answer is the raw response.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-029
 */
export function businessPartnerPortalAnthropicMapStepOneAnswer(text: string): StepOneMapped {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('The Anthropic answer is not valid JSON.');
  }

  if (!isRecord(json)) {
    throw mismatch('the answer must be an object');
  }

  const { classification, header, lines, taxes, extraFields } = json;

  if (!isRecord(classification) || !isRecord(header)) {
    throw mismatch('classification and header must be objects');
  }
  if (!Array.isArray(lines) || !Array.isArray(taxes) || !Array.isArray(extraFields)) {
    throw mismatch('lines, taxes and extraFields must be lists');
  }

  return {
    classification: {
      isInvoice: readBoolean(classification, 'isInvoice'),
      needsReview: readBoolean(classification, 'needsReview'),
      reviewReason: readText(classification, 'reviewReason'),
    },
    header: {
      supplierTaxId: readText(header, 'supplierTaxId'),
      supplierName: readText(header, 'supplierName'),
      supplierAddress: toAddress(header.supplierAddress),
      customerTaxId: readText(header, 'customerTaxId'),
      invoiceNumber: readText(header, 'invoiceNumber'),
      invoiceDate: readText(header, 'invoiceDate'),
      dueDate: readText(header, 'dueDate'),
      paymentTerms: readText(header, 'paymentTerms'),
      currencyCode: readText(header, 'currencyCode'),
      subtotal: readNumber(header, 'subtotal'),
      totalTax: readNumber(header, 'totalTax'),
      total: readNumber(header, 'total'),
    },
    lines: lines.map((line) => {
      const entry = asEntry(line, 'a line');

      return {
        description: readText(entry, 'description'),
        quantity: readNumber(entry, 'quantity'),
        unitPrice: readNumber(entry, 'unitPrice'),
        amount: readNumber(entry, 'amount'),
        taxRate: readNumber(entry, 'taxRate'),
      };
    }),
    taxes: taxes.map((tax) => {
      const entry = asEntry(tax, 'a tax row');

      return {
        kind: readTaxKind(entry),
        rate: readNumber(entry, 'rate'),
        taxableAmount: readNumber(entry, 'taxableAmount'),
        taxAmount: readNumber(entry, 'taxAmount'),
      };
    }),
    extraFields: extraFields.flatMap((extraField) => {
      const entry = asEntry(extraField, 'an extra field');
      if (typeof entry.name !== 'string') {
        throw mismatch('an extra field needs a text name');
      }
      const value = readText(entry, 'value');

      return value === null ? [] : [{ name: entry.name, value }];
    }),
    rawResponse: json,
  };
}

function toAddress(value: unknown): BusinessPartnerPortalInvoiceOcrAddress | null {
  if (value === null || value === undefined) {
    return null;
  }
  const entry = asEntry(value, 'the supplier address');
  const address: BusinessPartnerPortalInvoiceOcrAddress = {
    addressLine1: readText(entry, 'addressLine1'),
    addressLine2: readText(entry, 'addressLine2'),
    city: readText(entry, 'city'),
    postalCode: readText(entry, 'postalCode'),
    province: readText(entry, 'province'),
    country: readText(entry, 'country'),
  };

  return Object.values(address).every((part) => part === null) ? null : address;
}

function readTaxKind(entry: Record<string, unknown>): BusinessPartnerPortalInvoiceOcrTaxKind {
  const { kind } = entry;
  const known = Object.values(BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND).find(
    (candidate) => candidate === kind,
  );
  if (known === undefined) {
    throw mismatch('"kind" of a tax row must be TAX, WITHHOLDING or EQUIVALENCE_SURCHARGE');
  }

  return known;
}

function readBoolean(entry: Record<string, unknown>, key: string): boolean {
  const value = entry[key];
  if (typeof value !== 'boolean') {
    throw mismatch(`"${key}" must be a boolean`);
  }

  return value;
}

function readText(entry: Record<string, unknown>, key: string): string | null {
  const value = entry[key];
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw mismatch(`"${key}" must be text or null`);
  }

  return value;
}

function readNumber(entry: Record<string, unknown>, key: string): number | null {
  const value = entry[key];
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw mismatch(`"${key}" must be a number or null`);
  }

  return value;
}

function asEntry(value: unknown, what: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw mismatch(`${what} must be an object`);
  }

  return value;
}

function mismatch(detail: string): Error {
  return new Error(`${MISMATCH}: ${detail}.`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
