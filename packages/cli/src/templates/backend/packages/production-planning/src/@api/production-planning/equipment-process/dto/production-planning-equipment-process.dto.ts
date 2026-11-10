/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentDto } from '@api/production-planning/equipment/index.js';
import { ProductionPlanningProcessDto } from '@api/production-planning/process/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningEquipmentProcessDto {
  @ApiProperty({
    type: String,
    description: 'equipmentId [input here api field description]',
    example: 'e25c11b9-b239-5667-b9db-8ee3aa9d5d34',
  })
  equipmentId: string;

  @ApiProperty({
    type: () => ProductionPlanningEquipmentDto,
    description: 'ProductionPlanningEquipment [input here api field description]',
  })
  equipment?: WrapperType<ProductionPlanningEquipmentDto>;

  @ApiProperty({
    type: String,
    description: 'processId [input here api field description]',
    example: '49564a60-990b-569c-ab00-bf6abcc4aa9c',
  })
  processId: string;

  @ApiProperty({
    type: () => ProductionPlanningProcessDto,
    description: 'ProductionPlanningProcess [input here api field description]',
  })
  process?: WrapperType<ProductionPlanningProcessDto>;
}
