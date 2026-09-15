/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BillerBillingCycleDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the billing cycle. UUID v4 format. The seeder assigns fixed UUIDs to its defaults (`C01`, `GENERAL`) so a re-created database reproduces the same ids.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the billing cycle, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Unique CRM cycle identifier (e.g. "C01" in the delivered dataset). The natural key every customer and billing run is resolved against; two cycles cannot share it.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description: 'Human-readable name of the cycle, the value shown throughout the panel.',
  })
  name: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the cycle is currently eligible to receive a billing run. Clearing it deactivates the cycle without deleting it or detaching the customers assigned to it — it stays in the list, flagged inactive.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the billing cycle record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the billing cycle record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
