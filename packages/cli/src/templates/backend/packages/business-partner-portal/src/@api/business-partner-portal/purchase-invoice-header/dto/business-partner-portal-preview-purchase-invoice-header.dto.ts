import { BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';
import {
  BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto,
  BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto,
} from './business-partner-portal-review-purchase-invoice-header.dto.js';

/**
 * Body of the preview operation. Hand-written: the scaffold takes a query statement, and the
 * preview takes the edited invoice. It carries what the derivation needs and nothing else; the
 * classes of the nested items live here because nothing else uses them.
 */
export class BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionDto {
  @ApiProperty({ type: String, description: 'Client-generated UUID of the line.' })
  id: string;

  @ApiProperty({ type: Number, description: 'Quantity of the line, up to 4 decimals.' })
  quantity: number;

  @ApiProperty({ type: Number, description: 'Unit price of the line, up to 2 decimals.' })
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
    description: 'Discount of the line as an amount. See discountPercent: send exactly one.',
  })
  discountAmount?: number | null;

  @ApiProperty({
    type: [BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto],
    description: 'The taxes the line carries.',
  })
  taxes: BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto[];
}

export class BusinessPartnerPortalPreviewPurchaseInvoiceHeaderDto {
  @ApiProperty({ type: String, description: 'Identifier of the purchase invoice being reviewed.' })
  id: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'Legal entity selected in the edit; the stored one when absent. The catalog, the tolerances and the customer verdict come from it.',
  })
  legalEntityId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'Supplier selected in the edit; the stored one when absent. Its master tax id gives the verdict.',
  })
  businessPartnerId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Fiscal position of the edit; the stored one when absent.',
  })
  fiscalPositionId?: string;

  @ApiProperty({
    type: Boolean,
    description: 'Whether the breakdown amounts are typed (manual) or derived (automatic).',
  })
  hasManualTaxAmounts: boolean;

  @ApiProperty({
    type: [BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionDto],
    description: 'The edited lines.',
  })
  positions: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionDto[];

  @ApiProperty({
    type: [BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto],
    description: 'The manual breakdown amounts, by row key.',
  })
  taxBreakdownAmounts: BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto[];
}

export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionTaxDto {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String, nullable: true })
  taxId: string | null;

  @ApiProperty({ type: String, nullable: true })
  label: string | null;

  @ApiProperty({ type: Number, nullable: true })
  percentage: number | null;

  @ApiProperty({ type: Number })
  amount: number;
}

export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionDto {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: Number, description: 'Quantity as stored, rounded to 4 decimals.' })
  quantity: number;

  @ApiProperty({ type: Number, description: 'Unit price as stored, rounded to cents.' })
  unitPrice: number;

  @ApiProperty({ type: Number, description: 'Quantity x unit price, before the discount.' })
  subtotal: number;

  @ApiProperty({
    type: Number,
    description: 'Discount in percent (derived when an amount was sent).',
  })
  discountPercent: number;

  @ApiProperty({ type: Number, description: 'Discount amount (derived when a percent was sent).' })
  discountAmount: number;

  @ApiProperty({
    type: Number,
    description: 'Subtotal minus the discount amount: the line amount.',
  })
  positionTotal: number;

  @ApiProperty({ type: [BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionTaxDto] })
  taxes: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionTaxDto[];
}

export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTaxBreakdownDto {
  @ApiProperty({ type: String, description: 'The catalog taxId, or UNMATCHED:<percentage>.' })
  key: string;

  @ApiProperty({ type: String, nullable: true })
  taxId: string | null;

  @ApiProperty({ type: String, nullable: true })
  label: string | null;

  @ApiProperty({ type: Number, nullable: true })
  percentage: number | null;

  @ApiProperty({ type: Number })
  base: number;

  @ApiProperty({ type: Number })
  amount: number;
}

export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewWarningDto {
  @ApiProperty({ enum: BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum })
  code: BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum;

  @ApiProperty({ type: String, nullable: true, description: 'POSITION_TAX or TAX_BREAKDOWN.' })
  rowKind: string | null;

  @ApiProperty({ type: String, nullable: true })
  rowId: string | null;

  @ApiProperty({ type: Object, description: 'The figures of the finding.' })
  detail: Record<string, unknown>;
}

export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictDto {
  @ApiProperty({ enum: ['MATCH', 'MISMATCH', 'NO_VERDICT'] })
  verdict: string;

  @ApiProperty({ type: String, nullable: true })
  readTin: string | null;

  @ApiProperty({ type: String, nullable: true })
  masterTin: string | null;
}

export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictDto {
  @ApiProperty({ enum: ['WITHOUT_LEGAL_ENTITY', 'MATCH', 'MISMATCH', 'NO_VERDICT'] })
  verdict: string;

  @ApiProperty({ type: String, nullable: true })
  readTin: string | null;

  @ApiProperty({ type: String, nullable: true })
  masterTin: string | null;
}

/** Result of the preview operation: every amount the screen shows, derived on the server. */
export class BusinessPartnerPortalPurchaseInvoiceHeaderPreviewDto {
  @ApiProperty({ type: [BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionDto] })
  positions: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionDto[];

  @ApiProperty({ type: [BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTaxBreakdownDto] })
  taxBreakdowns: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTaxBreakdownDto[];

  @ApiProperty({ type: Number, description: 'Sum of the lines without a pass-through tax.' })
  subtotal: number;

  @ApiProperty({ type: Number, description: 'Signed sum of the breakdown rows.' })
  taxAmount: number;

  @ApiProperty({
    type: Number,
    description: 'Subtotal plus the signed breakdown rows: the total the save stores.',
  })
  totalAmount: number;

  @ApiProperty({ type: [BusinessPartnerPortalPurchaseInvoiceHeaderPreviewWarningDto] })
  warnings: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewWarningDto[];

  @ApiProperty({ type: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictDto })
  supplierTin: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictDto;

  @ApiProperty({ type: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictDto })
  legalEntityTin: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictDto;
}
