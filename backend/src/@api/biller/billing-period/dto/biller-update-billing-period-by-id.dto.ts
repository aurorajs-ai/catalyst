/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateBillingPeriodByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the period registry row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'The period this row registers, in AAAAMM format. Unique: this is also the concurrency control that stops two simultaneous launches from both taking the same period.',
  })
  period?: string;

  @ApiProperty({
    type: String,
    description:
      'The run that currently holds this period, whether still in progress or already completed.',
    example: '4c78a5c3-77a4-5ca7-9bf3-5812cdc63f24',
  })
  currentBillingRunId?: string;

  @ApiProperty({
    type: String,
    description:
      'Null while the run for this period is still in progress; set once that run reaches a completed outcome. A launch against a period whose billedAt is set is refused as already billed.',
  })
  billedAt?: string;
}
