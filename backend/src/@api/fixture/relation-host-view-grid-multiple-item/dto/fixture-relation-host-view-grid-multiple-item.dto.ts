/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostViewGridMultipleItemDto {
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
    description: 'gridMultipleItemId [input here api field description]',
    example: 'f77d6a4f-b8b0-5a0a-87ec-a97dac1e6653',
  })
  gridMultipleItemId: string;

  @ApiProperty({
    type: () => FixtureLargeCatalogItemDto,
    description: 'FixtureLargeCatalogItem [input here api field description]',
  })
  gridMultipleItem?: WrapperType<FixtureLargeCatalogItemDto>;
}
