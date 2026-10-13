/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateProductionCentersDto {
  @ApiProperty({
    type: String,
    description: 'UUID for production center',
  })
  id?: string;

  @ApiProperty({
    type: String,
    description: 'Product center name',
  })
  name?: string;
}
