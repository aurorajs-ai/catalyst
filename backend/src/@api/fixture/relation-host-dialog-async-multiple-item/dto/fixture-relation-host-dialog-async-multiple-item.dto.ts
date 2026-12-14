/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-async-multiple-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureRelationHostDialogDto } from '@api/fixture/relation-host-dialog/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostDialogAsyncMultipleItemDto {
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
