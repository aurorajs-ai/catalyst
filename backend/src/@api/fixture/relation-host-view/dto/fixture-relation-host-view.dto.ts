/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FixtureRelationHostViewDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier. UUID v4, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing sequential identifier used for stable ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Free label of the host row.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the small catalog rendered with the select widget.',
    example: 'ccb18f85-e0cf-52d7-b383-22aa867084a2',
  })
  selectItemId?: string;

  @ApiProperty({
    type: () => FixtureSmallCatalogItemDto,
    description: 'FixtureSmallCatalogItem [input here api field description]',
  })
  selectItem?: WrapperType<FixtureSmallCatalogItemDto>;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the large catalog rendered with the search-select widget.',
    example: 'eff97f7d-0a55-59cf-a939-67b6aaa507d3',
  })
  searchItemId?: string;

  @ApiProperty({
    type: () => FixtureLargeCatalogItemDto,
    description: 'FixtureLargeCatalogItem [input here api field description]',
  })
  searchItem?: WrapperType<FixtureLargeCatalogItemDto>;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the large catalog rendered with the async-search-select widget.',
    example: '96262aff-6403-5a18-ac57-43796db8cd4d',
  })
  asyncItemId?: string;

  @ApiProperty({
    type: () => FixtureLargeCatalogItemDto,
    description: 'FixtureLargeCatalogItem [input here api field description]',
  })
  asyncItem?: WrapperType<FixtureLargeCatalogItemDto>;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the large catalog rendered with the grid-select-element widget.',
    example: '9be49545-4011-5efe-8761-8cbab8264e92',
  })
  gridItemId?: string;

  @ApiProperty({
    type: () => FixtureLargeCatalogItemDto,
    description: 'FixtureLargeCatalogItem [input here api field description]',
  })
  gridItem?: WrapperType<FixtureLargeCatalogItemDto>;

  @ApiProperty({
    type: () => [FixtureSmallCatalogItemDto],
    description: 'Many-to-many to the small catalog rendered with the multiple-select widget.',
  })
  multipleSelectItems?: WrapperType<FixtureSmallCatalogItemDto>[];

  @ApiProperty({
    type: () => [FixtureLargeCatalogItemDto],
    description:
      'Many-to-many to the large catalog rendered with the multiple-search-select widget.',
  })
  multipleSearchItems?: WrapperType<FixtureLargeCatalogItemDto>[];

  @ApiProperty({
    type: () => [FixtureLargeCatalogItemDto],
    description:
      'Many-to-many to the large catalog rendered with the async-multiple-search-select widget.',
  })
  asyncMultipleItems?: WrapperType<FixtureLargeCatalogItemDto>[];

  @ApiProperty({
    type: () => [FixtureLargeCatalogItemDto],
    description:
      'Many-to-many to the large catalog rendered with the grid-select-multiple-elements widget.',
  })
  gridMultipleItems?: WrapperType<FixtureLargeCatalogItemDto>[];

  @ApiProperty({
    type: String,
    description: 'Creation timestamp, set on insertion.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Last update timestamp.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active record. When set, the record is excludedfrom normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
