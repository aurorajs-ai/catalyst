/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateSmallCatalogItemByIdDto {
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
