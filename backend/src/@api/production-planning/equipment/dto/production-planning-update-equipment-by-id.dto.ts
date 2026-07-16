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
    type: [String],
    description:
      'Many-to-many relationship defining the processes this equipment can perform. Managed through the production_planning_equipments_processes pivot table, which guarantees referential integrity with the process module (no dangling process IDs when a process is deleted). NULL or empty indicates equipment with no processes assigned yet. Note: production-order-position.equipments snapshots this list at assignment time and does NOT stay in sync with later changes here (by design).',
  })
  processIds?: string[];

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
