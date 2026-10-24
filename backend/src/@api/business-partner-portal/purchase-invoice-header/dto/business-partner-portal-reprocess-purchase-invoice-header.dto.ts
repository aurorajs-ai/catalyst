import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the reprocess operation. Hand-written: the scaffold reuses the update DTO, whose
 * fields are not the payload of this verb.
 */
export class BusinessPartnerPortalReprocessPurchaseInvoiceHeaderDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the purchase invoice to reprocess.',
  })
  id: string;
}
