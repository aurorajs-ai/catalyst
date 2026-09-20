/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { ProductionPlanningProductionOrderPositionDto } from '@api/production-planning/production-order-position/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningAccountProductionOrderPositionDto {
  @ApiProperty({
    type: String,
    description:
      'Reference to the IAM account representing the operator assigned to the production order position.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: String,
    description: 'Reference to the production order position this operator is assigned to.',
    example: '3da76aec-d9a3-5d90-ba00-e545d8430b20',
  })
  productionOrderPositionId: string;

  @ApiProperty({
    type: () => ProductionPlanningProductionOrderPositionDto,
    description: 'ProductionPlanningProductionOrderPosition [input here api field description]',
  })
  productionOrderPosition?: WrapperType<ProductionPlanningProductionOrderPositionDto>;
}
