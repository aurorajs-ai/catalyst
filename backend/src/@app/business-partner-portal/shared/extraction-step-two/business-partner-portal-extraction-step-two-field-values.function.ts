import { businessPartnerPortalToCountryCode } from '../purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE as VALUE_TYPE,
  type BusinessPartnerPortalExtractionStepTwoOption,
  type BusinessPartnerPortalExtractionStepTwoTextConstraint,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * The value type of every FIXED field the dictionary seeds (17 HEADER, 4 LINE). A fixed code that
 * is not here is read as `UNSUPPORTED`, so a field added to the seed without its type is traced
 * and never written.
 */
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES: Record<
  'HEADER' | 'LINE',
  Record<string, BusinessPartnerPortalExtractionStepTwoValueType>
> = {
  HEADER: {
    supplierLegalName: VALUE_TYPE.TEXT,
    supplierTin: VALUE_TYPE.TEXT,
    supplierAddressLine1: VALUE_TYPE.TEXT,
    supplierAddressLine2: VALUE_TYPE.TEXT,
    supplierCity: VALUE_TYPE.TEXT,
    supplierPostalCode: VALUE_TYPE.TEXT,
    supplierProvince: VALUE_TYPE.TEXT,
    supplierCountryCode: VALUE_TYPE.TEXT,
    legalEntityTin: VALUE_TYPE.TEXT,
    supplierInvoiceNumber: VALUE_TYPE.TEXT,
    originalSupplierInvoiceNumber: VALUE_TYPE.TEXT,
    invoiceDate: VALUE_TYPE.DATE,
    dueDate: VALUE_TYPE.DATE,
    currencyCode: VALUE_TYPE.TEXT,
    subtotal: VALUE_TYPE.NUMBER,
    taxAmount: VALUE_TYPE.NUMBER,
    totalAmount: VALUE_TYPE.NUMBER,
  },
  LINE: {
    description: VALUE_TYPE.TEXT,
    quantity: VALUE_TYPE.NUMBER,
    unitPrice: VALUE_TYPE.NUMBER,
    positionTotal: VALUE_TYPE.NUMBER,
  },
};

export const businessPartnerPortalToCurrencyCode = (text: string): string | null =>
  /^[A-Za-z]{3}$/.test(text) ? text.toUpperCase() : null;

/**
 * The column limits of the fixed TEXT fields (purchase-invoice-header and position field schemas).
 * Step 1 cuts an over-long address text; step 2 does not guess: an answer the column cannot hold is
 * not written, because it would fail the whole header update on every retry. The country uses the
 * rule of step 1 (alpha-2 or nothing); the currency is the same shape with three letters.
 */
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS: Record<
  'HEADER' | 'LINE',
  Record<string, BusinessPartnerPortalExtractionStepTwoTextConstraint>
> = {
  HEADER: {
    supplierLegalName: { maxLength: 255 },
    supplierTin: { maxLength: 64 },
    supplierAddressLine1: { maxLength: 255 },
    supplierAddressLine2: { maxLength: 255 },
    supplierCity: { maxLength: 128 },
    supplierPostalCode: { maxLength: 64 },
    supplierProvince: { maxLength: 128 },
    supplierCountryCode: { maxLength: 2, normalize: businessPartnerPortalToCountryCode },
    legalEntityTin: { maxLength: 64 },
    supplierInvoiceNumber: { maxLength: 64 },
    originalSupplierInvoiceNumber: { maxLength: 64 },
    currencyCode: { maxLength: 3, normalize: businessPartnerPortalToCurrencyCode },
  },
  LINE: {
    description: { maxLength: 510 },
  },
};

export type BusinessPartnerPortalExtractionStepTwoComparable = string | number | boolean | null;

export type BusinessPartnerPortalExtractionStepTwoConversion =
  { isConverted: true; value: string | number | boolean } | { isConverted: false };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

/** Missing means null, a blank text or an empty list: what a person would call "no value". */
export function businessPartnerPortalIsEmptyExtractionValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim().length === 0;
  }
  return Array.isArray(value) && value.length === 0;
}

/**
 * The form two values take to be compared: empty is null, numbers compare numerically, dates as
 * `YYYY-MM-DD` and texts trimmed but case-sensitive (the strictness of the rules engine `EQUALS`).
 */
export function businessPartnerPortalToComparableExtractionValue(
  value: unknown,
  type: BusinessPartnerPortalExtractionStepTwoValueType,
): BusinessPartnerPortalExtractionStepTwoComparable {
  if (businessPartnerPortalIsEmptyExtractionValue(value)) {
    return null;
  }

  if (type === VALUE_TYPE.NUMBER) {
    const asNumber = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(asNumber) ? asNumber : String(value).trim();
  }

  if (type === VALUE_TYPE.DATE) {
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    const text = String(value).trim();
    return ISO_DAY.test(text.slice(0, 10)) ? text.slice(0, 10) : text;
  }

  if (type === VALUE_TYPE.BOOLEAN) {
    if (typeof value === 'boolean') {
      return value;
    }
    const text = String(value).trim().toLowerCase();
    return text === 'true' ? true : text === 'false' ? false : text;
  }

  return typeof value === 'string' ? value.trim() : JSON.stringify(value);
}

/** Reads the text the model answered as a value of the field type; `isConverted: false` when it cannot. */
export function businessPartnerPortalConvertExtractionAnswer(
  text: string,
  type: BusinessPartnerPortalExtractionStepTwoValueType,
  textConstraint?: BusinessPartnerPortalExtractionStepTwoTextConstraint,
): BusinessPartnerPortalExtractionStepTwoConversion {
  const trimmed = text.trim();

  if (type === VALUE_TYPE.TEXT) {
    const normalized = textConstraint?.normalize ? textConstraint.normalize(trimmed) : trimmed;

    return normalized !== null && normalized.length <= (textConstraint?.maxLength ?? Infinity)
      ? { isConverted: true, value: normalized }
      : { isConverted: false };
  }

  if (type === VALUE_TYPE.NUMBER && PLAIN_NUMBER.test(trimmed)) {
    return { isConverted: true, value: Number(trimmed) };
  }

  if (type === VALUE_TYPE.DATE && businessPartnerPortalIsCalendarDay(trimmed)) {
    return { isConverted: true, value: trimmed };
  }

  if (type === VALUE_TYPE.BOOLEAN && /^(true|false)$/i.test(trimmed)) {
    return { isConverted: true, value: trimmed.toLowerCase() === 'true' };
  }

  return { isConverted: false };
}

/**
 * The comparable form of a SELECT or MULTISELECT value, in CODE space: the value store keeps option
 * ids, step 1 read free text, and the model answers with codes, so all three meet as codes. A
 * MULTISELECT compares as a set (sorted, no duplicates); a text from step 1 is split on commas.
 */
export function businessPartnerPortalToComparableOptionValue(
  value: unknown,
  type: BusinessPartnerPortalExtractionStepTwoValueType,
  options: readonly BusinessPartnerPortalExtractionStepTwoOption[],
): BusinessPartnerPortalExtractionStepTwoComparable {
  if (businessPartnerPortalIsEmptyExtractionValue(value)) {
    return null;
  }

  const codeOf = (item: unknown): string => {
    const text = String(item).trim();
    return options.find((option) => option.id === text)?.code ?? text;
  };

  if (type === VALUE_TYPE.SELECT) {
    return codeOf(value);
  }

  const items = Array.isArray(value) ? value.map(codeOf) : String(value).split(',').map(codeOf);
  const codes = [...new Set(items.filter((code) => code.length > 0))].sort();

  return codes.length === 0 ? null : JSON.stringify(codes);
}

export type BusinessPartnerPortalExtractionStepTwoOptionAnswer =
  | {
      isResolved: true;
      options: BusinessPartnerPortalExtractionStepTwoOption[];
      discarded: string[];
    }
  | { isResolved: false; discarded: string[] };

/**
 * Reads an answer as active options. A SELECT needs ONE text equal to an active code. A MULTISELECT
 * keeps every code that matches an active option (once, in the answered order), discards the rest
 * and resolves when at least one is kept; a single text counts as a list of one.
 */
export function businessPartnerPortalResolveOptionAnswer(
  answer: string | string[],
  type: BusinessPartnerPortalExtractionStepTwoValueType,
  options: readonly BusinessPartnerPortalExtractionStepTwoOption[],
): BusinessPartnerPortalExtractionStepTwoOptionAnswer {
  if (type === VALUE_TYPE.SELECT) {
    const match =
      typeof answer === 'string'
        ? options.find((option) => option.code === answer.trim())
        : undefined;
    return match
      ? { isResolved: true, options: [match], discarded: [] }
      : { isResolved: false, discarded: [] };
  }

  const items = (Array.isArray(answer) ? answer : [answer])
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  const kept: BusinessPartnerPortalExtractionStepTwoOption[] = [];
  const discarded: string[] = [];

  for (const item of items) {
    const match = options.find((option) => option.code === item);
    if (match && !kept.includes(match)) {
      kept.push(match);
    } else if (!match && !discarded.includes(item)) {
      discarded.push(item);
    }
  }

  return kept.length > 0
    ? { isResolved: true, options: kept, discarded }
    : { isResolved: false, discarded };
}

export function businessPartnerPortalIsCalendarDay(text: string): boolean {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!parts) {
    return false;
  }

  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}
