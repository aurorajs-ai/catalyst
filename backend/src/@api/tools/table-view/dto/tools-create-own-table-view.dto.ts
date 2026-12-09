import { ApiProperty } from '@nestjs/swagger';

export class ToolsCreateOwnTableViewDto {
  @ApiProperty({
    type: String,
    description: 'Identity of the list: <bc>.<module>.<variant>[.<dataKey>].',
  })
  tableId: string;

  @ApiProperty({ type: String, description: 'Label of the view, at most 128 characters.' })
  name: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    description: 'Share the view with a tenant. Needs tools.tableView.share and a tenantId.',
  })
  isShared?: boolean;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Direct tenant of the caller the view is shared in. Ignored unless isShared.',
  })
  tenantId?: string;

  @ApiProperty({
    type: Object,
    description: 'Working state: filter, sort and columns. Never search, page or size.',
  })
  state: any;
}
