/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningProcessDto {
  @ApiProperty({
    type: String,
    description: 'UUID for process',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'rowId [input here api field description]',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Process name',
  })
  name: string;

  @ApiProperty({
    type: Boolean,
    description: 'Indicates if weight measurement is required for the process',
    example: true,
  })
  isWeightRequired: boolean;

  @ApiProperty({
    type: Boolean,
    description: 'Indicates if equipment is required for the process',
    example: true,
  })
  isEquipmentRequired: boolean;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the process was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the process was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the process was deleted',
  })
  deletedAt?: string;
}
