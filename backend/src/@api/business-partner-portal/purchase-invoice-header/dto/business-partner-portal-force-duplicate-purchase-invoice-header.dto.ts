import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the force-duplicate operation. Hand-written: the scaffold reuses the update DTO, whose
 * fields are not the payload of this verb.
 */
export class BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the purchase invoice in the duplicate state to force.',
  })
  id: string;
}
