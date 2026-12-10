/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-async-multiple-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostViewAsyncMultipleItemDto {
  @ApiProperty({
    type: String,
    description: 'relationHostViewId [input here api field description]',
    example: 'd3eeadb8-5053-52f7-a457-c1b39cfd3b3a',
  })
  relationHostViewId: string;

  @ApiProperty({
    type: () => FixtureRelationHostViewDto,
    description: 'FixtureRelationHostView [input here api field description]',
  })
  relationHostView?: WrapperType<FixtureRelationHostViewDto>;

  @ApiProperty({
    type: String,
    description: 'asyncMultipleItemId [input here api field description]',
    example: '677a17cc-1467-5dfb-b8ff-eb190d073c3d',
  })
  asyncMultipleItemId: string;

  @ApiProperty({
    type: () => FixtureLargeCatalogItemDto,
    description: 'FixtureLargeCatalogItem [input here api field description]',
  })
  asyncMultipleItem?: WrapperType<FixtureLargeCatalogItemDto>;
}
