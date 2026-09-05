/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStageStageEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateBillingRunStageByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the stage row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'The run this stage row belongs to. A run produces at most one row per stage.',
    example: 'c20effde-ef37-5768-b7b6-96b26807d27e',
  })
  billingRunId?: string;

  @ApiProperty({
    enum: BillerBillingRunStageStageEnum,
    description: "Which of the run's six queue stages this row counts.",
  })
  stage?: BillerBillingRunStageStageEnum;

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
}
