/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateLargeCatalogItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier. UUID v4, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Stable identifier of the row.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description: 'Display name of the row.',
  })
  name?: string;
}
