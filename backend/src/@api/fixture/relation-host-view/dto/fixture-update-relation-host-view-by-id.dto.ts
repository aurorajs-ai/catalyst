/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostViewByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier. UUID v4, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Free label of the host row.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the small catalog rendered with the select widget.',
    example: 'ccb18f85-e0cf-52d7-b383-22aa867084a2',
  })
  selectItemId?: string;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the large catalog rendered with the search-select widget.',
    example: 'eff97f7d-0a55-59cf-a939-67b6aaa507d3',
  })
  searchItemId?: string;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the large catalog rendered with the async-search-select widget.',
    example: '96262aff-6403-5a18-ac57-43796db8cd4d',
  })
  asyncItemId?: string;

  @ApiProperty({
    type: String,
    description: 'Many-to-one to the large catalog rendered with the grid-select-element widget.',
    example: '9be49545-4011-5efe-8761-8cbab8264e92',
  })
  gridItemId?: string;

  @ApiProperty({
    type: [String],
    description: 'Many-to-many to the small catalog rendered with the multiple-select widget.',
  })
  multipleSelectItemIds?: string[];

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many to the large catalog rendered with the multiple-search-select widget.',
  })
  multipleSearchItemIds?: string[];

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many to the large catalog rendered with the async-multiple-search-select widget.',
  })
  asyncMultipleItemIds?: string[];

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many to the large catalog rendered with the grid-select-multiple-elements widget.',
  })
  gridMultipleItemIds?: string[];
}
