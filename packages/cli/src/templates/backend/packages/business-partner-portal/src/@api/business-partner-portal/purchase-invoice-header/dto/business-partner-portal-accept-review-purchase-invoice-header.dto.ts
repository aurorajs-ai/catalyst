import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the accept-review operation. Hand-written: the scaffold reuses the update DTO, whose
 * fields are not the payload of this verb.
 */
export class BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the purchase invoice in review with a doubtful document to accept.',
  })
  id: string;
}
