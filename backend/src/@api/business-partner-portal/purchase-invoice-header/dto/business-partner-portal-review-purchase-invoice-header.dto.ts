import { ApiProperty } from '@nestjs/swagger';

/**
 * Items shared by the bodies of the preview and save operations. Hand-written: the scaffold reuses
 * the update DTO, which cannot carry lines, taxes or breakdown amounts. The client never sends an
 * amount or a percentage of a tax: the server derives them.
 */
export class BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxDto {
  @ApiProperty({
    type: String,
    description:
      'Client-generated UUID of the line tax; it identifies the stored row when it exists.',
  })
  id: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'Catalog tax the reviewer chose. A row without it keeps the stored percentage and label (an unmatched read).',
  })
  taxId?: string;
}

export class BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountDto {
  @ApiProperty({
    type: String,
    description:
      'Row of the breakdown: the catalog taxId, or UNMATCHED:<percentage> for a row without a catalog tax.',
  })
  key: string;

  @ApiProperty({ type: Number, description: 'Amount typed for the row; used only in manual mode.' })
  amount: number;
}
