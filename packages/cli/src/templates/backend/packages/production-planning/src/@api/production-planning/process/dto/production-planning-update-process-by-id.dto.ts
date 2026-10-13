/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateProcessByIdDto {
  @ApiProperty({
    type: String,
    description: 'UUID for process',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Process name',
  })
  name?: string;

  @ApiProperty({
    type: Boolean,
    description: 'Indicates if weight measurement is required for the process',
    example: true,
  })
  isWeightRequired?: boolean;

  @ApiProperty({
    type: Boolean,
    description: 'Indicates if equipment is required for the process',
    example: true,
  })
  isEquipmentRequired?: boolean;
}
