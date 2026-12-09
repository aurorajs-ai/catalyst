/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesDto {
  @ApiProperty({
    type: String,
    description: 'businessPartnerId [input here api field description]',
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId?: string;

  @ApiProperty({
    type: String,
    description: 'legalEntityId [input here api field description]',
    example: '30f3bfa2-08d5-5c1b-a4a3-bacace167bbb',
  })
  legalEntityId?: string;
}
