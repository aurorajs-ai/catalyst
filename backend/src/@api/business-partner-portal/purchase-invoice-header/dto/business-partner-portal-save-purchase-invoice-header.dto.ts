import { ApiProperty } from '@nestjs/swagger';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto } from './business-partner-portal-purchase-invoice-header-custom-field-value.dto.js';
import {
  BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto,
  BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto,
} from './business-partner-portal-review-purchase-invoice-header.dto.js';

/**
 * Body of the save operation. Hand-written: the scaffold reuses the update-by-id DTO, which cannot
 * carry lines, taxes or breakdown amounts. The line amount is computed by the server and never sent. No percentage, copied supplier or legal-entity
 * field, `extractedData` or total is accepted; the nested line class lives here because nothing
 * else uses it.
 */
export class BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionDto {
  @ApiProperty({
    type: String,
    description:
      'Client-generated UUID of the line; it identifies the stored row when it exists. Array order is the stored order.',
  })
  id: string;

  @ApiProperty({ type: String, description: 'Description of the line, at most 510 characters.' })
  description: string;

  @ApiProperty({ type: Number, description: 'Quantity of the line, up to 4 decimals.' })
  quantity: number;

  @ApiProperty({ type: Number, description: 'Unit price of the line, up to 4 decimals.' })
  unitPrice: number;

  @ApiProperty({
    type: Number,
    required: false,
    nullable: true,
    description:
      'Discount of the line in percent. Send exactly one of discountPercent and discountAmount (the one written last; no discount is discountPercent 0); the server derives the other and rejects a line that sends both or neither with a 400.',
  })
  discountPercent?: number | null;

  @ApiProperty({
    type: Number,
    required: false,
    nullable: true,
    description:
      'Discount of the line as an amount, up to 4 decimals. See discountPercent: send exactly one.',
  })
  discountAmount?: number | null;

  @ApiProperty({
    type: [BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto],
    description: 'The complete list of taxes of the line; one absent from it is deleted.',
  })
  taxes: BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto[];

  @ApiProperty({
    type: [BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto],
    required: false,
    description: 'Custom field values of the line, by definitionId.',
  })
  customFieldValues?: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto[];
}

export class BusinessPartnerPortalSavePurchaseInvoiceHeaderDto {
  @ApiProperty({ type: String, description: 'Identifier of the purchase invoice being saved.' })
  id: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'Legal entity of the invoice. A null or absent value keeps the stored one; a different one, or `isLegalEntitySelected`, repeats the master-data copy.',
  })
  legalEntityId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'Supplier of the invoice. A different one, or `isSupplierSelected`, repeats the master-data copy.',
  })
  businessPartnerId?: string;

  @ApiProperty({ type: String, required: false, description: "The supplier's invoice number." })
  supplierInvoiceNumber?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'The number of the original invoice a credit note rectifies, as printed on it.',
  })
  originalSupplierInvoiceNumber?: string;

  @ApiProperty({ type: String, required: false, format: 'date-time' })
  invoiceDate?: string;

  @ApiProperty({ type: String, required: false, format: 'date-time' })
  registrationDate?: string;

  @ApiProperty({ type: String, required: false, format: 'date-time' })
  dueDate?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Payment method; only OUTGOING methods are valid (any other answers 400).',
  })
  paymentMethodId?: string;

  @ApiProperty({ type: String, required: false, description: 'Fiscal position of the invoice.' })
  fiscalPositionId?: string;

  @ApiProperty({ type: String, required: false, description: 'Internal notes.' })
  notes?: string;

  @ApiProperty({
    type: Boolean,
    description: 'Whether the breakdown amounts are typed (manual) or derived (automatic).',
  })
  hasManualTaxAmounts: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'True when the reviewer selected a supplier in the selector during this edit, even the same one: the save repeats the master-data copy.',
  })
  isSupplierSelected: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'True when the reviewer selected a legal entity in the selector during this edit, even the same one: the save repeats the master-data copy.',
  })
  isLegalEntitySelected: boolean;

  @ApiProperty({
    type: [BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto],
    required: false,
    description: 'Custom field values of the header, by definitionId.',
  })
  customFieldValues?: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto[];

  @ApiProperty({
    type: [BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionDto],
    description: 'The complete list of lines; one absent from it is deleted with its taxes.',
  })
  positions: BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionDto[];

  @ApiProperty({
    type: [BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto],
    description: 'The manual breakdown amounts, by row key; used only in manual mode.',
  })
  taxBreakdownAmounts: BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto[];
}
