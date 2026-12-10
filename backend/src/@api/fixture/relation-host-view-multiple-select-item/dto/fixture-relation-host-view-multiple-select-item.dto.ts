/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-select-item.module.yaml
 */
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostViewMultipleSelectItemDto {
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
    description: 'multipleSelectItemId [input here api field description]',
    example: 'c2a06acd-d61b-5937-a3b6-a38f354bed2f',
  })
  multipleSelectItemId: string;

  @ApiProperty({
    type: () => FixtureSmallCatalogItemDto,
    description: 'FixtureSmallCatalogItem [input here api field description]',
  })
  multipleSelectItem?: WrapperType<FixtureSmallCatalogItemDto>;
}
