/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateProductByIdDto {
  @ApiProperty({
    type: String,
    description: 'UUID for product',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Product name or title. Human-readable identifier used in production orders and manufacturing records. Should be descriptive enough to distinguish between product variants.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Product reference or code. Human-readable identifier used in production orders and manufacturing records.',
  })
  reference?: string;
}
