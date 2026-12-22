import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS,
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_TAX_KIND,
  BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES,
  type BusinessPartnerPortalInvoiceOcrAddress,
  type BusinessPartnerPortalInvoiceOcrResult,
  type BusinessPartnerPortalInvoiceOcrTaxKind,
  businessPartnerPortalCutTo,
  businessPartnerPortalIsCalendarDay,
  businessPartnerPortalToCurrencyCode,
} from '@app/business-partner-portal/shared/index.js';

// The columns these texts end up in (the same limits step 2 enforces on its answers).
const COLUMN = BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS.HEADER;

const MISMATCH = 'The Anthropic answer does not match the expected shape';

type StepOneMapped = Omit<BusinessPartnerPortalInvoiceOcrResult, 'reading'>;

/**
 * Narrows the text the model returned in step 1 to the OCR port's result (without its `reading`).
 * The text crosses the trust boundary, so every level is checked with a type guard and nothing is
 * cast (HR-ACL-002). Nulls stay null, a negative line stays a line, an extra field the model did
 * not find is dropped, and the parsed answer is the raw response.
 * Each line the model returns stands for `printedCount` identical printed lines: it is expanded
 * here, so positions, the lines-vs-subtotal check and step 2 see one line per printed line
 * (BR-BPP-SUPPLIER-DOCUMENT-036). An answer that expands to more than 2000 lines is rejected.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 * @rule BR-BPP-SUPPLIER-DOCUMENT-036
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
      supplierTaxId: readColumnText(header, 'supplierTaxId', COLUMN.supplierTin),
      supplierName: readColumnText(header, 'supplierName', COLUMN.supplierLegalName),
      supplierAddress: toAddress(header.supplierAddress),
      customerTaxId: readColumnText(header, 'customerTaxId', COLUMN.legalEntityTin),
      invoiceNumber: readColumnText(header, 'invoiceNumber', COLUMN.supplierInvoiceNumber),
      invoiceDate: readDate(header, 'invoiceDate'),
      dueDate: readDate(header, 'dueDate'),
      paymentTerms: readText(header, 'paymentTerms'),
      currencyCode: readCurrency(header, 'currencyCode'),
      subtotal: readNumber(header, 'subtotal'),
      totalTax: readNumber(header, 'totalTax'),
      total: readNumber(header, 'total'),
    },
    lines: expandPrintedLines(lines),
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

/**
 * Reads every entry and checks the expanded total BEFORE allocating, so a huge printedCount never
 * reaches Array.from. The discount of a line is 0 when the model gives none.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 */
function expandPrintedLines(lines: unknown[]) {
  const groups = lines.map((line) => {
    const entry = asEntry(line, 'a line');

    return {
      count: readPrintedCount(entry),
      mapped: {
        description: readText(entry, 'description'),
        quantity: readNumber(entry, 'quantity'),
        unitPrice: readNumber(entry, 'unitPrice'),
        discountAmount: readNumber(entry, 'discountAmount') ?? 0,
        discountPercent: readNumber(entry, 'discountPercent') ?? 0,
        amount: readNumber(entry, 'amount'),
        taxRate: readNumber(entry, 'taxRate'),
      },
    };
  });

  const total = groups.reduce((sum, { count }) => sum + count, 0);
  if (total > BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES) {
    throw mismatch(
      `the lines expand to ${total}, more than ${BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES}`,
    );
  }

  return groups.flatMap(({ count, mapped }) =>
    Array.from({ length: count }, () => ({ ...mapped })),
  );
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

// The schema asks for "" when the document does not show a text (no union types left for it).
function readText(entry: Record<string, unknown>, key: string): string | null {
  const value = entry[key];
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string') {
    throw mismatch(`"${key}" must be text or null`);
  }

  return value;
}

// A text longer than its column would fail the whole header insert on every retry: it is cut here.
function readColumnText(
  entry: Record<string, unknown>,
  key: string,
  { maxLength }: { maxLength: number },
): string | null {
  return businessPartnerPortalCutTo(readText(entry, key), maxLength);
}

// Anything but a real `YYYY-MM-DD` day is not a date: it would fail the insert, so it is read as none.
function readDate(entry: Record<string, unknown>, key: string): string | null {
  const value = readText(entry, key);

  return value !== null && businessPartnerPortalIsCalendarDay(value) ? value : null;
}

function readCurrency(entry: Record<string, unknown>, key: string): string | null {
  const value = readText(entry, key);

  return value === null ? null : businessPartnerPortalToCurrencyCode(value);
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

// Absent, null or lower than 1 counts as one printed line; anything else must be a whole number.
function readPrintedCount(entry: Record<string, unknown>): number {
  const value = entry.printedCount;
  if (value === undefined || value === null) {
    return 1;
  }
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw mismatch('"printedCount" must be an integer or null');
  }

  return Math.max(value, 1);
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
