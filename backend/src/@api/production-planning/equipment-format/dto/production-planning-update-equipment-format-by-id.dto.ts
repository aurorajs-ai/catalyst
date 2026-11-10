/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateEquipmentFormatByIdDto {
  @ApiProperty({
    type: String,
    description: 'UUID for equipment format',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Equipment format name. Identifies the accessory or configuration variant, such as mesh size for a sieve or die specification for a press.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description: 'UUID for equipment that this format belongs to',
    example: 'e25c11b9-b239-5667-b9db-8ee3aa9d5d34',
  })
  equipmentId?: string;
}
