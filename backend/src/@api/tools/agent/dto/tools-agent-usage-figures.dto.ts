import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentVersionFiguresDto {
  @ApiProperty({ type: String, format: 'uuid' })
  versionId: string;

  @ApiProperty({ type: String, description: 'Major and minor number of the version.' })
  version: string;

  @ApiProperty({ type: Number })
  runs: number;

  @ApiProperty({ type: Number })
  failures: number;

  @ApiProperty({ type: Number, nullable: true })
  medianDurationMs?: number | null;

  @ApiProperty({ type: Number, nullable: true })
  p95DurationMs?: number | null;

  @ApiProperty({ type: Number })
  inputTokens: number;

  @ApiProperty({ type: Number })
  outputTokens: number;
}

export class ToolsAgentUsageFiguresDto {
  @ApiProperty({ type: [ToolsAgentVersionFiguresDto] })
  versions: ToolsAgentVersionFiguresDto[];

  @ApiProperty({ type: Number, description: 'Tokens of the current calendar month (UTC).' })
  monthTokens: number;

  @ApiProperty({ type: Number, nullable: true })
  monthlyTokenLimit?: number | null;

  @ApiProperty({ type: Boolean })
  isLimitReached: boolean;
}
