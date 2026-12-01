import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateOwnTableViewDto {
  @ApiProperty({ type: String, description: 'Identifier of the view to update.' })
  id: string;

  @ApiProperty({ type: String, required: false, description: 'New label of the view.' })
  name?: string;

  @ApiProperty({ type: Boolean, required: false, description: 'Share or unshare the view.' })
  isShared?: boolean;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Direct tenant of the caller the view is shared in.',
  })
  tenantId?: string;

  @ApiProperty({
    type: Object,
    required: false,
    description: 'New working state, replaced whole: filter, sort and columns.',
  })
  state?: any;
}
