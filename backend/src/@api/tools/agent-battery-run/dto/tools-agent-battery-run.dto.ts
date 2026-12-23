/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRunStatusEnum } from '@api/graphql.js';
import { ToolsAgentMajorDto } from '@api/tools/agent-major/index.js';
import { ToolsAgentVersionDto } from '@api/tools/agent-version/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentBatteryRunDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the battery. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing number used for stable sorting and internal ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Major version whose test cases the battery ran.',
    example: '0c54772e-d143-51d3-92bc-195b44227bfc',
  })
  majorId: string;

  @ApiProperty({
    type: () => ToolsAgentMajorDto,
    description: 'ToolsAgentMajor [input here api field description]',
  })
  major?: WrapperType<ToolsAgentMajorDto>;

  @ApiProperty({
    type: String,
    description: 'Version under test. Deleting a draft deletes its batteries.',
    example: '1c5b8a9b-fc12-5677-a7c9-602b1c12ca88',
  })
  candidateVersionId: string;

  @ApiProperty({
    type: () => ToolsAgentVersionDto,
    description: 'ToolsAgentVersion [input here api field description]',
  })
  candidateVersion?: WrapperType<ToolsAgentVersionDto>;

  @ApiProperty({
    type: String,
    description:
      'Version that was active when the battery started, used as the baseline. Null when there was none, and then nothing is compared.',
    example: 'c86d279e-2233-5e36-8e71-5503f90661ff',
  })
  activeVersionId?: string;

  @ApiProperty({
    type: () => ToolsAgentVersionDto,
    description: 'ToolsAgentVersion [input here api field description]',
  })
  activeVersion?: WrapperType<ToolsAgentVersionDto>;

  @ApiProperty({
    type: Number,
    description:
      'Times each case is run with each version: 1, 3 or 5. A field is a hit when most repetitions are, and odd values leave no tie.',
  })
  repetitions: number;

  @ApiProperty({
    type: Number,
    description:
      'Cases a field could lose without counting as a regression, copied from the agent when the battery started so that a later change does not rewrite the verdict.',
  })
  threshold: number;

  @ApiProperty({
    enum: ToolsAgentBatteryRunStatusEnum,
    description:
      'PENDING: waiting for its turn. RUNNING: calls in progress. COMPLETED: every case was processed. FAILED: the battery could not finish.',
  })
  status: ToolsAgentBatteryRunStatusEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'Verdict: false when a field got worse than the threshold or a case had an error. Null until finished and when there was no active version to compare.',
  })
  hasPassed?: boolean;

  @ApiProperty({
    type: String,
    description:
      'Account that started the battery. A plain identifier with no relationship, so the record survives the account. Null when the system started it.',
  })
  accountId?: string;

  @ApiProperty({
    type: String,
    description:
      'Copy of the username of that account at the start. Null when the system started it.',
  })
  accountUsername?: string;

  @ApiProperty({
    type: String,
    description: 'Instant the battery ended. Null while pending or running.',
  })
  finishedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant the battery was created. Set automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last change of the battery. Set automatically.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Column required by the module contract. Not used: a delete removes the row.',
  })
  deletedAt?: string;
}
