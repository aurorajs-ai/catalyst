/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningEquipmentTypeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateEquipmentByIdDto {
  @ApiProperty({
    type: String,
    description: 'UUID for equipment',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Equipment name',
  })
  name?: string;

  @ApiProperty({
    type: Array,
    description:
      'JSON array of process IDs that this equipment can perform. This allows for flexible assignment of processes without needing a separate join table. For example: [ "process-uuid-1", "process-uuid-2" ].',
  })
  processes?: any[];

  @ApiProperty({
    enum: ProductionPlanningEquipmentTypeEnum,
    description: 'Type of equipment, can be mobile or stationary',
    example: ProductionPlanningEquipmentTypeEnum.MOBILE,
  })
  type?: ProductionPlanningEquipmentTypeEnum;

  @ApiProperty({
    type: String,
    description: 'UUID for production center that the equipment belongs to',
    example: 'ab29e897-5286-56a9-b9be-125c0c7060f1',
  })
  productionCenterId?: string;

  @ApiProperty({
    type: String,
    description: 'UUID for room that the equipment belongs to',
    example: '6e6d63b7-fc0f-5a9b-bbec-8c4e7cb152ff',
  })
  roomId?: string;
}
