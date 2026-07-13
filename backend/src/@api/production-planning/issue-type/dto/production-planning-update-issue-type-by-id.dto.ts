/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ProductionPlanningUpdateIssueTypeByIdDto {
  @ApiProperty({
    type: String,
    description: 'UUID for issue type',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Issue type name',
  })
  name?: string;
}
