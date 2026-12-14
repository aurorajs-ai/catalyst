/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostViewGridMultipleItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'relationHostViewId [input here api field description]',
    example: 'd3eeadb8-5053-52f7-a457-c1b39cfd3b3a',
  })
  relationHostViewId: string;

  @ApiProperty({
    type: String,
    description: 'gridMultipleItemId [input here api field description]',
    example: 'f77d6a4f-b8b0-5a0a-87ec-a97dac1e6653',
  })
  gridMultipleItemId: string;
}
