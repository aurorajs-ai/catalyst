import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the release-hold operation. Hand-written: the scaffold reuses the update DTO, whose
 * fields are not the payload of this verb.
 */
export class BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the held purchase invoice to release.',
  })
  id: string;
}
