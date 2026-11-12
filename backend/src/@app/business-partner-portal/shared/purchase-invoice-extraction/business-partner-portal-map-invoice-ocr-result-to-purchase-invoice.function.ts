import type {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
} from '@api/graphql.js';
import type {
  BusinessPartnerPortalInvoiceOcrExtraField,
  BusinessPartnerPortalInvoiceOcrResult,
} from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalRoundAmount } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import type { BusinessPartnerPortalDeducedBreakdownTaxRate } from './business-partner-portal-deduce-breakdown-tax-rate.function.js';
import type { BusinessPartnerPortalExtractionDoubtReason } from './business-partner-portal-extraction-doubt.types.js';
import { businessPartnerPortalReconcileInvoiceLineAmounts } from './business-partner-portal-reconcile-invoice-line-amounts.function.js';

// Column length of purchase-invoice-position.description.
const POSITION_DESCRIPTION_MAX_LENGTH = 510;

/** A row to insert: the generated id and the foreign keys are assigned by the writer. */
type WithoutGeneratedKeys<T, TKey extends keyof T> = Omit<T, 'id' | TKey>;

type MappedHeaderFields = Omit<
  WithoutGeneratedKeys<BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput, never>,
  'hasManualTaxAmounts'
>;
type MappedPositions = {
  position: WithoutGeneratedKeys<
    BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
    'purchaseInvoiceHeaderId'
  >;
  taxes: WithoutGeneratedKeys<
    BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
    'purchaseInvoicePositionId'
  >[];
}[];
type MappedTaxBreakdowns = WithoutGeneratedKeys<
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
  'purchaseInvoiceHeaderId'
>[];

// The fields the extraction writes: the generated create inputs also carry optional keys it never
// sets, so the typed lists below make a written field that is not listed fail the excess-property
// check.
type WrittenHeaderKey =
  | 'supplierLegalName'
  | 'supplierTin'
  | 'supplierAddressLine1'
  | 'supplierAddressLine2'
  | 'supplierCity'
  | 'supplierPostalCode'
  | 'supplierProvince'
  | 'supplierCountryCode'
  | 'legalEntityTin'
  | 'supplierInvoiceNumber'
  | 'invoiceDate'
  | 'dueDate'
  | 'currencyCode'
  | 'subtotal'
  | 'taxAmount'
  | 'totalAmount'
  | 'paidAmount'
  | 'legalEntityId';
type WrittenHeaderFields = Required<Pick<MappedHeaderFields, WrittenHeaderKey>>;

type MappedPosition = MappedPositions[number]['position'];
type WrittenPositionKey =
  | 'positionNumber'
  | 'description'
  | 'quantity'
  | 'unitPrice'
  | 'discountPercent'
  | 'discountAmount'
  | 'subtotal'
  | 'positionTotal';
type WrittenPositionFields = Required<Pick<MappedPosition, WrittenPositionKey>>;

type MappedPositionTax = MappedPositions[number]['taxes'][number];
type WrittenPositionTaxFields = Required<Pick<MappedPositionTax, 'percentage'>>;

type MappedTaxBreakdown = MappedTaxBreakdowns[number];
type WrittenTaxBreakdownFields = Required<
  Pick<MappedTaxBreakdown, 'percentage' | 'base' | 'amount'>
>;

/**
 * What the pipeline stored in `purchase-invoice-header.extractedData`, in Aurora field names. It
 * carries no confidence. Step 2 adds `stepTwo` when a run succeeds (see the step 2 values types).
 */
export interface BusinessPartnerPortalPurchaseInvoiceExtractedData {
  header: MappedHeaderFields;
  positions: {
    position: MappedPosition;
    taxes: MappedPositionTax[];
  }[];
  taxBreakdowns: MappedTaxBreakdown[];
  /**
   * The extra fields step 1 returned, as read. A snapshot written before this key existed has none,
   * and reads as having no step 1 value for any custom field.
   */
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  /** The reasons of the doubt check; empty for an invoice that is not doubtful. */
  doubtReasons: BusinessPartnerPortalExtractionDoubtReason[];
}

/** What a tax-inclusive conversion of the line amounts changed: the data of its trace. */
export interface BusinessPartnerPortalLineAmountsConversion {
  subtotal: number;
  total: number;
  /** The tolerance the lines were compared with against the read totals. */
  tolerance: number;
  lines: { positionNumber: number; before: number | null; after: number | null }[];
}

export interface BusinessPartnerPortalMappedPurchaseInvoice {
  header: MappedHeaderFields & {
    hasManualTaxAmounts: true;
    extractedData: BusinessPartnerPortalPurchaseInvoiceExtractedData;
  };
  positions: MappedPositions;
  taxBreakdowns: MappedTaxBreakdowns;
  /** Set only when the printed line amounts were tax-inclusive and have been converted to net. */
  lineAmountsConversion: BusinessPartnerPortalLineAmountsConversion | null;
}

// Column lengths of purchase-invoice-header's supplier address fields.
const ADDRESS_LINE_MAX_LENGTH = 255;
const CITY_MAX_LENGTH = 128;
const POSTAL_CODE_MAX_LENGTH = 64;
const PROVINCE_MAX_LENGTH = 128;

const cutTo = (value: string | null | undefined, maxLength: number): string | null =>
  value == null ? null : value.slice(0, maxLength);

// Only an alpha-2 code is stored: the OCR returns the country as read, and a guessed code would be
// worse than none. Step 2 reads its country answer with the same rule.
export const businessPartnerPortalToCountryCode = (
  country: string | null | undefined,
): string | null =>
  country != null && /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : null;

/**
 * Maps what the OCR read into the rows of a purchase invoice (header, positions with their read
 * taxes, tax breakdown). It copies what the paper invoice says and nothing else: no tax is matched
 * against the fiscal catalogue, and the supplier, the fiscal position and the payment method stay
 * unset because the identification step resolves them afterwards. `invoiceNumber` (the internal
 * number) and `stateId` are not here: the database trigger and the state machine own them.
 *
 * The amounts of the lines are read as printed, except when they include the tax: some invoices
 * print each line with the tax included and the base and tax breakdown in the footer. Then the
 * lines add up to the read total instead of the read subtotal, and `positionTotal` (also in the
 * snapshot) stores the net amount (`businessPartnerPortalReconcileInvoiceLineAmounts`); the
 * conversion is returned so the caller can trace it. `totalAmountTolerance` is the largest
 * difference that still counts as equal when the sums are compared. The OCR result is not touched.
 *
 * `taxRateDeduction` (`businessPartnerPortalDeduceBreakdownTaxRate`) completes the single breakdown
 * row the OCR read without percentage and base: base = the read subtotal, percentage = the deduced
 * one, the read tax amount unchanged. When the lines were tax inclusive it also gives every line
 * without percentage a tax with the deduced percentage; the amounts were already converted, so the
 * deduced rate never changes them. Without a deduction nothing of this applies.
 *
 * The header also carries `hasManualTaxAmounts: true` (the breakdown stores the amounts the OCR
 * read) and `extractedData`, the snapshot `{ header, positions, taxBreakdowns, extraFields,
 * doubtReasons }` of these same mapped values, with no confidence. The snapshot is written once,
 * with the invoice, and never synchronized with the review edits; its `header` excludes the flag and
 * the snapshot itself. A global discount or commission is a line with a negative amount and its own
 * tax: the header has no discount.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-016
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-018
 */
export function businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
  result: BusinessPartnerPortalInvoiceOcrResult,
  context: {
    legalEntityId: string | null;
    totalAmountTolerance: number;
    taxRateDeduction?: BusinessPartnerPortalDeducedBreakdownTaxRate | null;
    /**
     * Keys of the ENCRYPTED header definitions. The snapshot is plaintext, so their extra fields
     * are not copied into it (the value store encrypts them when they are saved by key).
     */
    encryptedFieldKeys?: readonly string[];
    /** The reasons of the doubt check, stored in the snapshot. */
    doubtReasons?: readonly BusinessPartnerPortalExtractionDoubtReason[];
  },
): BusinessPartnerPortalMappedPurchaseInvoice {
  const { header } = result;
  const encryptedFieldKeys = context.encryptedFieldKeys ?? [];
  const address = header.supplierAddress;

  const headerFields: WrittenHeaderFields = {
    supplierLegalName: header.supplierName,
    supplierTin: header.supplierTaxId,
    supplierAddressLine1: cutTo(address?.addressLine1, ADDRESS_LINE_MAX_LENGTH),
    supplierAddressLine2: cutTo(address?.addressLine2, ADDRESS_LINE_MAX_LENGTH),
    supplierCity: cutTo(address?.city, CITY_MAX_LENGTH),
    supplierPostalCode: cutTo(address?.postalCode, POSTAL_CODE_MAX_LENGTH),
    supplierProvince: cutTo(address?.province, PROVINCE_MAX_LENGTH),
    supplierCountryCode: businessPartnerPortalToCountryCode(address?.country),
    legalEntityTin: header.customerTaxId,
    supplierInvoiceNumber: header.invoiceNumber,
    invoiceDate: header.invoiceDate,
    dueDate: header.dueDate,
    currencyCode: header.currencyCode,
    subtotal: header.subtotal ?? 0,
    taxAmount: header.totalTax ?? 0,
    totalAmount: header.total ?? 0,
    paidAmount: 0,
    legalEntityId: context.legalEntityId,
  };

  const reconciliation = businessPartnerPortalReconcileInvoiceLineAmounts({
    lines: result.lines,
    subtotal: header.subtotal,
    total: header.total,
    tolerance: context.totalAmountTolerance,
  });

  const deduction = context.taxRateDeduction ?? null;
  const deducedLineRate = reconciliation.reading === 'TAX_INCLUSIVE' ? deduction?.percentage : null;

  const snapshotPositions: BusinessPartnerPortalPurchaseInvoiceExtractedData['positions'] = [];

  const positions: MappedPositions = result.lines.map((line, index) => {
    const hasQuantityAndUnitPrice = line.quantity !== null && line.unitPrice !== null;

    const row: MappedPositions[number] = {
      position: {
        positionNumber: index + 1,
        description: (line.description ?? '').slice(0, POSITION_DESCRIPTION_MAX_LENGTH),
        quantity: line.quantity ?? 1,
        unitPrice: line.unitPrice ?? 0,
        discountPercent: 0,
        discountAmount: 0,
        // The column is quantity x unitPrice; the printed amount stands in when either is missing.
        subtotal: hasQuantityAndUnitPrice
          ? businessPartnerPortalRoundAmount(line.quantity! * line.unitPrice!)
          : (line.amount ?? 0),
        positionTotal: reconciliation.amounts[index] ?? 0,
      },
      taxes:
        line.taxRate !== null
          ? [{ percentage: line.taxRate }]
          : deducedLineRate != null
            ? [{ percentage: deducedLineRate }]
            : [],
    };

    snapshotPositions.push({
      position: row.position,
      taxes: row.taxes.map((positionTax) => ({ ...positionTax })),
    });

    return row;
  });

  const taxBreakdowns: MappedTaxBreakdowns = result.taxes.map((tax) => ({
    percentage: deduction ? deduction.percentage : tax.rate,
    base: deduction ? deduction.subtotal : tax.taxableAmount,
    amount: tax.taxAmount,
  }));

  const snapshotTaxBreakdowns = taxBreakdowns.map((breakdown) => ({ ...breakdown }));

  return {
    header: {
      ...headerFields,
      hasManualTaxAmounts: true,
      extractedData: {
        header: { ...headerFields },
        positions: snapshotPositions,
        taxBreakdowns: snapshotTaxBreakdowns,
        extraFields: result.extraFields
          .filter((extraField) => !encryptedFieldKeys.includes(extraField.name))
          .map((extraField) => ({ ...extraField })),
        doubtReasons: (context.doubtReasons ?? []).map((reason) => ({ ...reason })),
      },
    },
    positions,
    taxBreakdowns,
    lineAmountsConversion:
      reconciliation.reading === 'TAX_INCLUSIVE'
        ? {
            subtotal: header.subtotal!,
            total: header.total!,
            tolerance: context.totalAmountTolerance,
            lines: result.lines.map((line, index) => ({
              positionNumber: index + 1,
              before: line.amount,
              after: reconciliation.amounts[index],
            })),
          }
        : null,
  };
}
