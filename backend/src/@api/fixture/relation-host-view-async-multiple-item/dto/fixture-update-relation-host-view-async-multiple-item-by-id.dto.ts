/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-async-multiple-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostViewAsyncMultipleItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'relationHostViewId [input here api field description]',
    example: 'd3eeadb8-5053-52f7-a457-c1b39cfd3b3a',
  })
  relationHostViewId: string;

  @ApiProperty({
    type: String,
    description: 'asyncMultipleItemId [input here api field description]',
    example: '677a17cc-1467-5dfb-b8ff-eb190d073c3d',
  })
  asyncMultipleItemId: string;
}
