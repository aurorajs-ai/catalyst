/**
 * The invoice the portal hands to the send port: a neutral, fully loaded snapshot read from
 * persisted data on every attempt. It carries no ERP convention (no sign rules, no date instants,
 * no array wrapping): the adapter owns those, so the portal knows nothing of the target system
 * (Anti-Corruption Layer). Decimals travel as numbers and dates as `YYYY-MM-DD`.
 */
export interface BusinessPartnerPortalPurchaseInvoiceSendTax {
  percentage: number;
  amount: number;
  /** Resolved by the portal from the fiscal catalog (see the payload builder). */
  isWithholding: boolean;
}

export interface BusinessPartnerPortalPurchaseInvoiceSendPosition {
  quantity: number;
  description: string;
  /** Net amount of the line as stored: its sign says whether it is a charge or a credit. */
  positionTotal: number;
  /** Custom field values of the line by definition key. */
  customValues: Record<string, unknown>;
  taxes: BusinessPartnerPortalPurchaseInvoiceSendTax[];
}

export interface BusinessPartnerPortalPurchaseInvoiceSendTaxBreakdown extends BusinessPartnerPortalPurchaseInvoiceSendTax {
  base: number;
}

export interface BusinessPartnerPortalPurchaseInvoiceSendPayload {
  id: string;
  supplierInvoiceNumber: string;
  originalSupplierInvoiceNumber: string | null;
  invoiceDate: string;
  totalAmount: number;
  supplierTin: string | null;
  supplierLegalName: string | null;
  legalEntityLegalName: string | null;
  legalEntityTin: string | null;
  supplier: { externalId: string | null };
  legalEntity: { externalId: string | null; addressLine1: string | null; city: string | null };
  positions: BusinessPartnerPortalPurchaseInvoiceSendPosition[];
  taxBreakdowns: BusinessPartnerPortalPurchaseInvoiceSendTaxBreakdown[];
}
