import type {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
} from '@api/graphql.js';
import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalRoundAmount } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

// Column length of purchase-invoice-position.description.
const POSITION_DESCRIPTION_MAX_LENGTH = 510;

/** A row to insert: the generated id and the foreign keys are assigned by the writer. */
type WithoutGeneratedKeys<T, TKey extends keyof T> = Omit<T, 'id' | TKey>;

export interface BusinessPartnerPortalMappedPurchaseInvoice {
  header: WithoutGeneratedKeys<BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput, never>;
  positions: {
    position: WithoutGeneratedKeys<
      BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
      'purchaseInvoiceHeaderId'
    >;
    taxes: WithoutGeneratedKeys<
      BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
      'purchaseInvoicePositionId'
    >[];
  }[];
  taxBreakdowns: WithoutGeneratedKeys<
    BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
    'purchaseInvoiceHeaderId'
  >[];
}

// Column lengths of purchase-invoice-header's supplier address fields.
const ADDRESS_LINE_MAX_LENGTH = 255;
const CITY_MAX_LENGTH = 128;
const POSTAL_CODE_MAX_LENGTH = 64;
const PROVINCE_MAX_LENGTH = 128;

const cutTo = (value: string | null | undefined, maxLength: number): string | null =>
  value == null ? null : value.slice(0, maxLength);

// Only an alpha-2 code is stored: the OCR returns the country as read, and a guessed code would be
// worse than none.
const toCountryCode = (country: string | null | undefined): string | null =>
  country != null && /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : null;

/**
 * Maps what the OCR read into the rows of a purchase invoice (header, positions with their read
 * taxes, tax breakdown). It copies what the paper invoice says and nothing else: no tax is matched
 * against the fiscal catalogue, and the supplier, the fiscal position and the payment method stay
 * unset because the identification step resolves them afterwards. `invoiceNumber` (the internal
 * number) and `stateId` are not here: the database trigger and the state machine own them.
 */
export function businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
  result: BusinessPartnerPortalInvoiceOcrResult,
  context: { legalEntityId: string | null },
): BusinessPartnerPortalMappedPurchaseInvoice {
  const { header } = result;
  const address = header.supplierAddress;

  return {
    header: {
      supplierLegalName: header.supplierName,
      supplierTin: header.supplierTaxId,
      supplierAddressLine1: cutTo(address?.addressLine1, ADDRESS_LINE_MAX_LENGTH),
      supplierAddressLine2: cutTo(address?.addressLine2, ADDRESS_LINE_MAX_LENGTH),
      supplierCity: cutTo(address?.city, CITY_MAX_LENGTH),
      supplierPostalCode: cutTo(address?.postalCode, POSTAL_CODE_MAX_LENGTH),
      supplierProvince: cutTo(address?.province, PROVINCE_MAX_LENGTH),
      supplierCountryCode: toCountryCode(address?.country),
      legalEntityTin: header.customerTaxId,
      supplierInvoiceNumber: header.invoiceNumber,
      invoiceDate: header.invoiceDate,
      dueDate: header.dueDate,
      currencyCode: header.currencyCode,
      subtotal: header.subtotal ?? 0,
      taxAmount: header.totalTax ?? 0,
      totalAmount: header.total ?? 0,
      discountAmount: 0,
      paidAmount: 0,
      legalEntityId: context.legalEntityId,
    },
    positions: result.lines.map((line, index) => {
      const hasQuantityAndUnitPrice = line.quantity !== null && line.unitPrice !== null;

      return {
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
          positionTotal: line.amount ?? 0,
        },
        taxes: line.taxRate === null ? [] : [{ percentage: line.taxRate }],
      };
    }),
    taxBreakdowns: result.taxes.map((tax) => ({
      percentage: tax.rate,
      base: tax.taxableAmount,
      amount: tax.taxAmount,
    })),
  };
}
