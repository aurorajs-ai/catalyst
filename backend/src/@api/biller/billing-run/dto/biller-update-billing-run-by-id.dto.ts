/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunStateEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateBillingRunByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the billing run. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'The period being billed, in AAAAMM format. Several runs of the same period can exist over time, at most one of them vigent.',
  })
  period?: string;

  @ApiProperty({
    type: String,
    description:
      'Billing cycle code the run was launched for, matching the value stored on each customer so the cycle stage selects exactly the customers assigned to it.',
  })
  cycle?: string;

  @ApiProperty({
    enum: BillerBillingRunStateEnum,
    description:
      "Current step of the run's state machine, moving forward through validation and execution to a terminal outcome. A terminal state never moves again.",
  })
  state?: BillerBillingRunStateEnum;

  @ApiProperty({
    type: String,
    description:
      'The account that launched this run, resolved from the authenticated principal at launch time rather than from client input.',
    example: '10f70793-8c49-5367-9e69-1a7503880c45',
  })
  launchedByAccountId?: string;

  @ApiProperty({
    type: String,
    description:
      'Reason the run moved to FAILED, naming the missing parameter or the validation that could not pass. Null for a run that never failed.',
  })
  failureReason?: string;

  @ApiProperty({
    type: String,
    description: 'When the run left CREATED and its validation stage began. Null until then.',
  })
  startedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'When the run reached a completed outcome, successful or with errors. Null while the run is still in progress.',
  })
  finishedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'When the run was moved to CANCELLED by the deletion of its period. Null for a run that was never cancelled.',
  })
  cancelledAt?: string;
}
