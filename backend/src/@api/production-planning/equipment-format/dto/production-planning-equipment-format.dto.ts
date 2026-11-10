/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { ProductionPlanningEquipmentDto } from '@api/production-planning/equipment/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningEquipmentFormatDto {
  @ApiProperty({
    type: String,
    description: 'UUID for equipment format',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the equipment format. Auto-incremented, used for human-readable references and ordering. Complements UUID primary key for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Equipment format name. Identifies the accessory or configuration variant, such as mesh size for a sieve or die specification for a press.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description: 'UUID for equipment that this format belongs to',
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
    description: 'Timestamp when the equipment format was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the equipment format was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery.',
  })
  deletedAt?: string;
}
