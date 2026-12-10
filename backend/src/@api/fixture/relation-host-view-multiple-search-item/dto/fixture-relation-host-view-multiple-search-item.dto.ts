/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-search-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostViewMultipleSearchItemDto {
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
    description: 'multipleSearchItemId [input here api field description]',
    example: '1c02a86a-2c67-5408-be4e-1b76fb842362',
  })
  multipleSearchItemId: string;

  @ApiProperty({
    type: () => FixtureLargeCatalogItemDto,
    description: 'FixtureLargeCatalogItem [input here api field description]',
  })
  multipleSearchItem?: WrapperType<FixtureLargeCatalogItemDto>;
}
