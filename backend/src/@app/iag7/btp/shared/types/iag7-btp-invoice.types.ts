/**
 * The subset of the BTP `InvoiceDTO` contract (doc-13, `POST /travel/invoice`) the portal fills.
 * Fields the contract marks as not sent (`clientId`, `clientDocument`, `taxType`, `rate`, `taxAmount`,
 * `validateAmount`, `glAccount`, `beginDate`, `endDate`, commissions, discounts and any `taxCode`)
 * are absent on purpose: BTP assigns the tax code itself when it posts the invoice to SAP.
 */
export interface Iag7BtpInvoiceTaxDto {
  taxPercent: number;
  amount: number;
  netAmount: number;
}

export type Iag7BtpInvoicePositionTaxDto = Iag7BtpInvoiceTaxDto;

export interface Iag7BtpInvoicePositionDto {
  assignment: string;
  quantity: number;
  netAmount: number;
  totalAmount: number;
  description: string;
  text: string;
  pax: string;
  /** `S` charge, `H` credit: amounts always travel in absolute value. */
  debitCreditIndicator: 'S' | 'H';
  invoicePositionTaxDTO: Iag7BtpInvoicePositionTaxDto[];
}

export interface Iag7BtpInvoiceDto {
  internalId: string;
  /** UTC instant at midnight: `YYYY-MM-DDT00:00:00.000Z`. */
  invoiceDate: string;
  reference: string;
  supplierNumber: string;
  supplierDocument: string;
  supplierName: string;
  invoiceAmount: number;
  referenceInvoice: string;
  companyCode: string;
  companyName: string;
  companyDocument: string;
  companyAddress: string;
  companyCity: string;
  invoicePositionDTO: Iag7BtpInvoicePositionDto[];
  invoiceTaxDTO: Iag7BtpInvoiceTaxDto[];
}
