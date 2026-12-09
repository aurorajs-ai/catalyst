/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInputDto {
  @ApiProperty({
    type: String,
    description: 'Id of the tools.custom_field_definition this value belongs to',
    example: 'd1541efc-2742-5d46-8365-c17661455ec6',
  })
  definitionId: string;

  @ApiProperty({
    description:
      'Value to persist for the definition — shape depends on the definition type (TEXT/NUMBER/DATE/BOOLEAN/SELECT/MULTISELECT/ENCRYPTED). null deletes a persisted value on update.',
    required: false,
  })
  value?: unknown;
}
