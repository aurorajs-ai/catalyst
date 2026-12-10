/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-search-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostDialogMultipleSearchItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'relationHostDialogId [input here api field description]',
    example: 'cb2d9b66-6d4d-5b8b-86a3-231f83a2e176',
  })
  relationHostDialogId: string;

  @ApiProperty({
    type: String,
    description: 'multipleSearchItemId [input here api field description]',
    example: '1c02a86a-2c67-5408-be4e-1b76fb842362',
  })
  multipleSearchItemId: string;
}
