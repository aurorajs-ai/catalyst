/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningProductDto {
  @ApiProperty({
    type: String,
    description: 'UUID for product',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the product. Auto-incremented, used for human-readable references and ordering. Complements UUID primary key for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Product name or title. Human-readable identifier used in production orders and manufacturing records. Should be descriptive enough to distinguish between product variants.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Product reference or code. Human-readable identifier used in production orders and manufacturing records.',
  })
  reference: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the product was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the product was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery.',
  })
  deletedAt?: string;
}
