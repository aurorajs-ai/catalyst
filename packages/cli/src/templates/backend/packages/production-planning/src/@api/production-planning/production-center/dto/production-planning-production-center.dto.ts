/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningProductionCenterDto {
  @ApiProperty({
    type: String,
    description: 'UUID for production center',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'rowId [input here api field description]',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Product center name',
  })
  name: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the production center was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the production center was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the production center was deleted',
  })
  deletedAt?: string;
}
