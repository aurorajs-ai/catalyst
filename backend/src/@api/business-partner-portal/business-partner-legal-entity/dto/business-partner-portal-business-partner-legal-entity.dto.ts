/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalLegalEntityDto } from '@api/business-partner-portal/legal-entity/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalBusinessPartnerLegalEntityDto {
  @ApiProperty({
    type: String,
    description: 'businessPartnerId [input here api field description]',
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalBusinessPartnerDto,
    description: 'BusinessPartnerPortalBusinessPartner [input here api field description]',
  })
  businessPartner?: WrapperType<BusinessPartnerPortalBusinessPartnerDto>;

  @ApiProperty({
    type: String,
    description: 'legalEntityId [input here api field description]',
    example: '30f3bfa2-08d5-5c1b-a4a3-bacace167bbb',
  })
  legalEntityId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalLegalEntityDto,
    description: 'BusinessPartnerPortalLegalEntity [input here api field description]',
  })
  legalEntity?: WrapperType<BusinessPartnerPortalLegalEntityDto>;
}
