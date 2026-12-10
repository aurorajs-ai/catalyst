/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-select-item.module.yaml
 */
import { FixtureRelationHostDialogDto } from '@api/fixture/relation-host-dialog/index.js';
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostDialogMultipleSelectItemDto {
  @ApiProperty({
    type: String,
    description: 'relationHostDialogId [input here api field description]',
    example: 'cb2d9b66-6d4d-5b8b-86a3-231f83a2e176',
  })
  relationHostDialogId: string;

  @ApiProperty({
    type: () => FixtureRelationHostDialogDto,
    description: 'FixtureRelationHostDialog [input here api field description]',
  })
  relationHostDialog?: WrapperType<FixtureRelationHostDialogDto>;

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
