/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-select-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostViewMultipleSelectItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'relationHostViewId [input here api field description]',
    example: 'd3eeadb8-5053-52f7-a457-c1b39cfd3b3a',
  })
  relationHostViewId: string;

  @ApiProperty({
    type: String,
    description: 'multipleSelectItemId [input here api field description]',
    example: 'c2a06acd-d61b-5937-a3b6-a38f354bed2f',
  })
  multipleSelectItemId: string;
}
