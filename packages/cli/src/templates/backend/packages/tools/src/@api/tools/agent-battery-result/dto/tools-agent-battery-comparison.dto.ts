/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentBatteryComparisonDto {
  @ApiProperty({ type: String })
  candidateVersionId: string;

  @ApiProperty({ type: String, nullable: true })
  activeVersionId?: string | null;

  @ApiProperty({ type: String, description: 'Status of the battery' })
  status: string;

  @ApiProperty({ type: Boolean, nullable: true })
  hasPassed?: boolean | null;

  @ApiProperty({ type: Number, description: 'Cases that ran without errors' })
  comparedCases: number;

  @ApiProperty({ type: [Object], description: 'Hits of each version per field' })
  fields: object[];

  @ApiProperty({ type: [Object], description: 'Tokens of each version' })
  versions: object[];

  @ApiProperty({ type: [Object], description: 'Cases where the versions differ, with the fields' })
  differingCases: object[];

  @ApiProperty({ type: [String], description: 'Cases with an error in some execution' })
  errorCaseIds: string[];
}
