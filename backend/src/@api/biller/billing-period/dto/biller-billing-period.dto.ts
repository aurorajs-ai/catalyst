/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { ApiProperty } from '@nestjs/swagger';

export class BillerBillingPeriodDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the period registry row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the period registry row, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'The period this row registers, in AAAAMM format. Unique: this is also the concurrency control that stops two simultaneous launches from both taking the same period.',
  })
  period: string;

  @ApiProperty({
    type: String,
    description:
      'The run that currently holds this period, whether still in progress or already completed.',
    example: '4c78a5c3-77a4-5ca7-9bf3-5812cdc63f24',
  })
  currentBillingRunId: string;

  @ApiProperty({
    type: () => BillerBillingRunDto,
    description: 'BillerBillingRun [input here api field description]',
  })
  currentBillingRun?: BillerBillingRunDto;

  @ApiProperty({
    type: String,
    description:
      'Null while the run for this period is still in progress; set once that run reaches a completed outcome. A launch against a period whose billedAt is set is refused as already billed.',
  })
  billedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the period registry row was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the period registry row. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
