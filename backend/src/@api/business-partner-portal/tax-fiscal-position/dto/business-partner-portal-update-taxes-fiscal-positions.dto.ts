/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateTaxesFiscalPositionsDto {
  @ApiProperty({
    type: String,
    description: 'taxId [input here api field description]',
    example: 'c8fb0246-9ce2-5c90-8194-5844c64e35ef',
  })
  taxId?: string;

  @ApiProperty({
    type: String,
    description: 'fiscalPositionId [input here api field description]',
    example: '4c621470-d105-5248-9c38-634589aa4ef3',
  })
  fiscalPositionId?: string;
}
