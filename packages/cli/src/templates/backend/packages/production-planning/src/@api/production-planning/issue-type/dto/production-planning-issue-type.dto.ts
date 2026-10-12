/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningIssueTypeDto {
  @ApiProperty({
    type: String,
    description: 'UUID for issue type',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'rowId [input here api field description]',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Issue type name',
  })
  name: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the issue type was created',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the issue type was last updated',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the issue type was deleted',
  })
  deletedAt?: string;
}
