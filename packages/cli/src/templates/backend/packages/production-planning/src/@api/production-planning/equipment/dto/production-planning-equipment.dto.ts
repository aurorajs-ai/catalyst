/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningEquipmentTypeEnum } from '@api/graphql.js';
import { ProductionPlanningEquipmentFormatDto } from '@api/production-planning/equipment-format/index.js';
import { ProductionPlanningProcessDto } from '@api/production-planning/process/index.js';
import { ProductionPlanningProductionCenterDto } from '@api/production-planning/production-center/index.js';
import { ProductionPlanningRoomDto } from '@api/production-planning/room/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningEquipmentDto {
  @ApiProperty({
    type: String,
    description: 'UUID for equipment',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the equipment. Auto-incremented, used for human-readable references and ordering. Complements UUID primary key for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Equipment name',
  })
  name: string;

  @ApiProperty({
    enum: ProductionPlanningEquipmentTypeEnum,
    description: 'Type of equipment, can be mobile or stationary',
    example: ProductionPlanningEquipmentTypeEnum.MOBILE,
  })
  type: ProductionPlanningEquipmentTypeEnum;

  @ApiProperty({
    type: () => [ProductionPlanningProcessDto],
    description:
      'Many-to-many relationship defining the processes this equipment can perform. Managed through the production_planning_equipment_process pivot table; processes deleted from the process module no longer surface in equipment reads (the pivot join drops them), though pivot rows are not FK-enforced (per project convention). NULL or empty indicates equipment with no processes assigned yet. Note: production-order-position.equipments snapshots this list at assignment time and does NOT stay in sync with later changes here (by design).',
  })
  processes: WrapperType<ProductionPlanningProcessDto>[];

  @ApiProperty({
    type: String,
    description: 'UUID for production center that the equipment belongs to',
    example: 'ab29e897-5286-56a9-b9be-125c0c7060f1',
  })
  productionCenterId: string;

  @ApiProperty({
    type: () => ProductionPlanningProductionCenterDto,
    description: 'ProductionPlanningProductionCenter [input here api field description]',
  })
  productionCenter?: WrapperType<ProductionPlanningProductionCenterDto>;

  @ApiProperty({
    type: String,
    description: 'UUID for room that the equipment belongs to',
    example: '6e6d63b7-fc0f-5a9b-bbec-8c4e7cb152ff',
  })
  roomId?: string;

  @ApiProperty({
    type: () => ProductionPlanningRoomDto,
    description: 'ProductionPlanningRoom [input here api field description]',
  })
  room?: WrapperType<ProductionPlanningRoomDto>;

  @ApiProperty({
    type: () => [ProductionPlanningEquipmentFormatDto],
    description:
      'Collection of format accessories attached to this equipment. For example, sieve meshes with different grain sizes. Each format defines a configuration variant for production.',
  })
  equipmentFormats?: WrapperType<ProductionPlanningEquipmentFormatDto>[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when the equipment was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the equipment was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery.',
  })
  deletedAt?: string;
}
