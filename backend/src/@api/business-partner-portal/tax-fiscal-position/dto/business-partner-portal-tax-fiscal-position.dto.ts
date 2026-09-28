/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPositionDto } from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalTaxDto } from '@api/business-partner-portal/tax/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalTaxFiscalPositionDto {
  @ApiProperty({
    type: String,
    description: 'taxId [input here api field description]',
    example: 'c8fb0246-9ce2-5c90-8194-5844c64e35ef',
  })
  taxId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalTaxDto,
    description: 'BusinessPartnerPortalTax [input here api field description]',
  })
  tax?: WrapperType<BusinessPartnerPortalTaxDto>;

  @ApiProperty({
    type: String,
    description: 'fiscalPositionId [input here api field description]',
    example: '4c621470-d105-5248-9c38-634589aa4ef3',
  })
  fiscalPositionId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalFiscalPositionDto,
    description: 'BusinessPartnerPortalFiscalPosition [input here api field description]',
  })
  fiscalPosition?: WrapperType<BusinessPartnerPortalFiscalPositionDto>;
}
