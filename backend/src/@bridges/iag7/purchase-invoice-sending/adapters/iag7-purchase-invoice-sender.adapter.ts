import {
  IAG7_LOCATOR_CUSTOM_FIELD_KEY,
  Iag7BtpClient,
  Iag7BtpClientError,
  type Iag7BtpInvoiceDto,
  type Iag7BtpInvoicePositionDto,
  type Iag7BtpInvoiceTaxDto,
} from '@app/iag7/btp/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceSendError,
  type BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement,
  type BusinessPartnerPortalPurchaseInvoiceSendPayload,
  type BusinessPartnerPortalPurchaseInvoiceSendPosition,
  type BusinessPartnerPortalPurchaseInvoiceSendTax,
  type IBusinessPartnerPortalPurchaseInvoiceSender,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { Injectable } from '@nestjs/common';

const roundCents = (value: number): number => Math.round(value * 100) / 100;

/** SAP rejects more than two decimals; rounding the absolute value keeps a half cent symmetric around zero. */
const absCents = (value: number): number => roundCents(Math.abs(value));

/** `+ 0` turns a negative zero into a plain 0, which JSON.stringify would hide but strict equality would not. */
const signed = (value: number, isNegative: boolean): number =>
  (isNegative ? -absCents(value) : absCents(value)) + 0;

/**
 * The `iag7` adapter of the portal's "send purchase invoice" port: the anti-corruption layer that
 * maps the neutral snapshot to the BTP `InvoiceDTO` (doc-13), sends it through the BTP client and
 * translates the client failures into the port's failure. Every BTP convention lives here, so the
 * portal stays BTP-agnostic:
 *
 * - the date is the UTC instant at midnight, built by string concatenation (no `Date` arithmetic);
 * - a line is `H` when its net amount is negative and `S` otherwise, and every amount travels in
 *   absolute value;
 * - a withholding travels as one more tax entry with negative percentage and amount (BTP has no
 *   withholding field); the sign rule is the same on `S` and `H` lines, because the indicator gives
 *   the sign of the line and the withholding is relative to it;
 * - the line total is the net amount plus the signed contribution of its taxes: `sign(line) x |amount|`,
 *   and the opposite for a withholding;
 * - every figure travels rounded to two decimals (SAP rejects more), and the line total is built from
 *   the rounded net amount and taxes, so the line adds up exactly as BTP receives it;
 * - a text without value is an empty string, `pax` is empty (no profile field declares it yet) and
 *   the fields doc-13 marks as not sent, `taxCode` included, are never built.
 */
@Injectable()
export class Iag7PurchaseInvoiceSenderAdapter implements IBusinessPartnerPortalPurchaseInvoiceSender {
  constructor(private readonly client: Iag7BtpClient) {}

  async send(
    invoice: BusinessPartnerPortalPurchaseInvoiceSendPayload,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceSendAcknowledgement> {
    try {
      const { id, messages } = await this.client.sendInvoice(this.toInvoiceDto(invoice));

      return { externalId: id, ...(messages.length > 0 ? { messages } : {}) };
    } catch (error) {
      if (error instanceof Iag7BtpClientError) {
        throw new BusinessPartnerPortalPurchaseInvoiceSendError(error.message, {
          kind: error.kind,
          httpStatus: error.httpStatus,
          messages: error.messages,
        });
      }

      throw error;
    }
  }

  private toInvoiceDto(
    invoice: BusinessPartnerPortalPurchaseInvoiceSendPayload,
  ): Iag7BtpInvoiceDto {
    return {
      internalId: invoice.id,
      invoiceDate: `${invoice.invoiceDate}T00:00:00.000Z`,
      reference: invoice.supplierInvoiceNumber,
      supplierNumber: invoice.supplier.externalId ?? '',
      supplierDocument: invoice.supplierTin ?? '',
      supplierName: invoice.supplierLegalName ?? '',
      invoiceAmount: absCents(invoice.totalAmount),
      referenceInvoice: invoice.originalSupplierInvoiceNumber ?? '',
      companyCode: invoice.legalEntity.externalId ?? '',
      companyName: invoice.legalEntityLegalName ?? '',
      companyDocument: invoice.legalEntityTin ?? '',
      companyAddress: invoice.legalEntity.addressLine1 ?? '',
      companyCity: invoice.legalEntity.city ?? '',
      invoicePositionDTO: invoice.positions.map((position) => this.toPositionDto(position)),
      invoiceTaxDTO: invoice.taxBreakdowns.map((row) => this.toTaxDto(row, row.base)),
    };
  }

  private toPositionDto(
    position: BusinessPartnerPortalPurchaseInvoiceSendPosition,
  ): Iag7BtpInvoicePositionDto {
    const isCredit = position.positionTotal < 0;
    const lineSign = isCredit ? -1 : 1;
    const taxContribution = position.taxes.reduce(
      (sum, tax) => sum + (tax.isWithholding ? -lineSign : lineSign) * absCents(tax.amount),
      0,
    );
    const locator = position.customValues[IAG7_LOCATOR_CUSTOM_FIELD_KEY];

    return {
      assignment: typeof locator === 'string' ? locator : '',
      quantity: absCents(position.quantity),
      netAmount: absCents(position.positionTotal),
      totalAmount: absCents(lineSign * absCents(position.positionTotal) + taxContribution),
      description: position.description,
      text: position.description,
      pax: '',
      debitCreditIndicator: isCredit ? 'H' : 'S',
      invoicePositionTaxDTO: position.taxes.map((tax) =>
        this.toTaxDto(tax, position.positionTotal),
      ),
    };
  }

  private toTaxDto(
    tax: BusinessPartnerPortalPurchaseInvoiceSendTax,
    base: number,
  ): Iag7BtpInvoiceTaxDto {
    return {
      taxPercent: signed(tax.percentage, tax.isWithholding),
      amount: signed(tax.amount, tax.isWithholding),
      netAmount: absCents(base),
    };
  }
}
