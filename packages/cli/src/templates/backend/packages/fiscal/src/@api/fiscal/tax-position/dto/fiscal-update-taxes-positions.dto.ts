/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FiscalUpdateTaxesPositionsDto {
  @ApiProperty({
    type: String,
    description: 'taxId [input here api field description]',
    example: 'c8fb0246-9ce2-5c90-8194-5844c64e35ef',
  })
  taxId?: string;

  @ApiProperty({
    type: String,
    description: 'positionId [input here api field description]',
    example: '40a45e96-eb22-5fcc-ae0d-24ca91aae9db',
  })
  positionId?: string;
}
