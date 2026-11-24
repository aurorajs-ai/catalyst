/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { FiscalTaxDto } from '@api/fiscal/tax/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FiscalTaxPositionDto {
  @ApiProperty({
    type: String,
    description: 'taxId [input here api field description]',
    example: 'c8fb0246-9ce2-5c90-8194-5844c64e35ef',
  })
  taxId: string;

  @ApiProperty({
    type: () => FiscalTaxDto,
    description: 'FiscalTax [input here api field description]',
  })
  tax?: WrapperType<FiscalTaxDto>;

  @ApiProperty({
    type: String,
    description: 'positionId [input here api field description]',
    example: '40a45e96-eb22-5fcc-ae0d-24ca91aae9db',
  })
  positionId: string;

  @ApiProperty({
    type: () => FiscalPositionDto,
    description: 'FiscalPosition [input here api field description]',
  })
  position?: WrapperType<FiscalPositionDto>;
}
