import type { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceReviewContext } from '../services/business-partner-portal-purchase-invoice-review-context.service.js';
import type { BusinessPartnerPortalDerivePurchaseInvoiceReviewInput } from './business-partner-portal-derive-purchase-invoice-review.function.js';

/** What the screen edited: the part of the preview and save payloads the derivation reads. */
export interface BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource {
  payload: {
    hasManualTaxAmounts: boolean;
    /** Omitted keeps the stored one (the edit delta ignores an absent key); null clears it. */
    fiscalPositionId?: string | null;
    positions: {
      id: string;
      positionTotal: number;
      taxes: { id: string; taxId?: string | null }[];
    }[];
    taxBreakdownAmounts: { key: string; amount: number }[];
  };
  context: Pick<
    BusinessPartnerPortalPurchaseInvoiceReviewContext,
    | 'readTotalAmount'
    | 'legalEntity'
    | 'supplier'
    | 'catalog'
    | 'stored'
    | 'readBreakdowns'
    | 'supplierTin'
    | 'customerTin'
    | 'doubt'
  > & { invoice: Pick<BusinessPartnerPortalPurchaseInvoiceHeader, 'fiscalPositionId'> };
}

/**
 * The one place that turns an edited payload plus the read context into the input of the review
 * derivation, so the preview and the save derive from the same arguments and a previewed invoice is
 * stored as shown. The client sends which taxes a line carries and the manual breakdown amounts,
 * never a percentage or any other amount; the total is derived, the one read only feeds a warning.
 */
export function businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
  payload,
  context,
}: BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource): BusinessPartnerPortalDerivePurchaseInvoiceReviewInput {
  return {
    header: {
      hasManualTaxAmounts: payload.hasManualTaxAmounts,
      fiscalPositionId:
        payload.fiscalPositionId === undefined
          ? (context.invoice.fiscalPositionId ?? null)
          : payload.fiscalPositionId,
      readTotalAmount: context.readTotalAmount,
    },
    positions: payload.positions.map(({ id, positionTotal, taxes }) => ({
      id,
      positionTotal,
      taxes: taxes.map((tax) => ({ id: tax.id, taxId: tax.taxId ?? null })),
    })),
    manualAmounts: payload.taxBreakdownAmounts.map(({ key, amount }) => ({ key, amount })),
    stored: {
      positionTaxes: context.stored.positionTaxes.map(({ id, taxId, percentage, label }) => ({
        id,
        taxId,
        percentage,
        label,
      })),
      breakdowns: context.stored.breakdowns.map(({ taxId, percentage, label, amount }) => ({
        taxId,
        percentage,
        label,
        amount,
      })),
    },
    readBreakdowns: context.readBreakdowns,
    supplier: context.supplier,
    legalEntity: context.legalEntity,
    catalog: context.catalog,
    supplierTin: context.supplierTin,
    customerTin: context.customerTin,
    doubt: context.doubt,
  };
}
