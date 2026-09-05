/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { BillerBillingRunStageStageEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerBillingRunStageDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the stage row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the stage row, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'The run this stage row belongs to. A run produces at most one row per stage.',
    example: 'c20effde-ef37-5768-b7b6-96b26807d27e',
  })
  billingRunId: string;

  @ApiProperty({
    type: () => BillerBillingRunDto,
    description: 'BillerBillingRun [input here api field description]',
  })
  billingRun?: BillerBillingRunDto;

  @ApiProperty({
    enum: BillerBillingRunStageStageEnum,
    description: "Which of the run's six queue stages this row counts.",
  })
  stage: BillerBillingRunStageStageEnum;

  @ApiProperty({
    type: Number,
    description:
      "Number of jobs this stage expects to process. Read-only: only the backend's own workers set this value, before the first job of the stage runs.",
  })
  jobsTotal: number;

  @ApiProperty({
    type: Number,
    description:
      "Number of this stage's jobs that completed successfully. Read-only: incremented atomically by the backend's own workers, never read then written.",
  })
  jobsCompleted: number;

  @ApiProperty({
    type: Number,
    description:
      "Number of this stage's jobs that exhausted every retry and were recorded as errors. Read-only: incremented atomically by the backend's own workers, never read then written.",
  })
  jobsFailed: number;

  @ApiProperty({
    type: Number,
    description:
      "Number of this stage's jobs still awaiting an outcome. Read-only: adjusted atomically by the backend's own workers alongside jobsCompleted or jobsFailed.",
  })
  jobsPending: number;

  @ApiProperty({
    type: String,
    description: "When this stage's first job began. Null until then.",
  })
  startedAt?: string;

  @ApiProperty({
    type: String,
    description:
      "When this stage's pending count reached zero. Null while the stage is still running.",
  })
  finishedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the stage row was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of the last update to the stage row. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
