import type {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
} from '@api/graphql.js';
import type {
  BusinessPartnerPortalDoubtReason,
  BusinessPartnerPortalExtractedDoubt,
} from '../extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoRecordedRuns } from '../extraction-step-two/business-partner-portal-extraction-step-two-values.types.js';
import type {
  BusinessPartnerPortalInvoiceOcrExtraField,
  BusinessPartnerPortalInvoiceOcrReading,
  BusinessPartnerPortalInvoiceOcrResult,
} from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalLineTaxAmount } from '../purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.js';
import type { BusinessPartnerPortalDeducedBreakdownTaxRate } from './business-partner-portal-deduce-breakdown-tax-rate.function.js';
import { businessPartnerPortalLineAmountColumns } from './business-partner-portal-line-amount-columns.function.js';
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

// The fields the extraction writes into the header: the generated create input also carries
// optional keys it never sets, so a written field that is not listed fails the excess-property
// check. The header has no discount: a global discount or commission is a negative line.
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
type MappedPositionTax = MappedPositions[number]['taxes'][number];
type MappedTaxBreakdown = MappedTaxBreakdowns[number];

/** Which pipeline step a model reading belongs to. */
export type BusinessPartnerPortalExtractionReadingStep = 'STEP_ONE' | 'STEP_TWO';

/**
 * One reading of a model: which step, what read it and the fields it replaced (always empty for
 * step 1). A reading stored before the agent manager names a prompt version instead of an agent.
 */
export type BusinessPartnerPortalExtractionReading = {
  step: BusinessPartnerPortalExtractionReadingStep;
  replacedFields: string[];
} & (BusinessPartnerPortalInvoiceOcrReading | { model: string; promptVersion: string });

/**
 * What the pipeline stored in `purchase-invoice-header.extractedData`, in Aurora field names, with
 * no confidence of any kind. `doubt.review` stays null until step 2 reviews a doubtful invoice.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-068
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 */
export interface BusinessPartnerPortalPurchaseInvoiceExtractedData {
  header: WrittenHeaderFields;
  positions: { position: MappedPosition; taxes: MappedPositionTax[] }[];
  taxBreakdowns: MappedTaxBreakdown[];
  /**
   * The OCR extra fields as read. A snapshot written before this key existed has none, and reads as
   * having no step 1 value for any custom field.
   */
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  doubt: BusinessPartnerPortalExtractedDoubt;
  readings: BusinessPartnerPortalExtractionReading[];
  /** The requests the successful step 2 runs made; absent until one ran. */
  stepTwo?: BusinessPartnerPortalExtractionStepTwoRecordedRuns;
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

export const businessPartnerPortalCutTo = (
  value: string | null | undefined,
  maxLength: number,
): string | null => (value == null ? null : value.slice(0, maxLength));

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
 * lines add up to the read total instead of the read subtotal. A converted line without discount
 * stores its net amount in `positionTotal` and `subtotal`, with `unitPrice` = net amount / quantity;
 * a converted line with a discount scales the printed gross by the conversion factor, so
 * `subtotal` - `discountAmount` = `positionTotal` (BR-BPP-SUPPLIER-DOCUMENT-041,
 * `businessPartnerPortalReconcileInvoiceLineAmounts`); a line left as read (exempt, net invoice or
 * no match) keeps the printed values. The snapshot carries the same values and the conversion is
 * returned so the caller can trace it. `totalAmountTolerance` is the largest
 * difference that still counts as equal when the sums are compared. The OCR result is not touched.
 *
 * `taxRateDeduction` (`businessPartnerPortalDeduceBreakdownTaxRate`) completes the single breakdown
 * row the OCR read without percentage and base: base = the read subtotal, percentage = the deduced
 * one, the read tax amount unchanged. When the lines were tax inclusive it also gives every line
 * without percentage a tax with the deduced percentage; the amounts were already converted, so the
 * deduced rate never changes them. Without a deduction nothing of this applies.
 *
 * Every line tax with a percentage also stores its amount: `positionTotal` x percentage / 100,
 * at 4 decimals (`businessPartnerPortalLineTaxAmount`, the review derivation formula), in the rows
 * and in the snapshot. A breakdown row left with neither percentage nor tax amount (after the
 * deduction) is not stored in the rows nor in the snapshot (BR-BPP-SUPPLIER-DOCUMENT-042); the raw
 * OCR keeps it.
 *
 * A global discount or commission is just one more line, with a negative amount and its own tax:
 * it gets no special treatment, and the header carries no discount. The header also carries
 * `hasManualTaxAmounts: true` (the breakdown stores the amounts the OCR read) and `extractedData`,
 * the snapshot `{ header, positions, taxBreakdowns, extraFields, doubt, readings }` of these same
 * mapped values: `doubt.reasons` are the ones the extraction found (`context.doubtReasons`) and
 * `readings` starts with the step 1 reading (model and prompt version). The snapshot is written
 * once, with the invoice, and never synchronized with the review edits; its `header` excludes the
 * flag and the snapshot itself. It carries no confidence. A position stores the discount printed
 * on its line in `discountAmount` / `discountPercent`, with `unitPrice` and `subtotal` before it.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-033
 * @rule BR-BPP-SUPPLIER-DOCUMENT-016
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-018
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-068
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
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
    /** Why the extraction found the invoice doubtful; stored in `extractedData.doubt.reasons`. */
    doubtReasons?: readonly BusinessPartnerPortalDoubtReason[];
  },
): BusinessPartnerPortalMappedPurchaseInvoice {
  const { header } = result;
  const encryptedFieldKeys = context.encryptedFieldKeys ?? [];
  const address = header.supplierAddress;

  const headerFields: WrittenHeaderFields = {
    supplierLegalName: header.supplierName,
    supplierTin: header.supplierTaxId,
    supplierAddressLine1: businessPartnerPortalCutTo(
      address?.addressLine1,
      ADDRESS_LINE_MAX_LENGTH,
    ),
    supplierAddressLine2: businessPartnerPortalCutTo(
      address?.addressLine2,
      ADDRESS_LINE_MAX_LENGTH,
    ),
    supplierCity: businessPartnerPortalCutTo(address?.city, CITY_MAX_LENGTH),
    supplierPostalCode: businessPartnerPortalCutTo(address?.postalCode, POSTAL_CODE_MAX_LENGTH),
    supplierProvince: businessPartnerPortalCutTo(address?.province, PROVINCE_MAX_LENGTH),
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
    printedTaxes: result.taxes,
  });

  const deduction = context.taxRateDeduction ?? null;
  const deducedLineRate = reconciliation.reading === 'TAX_INCLUSIVE' ? deduction?.percentage : null;

  const snapshotPositions: BusinessPartnerPortalPurchaseInvoiceExtractedData['positions'] = [];

  const positions: MappedPositions = result.lines.map((line, index) => {
    const isConverted = reconciliation.converted[index];
    const columns = businessPartnerPortalLineAmountColumns({
      line,
      amount: reconciliation.amounts[index] ?? null,
      isConverted,
    });

    const row: MappedPositions[number] = {
      position: {
        positionNumber: index + 1,
        description: (line.description ?? '').slice(0, POSITION_DESCRIPTION_MAX_LENGTH),
        quantity: columns.quantity,
        unitPrice: columns.unitPrice,
        discountPercent: columns.discountPercent,
        discountAmount: columns.discountAmount,
        subtotal: columns.subtotal,
        positionTotal: columns.positionTotal,
      },
      taxes: [],
    };

    const linePercentage = line.taxRate ?? deducedLineRate ?? null;
    if (linePercentage !== null) {
      row.taxes = [
        {
          percentage: linePercentage,
          amount: businessPartnerPortalLineTaxAmount(columns.positionTotal, linePercentage),
        },
      ];
    }

    snapshotPositions.push({ position: row.position, taxes: row.taxes });

    return row;
  });

  const taxBreakdowns: MappedTaxBreakdowns = result.taxes
    .map((tax) => ({
      percentage: deduction ? deduction.percentage : tax.rate,
      base: deduction ? deduction.subtotal : tax.taxableAmount,
      amount: tax.taxAmount,
    }))
    .filter((breakdown) => breakdown.percentage !== null || breakdown.amount !== null);

  return {
    header: {
      ...headerFields,
      hasManualTaxAmounts: true,
      extractedData: {
        header: { ...headerFields },
        positions: snapshotPositions,
        taxBreakdowns: taxBreakdowns.map((breakdown) => ({ ...breakdown })),
        extraFields: result.extraFields
          .filter((extraField) => !encryptedFieldKeys.includes(extraField.name))
          .map((extraField) => ({ ...extraField })),
        doubt: { reasons: [...(context.doubtReasons ?? [])], review: null },
        readings: [
          {
            step: 'STEP_ONE',
            ...result.reading,
            replacedFields: [],
          },
        ],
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
