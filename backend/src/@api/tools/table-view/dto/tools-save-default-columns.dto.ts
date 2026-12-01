import { ApiProperty } from '@nestjs/swagger';

export class ToolsSaveDefaultColumnsDto {
  @ApiProperty({
    type: String,
    description: 'Identity of the list: <bc>.<module>.<variant>[.<dataKey>].',
  })
  tableId: string;

  @ApiProperty({
    type: Object,
    description: 'Column layout: columnPinning, columnVisibility and columnOrder.',
  })
  columns: any;
}
