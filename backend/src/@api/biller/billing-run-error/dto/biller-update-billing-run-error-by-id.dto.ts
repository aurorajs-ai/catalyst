/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunErrorStageEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateBillingRunErrorByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the error record. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'The run this error was recorded against.',
    example: 'c20effde-ef37-5768-b7b6-96b26807d27e',
  })
  billingRunId?: string;

  @ApiProperty({
    enum: BillerBillingRunErrorStageEnum,
    description: "Which of the run's six queue stages the dead-lettered job belonged to.",
  })
  stage?: BillerBillingRunErrorStageEnum;

  @ApiProperty({
    type: String,
    description:
      'The customer the job was processing when it exhausted its retries. Null for a sync or cycle job, neither of which processes a single customer.',
    example: 'adcb6314-b949-558f-a686-d0c8241ba371',
  })
  customerId?: string;

  @ApiProperty({
    type: String,
    description:
      "Queue job id of the exhausted attempt, used to correlate this record with the queue backend's own history while it still retains it.",
  })
  jobId?: string;

  @ApiProperty({
    type: Number,
    description: 'Number of attempts the job made before it was recorded as dead-lettered.',
  })
  attempts?: number;

  @ApiProperty({
    type: String,
    description: "Error message captured from the job's last exhausted attempt.",
  })
  error?: string;

  @ApiProperty({
    type: String,
    description:
      "When this error was recorded, set by the worker's failed hook at the moment the job exhausted its retries.",
  })
  recordedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'When an operator last requested a retry of this error. Null until a retry is requested.',
  })
  retriedAt?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether a retry of this error has since succeeded. Set only when the retried customer job completes successfully.',
  })
  isResolved?: boolean;
}
