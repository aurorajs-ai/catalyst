import { ApiProperty } from '@nestjs/swagger';

export class ToolsSetActiveTableViewDto {
  @ApiProperty({
    type: String,
    description: 'Identity of the list: <bc>.<module>.<variant>[.<dataKey>].',
  })
  tableId: string;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    description: 'Id of the view to mark as active. Null or absent: the default view.',
  })
  viewId?: string | null;
}
