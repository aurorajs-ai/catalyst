/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-async-multiple-item.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class FixtureUpdateRelationHostDialogAsyncMultipleItemByIdDto {
  @ApiProperty({
    type: String,
    description: 'relationHostDialogId [input here api field description]',
    example: 'cb2d9b66-6d4d-5b8b-86a3-231f83a2e176',
  })
  relationHostDialogId: string;

  @ApiProperty({
    type: String,
    description: 'asyncMultipleItemId [input here api field description]',
    example: '677a17cc-1467-5dfb-b8ff-eb190d073c3d',
  })
  asyncMultipleItemId: string;
}
