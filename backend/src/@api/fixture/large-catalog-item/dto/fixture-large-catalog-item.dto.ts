/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureLargeCatalogItemDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier. UUID v4, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing sequential identifier used for stable ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Stable identifier of the row.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description: 'Display name of the row.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description: 'Creation timestamp, set on insertion.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Last update timestamp.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active record. When set, the record is excludedfrom normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
