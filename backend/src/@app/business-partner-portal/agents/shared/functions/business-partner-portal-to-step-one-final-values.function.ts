import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import type { ToolsAgentValues } from '@bridges/tools/agent/index.js';

import type { BusinessPartnerPortalInvoiceStepOneAgentOutput } from '../../invoice-step-one.agent.js';
import {
  businessPartnerPortalHasReadLines,
  businessPartnerPortalIsSameValue as isSame,
  type BusinessPartnerPortalAcceptedInvoice,
} from './business-partner-portal-final-values.function.js';

type Output = BusinessPartnerPortalInvoiceStepOneAgentOutput;
type Line = Output['lines'][number];
type Stored = Readonly<Record<string, unknown>>;

export interface BusinessPartnerPortalStepOneFinalValuesInput {
  /** The answer of the run, as `supplier-document.ocrData` keeps it. */
  answer: Output;
  /** What the code made of that answer. Step 2 writes what it replaces in here too. */
  snapshot: BusinessPartnerPortalPurchaseInvoiceExtractedData;
  invoice: BusinessPartnerPortalAcceptedInvoice;
}

// Output field, invoice column, and whether a review save derives the column instead of taking it
// from a person. The supplier and customer fields are not here: the master data writes over them.
const HEADER_FIELDS = [
  ['invoiceNumber', 'supplierInvoiceNumber', false],
  ['invoiceDate', 'invoiceDate', false],
  ['dueDate', 'dueDate', false],
  ['currencyCode', 'currencyCode', false],
  ['subtotal', 'subtotal', true],
  ['totalTax', 'taxAmount', true],
  ['total', 'totalAmount', true],
] as const;

const LINE_FIELDS = [
  ['description', 'description', false],
  ['quantity', 'quantity', false],
  ['unitPrice', 'unitPrice', false],
  ['discountAmount', 'discountAmount', true],
  ['discountPercent', 'discountPercent', true],
  ['amount', 'positionTotal', true],
] as const;

/** No value: the field is not compared. */
const NOT_SENT = Symbol('NOT_SENT');

/**
 * The values of an approved invoice in the shape of `invoice-step-one`, only where they match the
 * answer with certainty. A value is sent when the snapshot still says what the answer said (no cut,
 * no normalisation, no conversion, no step 2 replacement): then any difference is a person's. A value
 * that a save derives is sent only while it is still the read one.
 */
export function businessPartnerPortalToStepOneFinalValues({
  answer,
  snapshot,
  invoice,
}: BusinessPartnerPortalStepOneFinalValuesInput): ToolsAgentValues<Output> {
  const read = snapshot.header as unknown as Stored;

  const header = Object.fromEntries(
    HEADER_FIELDS.flatMap(([field, column, isDerived]) => {
      const answered = answer.header[field];
      const isAsAnswered =
        field === 'currencyCode'
          ? isSame(String(answered).toUpperCase(), read[column] ?? '')
          : isSame(answered, read[column]);
      if (!isAsAnswered) return [];
      const value = accepted(answered, read[column], invoice.header[column], isDerived);

      return value === NOT_SENT ? [] : [[field, value]];
    }),
  );
  const lines = toLines(answer, snapshot, invoice);
  const taxes = isSameTaxSummary(answer, snapshot, invoice) ? answer.taxes : null;

  return {
    // An approved invoice is an invoice.
    classification: { isInvoice: true },
    header,
    ...(lines && { lines }),
    ...(taxes && { taxes }),
  } as ToolsAgentValues<Output>;
}

function accepted(answered: unknown, read: unknown, stored: unknown, isDerived: boolean) {
  if (isSame(stored, read)) return answered;
  if (isDerived) return NOT_SENT;
  // A text the person emptied is what the model answers as not found.
  if (typeof answered === 'string') return stored ?? '';

  return stored === null || stored === undefined ? null : Number(stored);
}

/** One entry per answered line: the positions of a `printedCount` go back together. */
function toLines(
  answer: Output,
  snapshot: BusinessPartnerPortalStepOneFinalValuesInput['snapshot'],
  invoice: BusinessPartnerPortalAcceptedInvoice,
) {
  const read = snapshot.positions as unknown as { position: Stored; taxes: Stored[] }[];
  const counts = answer.lines.map((line) => Math.max(line.printedCount, 1));
  if (
    counts.reduce((sum, count) => sum + count, 0) !== read.length ||
    !businessPartnerPortalHasReadLines(read, invoice)
  ) {
    return null;
  }

  let first = 0;

  return answer.lines.map((line, index) => {
    const copies = Array.from({ length: counts[index]! }, (_copy, offset) =>
      lineValues(line, read[first + offset]!, invoice.positions[first + offset]!),
    );
    first += counts[index]!;
    // Identical printed lines that no longer agree cannot be said with one entry.
    const agreed = Object.entries(copies[0]!).filter(([field, value]) =>
      copies.every((copy) => field in copy && isSame(copy[field], value)),
    );

    return { ...Object.fromEntries(agreed), printedCount: line.printedCount };
  });
}

function lineValues(
  line: Line,
  read: { position: Stored; taxes: Stored[] },
  stored: BusinessPartnerPortalAcceptedInvoice['positions'][number],
): Record<string, unknown> {
  const values = Object.fromEntries(
    LINE_FIELDS.flatMap(([field, column, isDerived]) => {
      if (!isSame(line[field], read.position[column])) return [];
      const value = accepted(line[field], read.position[column], stored[column], isDerived);

      return value === NOT_SENT ? [] : [[field, value]];
    }),
  );
  const readRate = read.taxes[0]?.percentage ?? null;
  const taxes = stored.taxes ?? [];

  // A line with more taxes than the one read has no single rate.
  if (isSame(line.taxRate, readRate) && taxes.length <= 1) {
    const rate = taxes[0]?.percentage ?? null;
    values.taxRate = rate === null ? null : Number(rate);
  }

  return values;
}

// A save builds the breakdown rows again from the lines, so they are compared only while untouched.
function isSameTaxSummary(
  { taxes }: Output,
  snapshot: BusinessPartnerPortalStepOneFinalValuesInput['snapshot'],
  { taxBreakdowns = [] }: BusinessPartnerPortalAcceptedInvoice,
): boolean {
  const read = snapshot.taxBreakdowns as unknown as Stored[];

  return (
    taxes.length === read.length &&
    taxBreakdowns.length === read.length &&
    taxes.every((tax, index) =>
      (
        [
          [tax.rate, 'percentage'],
          [tax.taxableAmount, 'base'],
          [tax.taxAmount, 'amount'],
        ] as const
      ).every(
        ([answered, column]) =>
          isSame(answered, read[index]![column]) &&
          isSame(taxBreakdowns[index]![column] ?? null, numberOrNull(read[index]![column])),
      ),
    )
  );
}

function numberOrNull(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}
