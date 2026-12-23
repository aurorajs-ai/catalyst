/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
import { ToolsAgentVersionDto } from '@api/tools/agent-version/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentActivationDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the activation record. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing number used for stable sorting and internal ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Version that was activated. It cannot be deleted while the record names it.',
    example: '90f631d2-cfb0-56f6-bc72-12a71a2af548',
  })
  versionId: string;

  @ApiProperty({
    type: () => ToolsAgentVersionDto,
    description: 'ToolsAgentVersion [input here api field description]',
  })
  version?: WrapperType<ToolsAgentVersionDto>;

  @ApiProperty({
    type: String,
    description:
      'Version that was active before and was retired by this activation. Null for the first activation of a major version.',
    example: '0a7029af-c04c-5eea-a6d8-2e7b1875edd2',
  })
  previousVersionId?: string;

  @ApiProperty({
    type: () => ToolsAgentVersionDto,
    description: 'ToolsAgentVersion [input here api field description]',
  })
  previousVersion?: WrapperType<ToolsAgentVersionDto>;

  @ApiProperty({
    type: String,
    description:
      'Account that activated. A plain identifier with no relationship, so the record survives the account. Null when the system activated.',
  })
  accountId?: string;

  @ApiProperty({
    type: String,
    description:
      'Copy of the username of that account at the time. Null when the system activated.',
  })
  accountUsername?: string;

  @ApiProperty({
    type: String,
    description:
      'Battery the person relied on. Null when none compared the version. Restricted, so that neither the record loses this reference nor the battery disappears under it: deleting the draft a referenced battery tested is refused.',
    example: '4b598499-2d74-5c6a-b775-78582f41def0',
  })
  batteryRunId?: string;

  @ApiProperty({
    type: () => ToolsAgentBatteryRunDto,
    description: 'ToolsAgentBatteryRun [input here api field description]',
  })
  batteryRun?: WrapperType<ToolsAgentBatteryRunDto>;

  @ApiProperty({
    type: String,
    description:
      'Written reason, demanded when no battery compared the version with the active one or a field got worse. Null otherwise.',
  })
  reason?: string;

  @ApiProperty({
    type: String,
    description: 'Instant the activation record was created. Set automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last change of the activation record. Set automatically.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Column required by the module contract. Not used: a delete removes the row.',
  })
  deletedAt?: string;
}
