/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-search-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostViewMultipleSearchItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'relationHostViewId [input here api field description]',
    example: 'd3eeadb8-5053-52f7-a457-c1b39cfd3b3a',
  })
  relationHostViewId: string;

  @ApiProperty({
    type: String,
    description: 'multipleSearchItemId [input here api field description]',
    example: '1c02a86a-2c67-5408-be4e-1b76fb842362',
  })
  multipleSearchItemId: string;
}
