/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerDeviceDto } from '@api/biller/device';
import { ApiProperty } from '@nestjs/swagger';

export class BillerChargeDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the charge. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the charge, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'The customer this charge is issued against. Every charge belongs to exactly one customer.',
    example: 'adcb6314-b949-558f-a686-d0c8241ba371',
  })
  customerId: string;

  @ApiProperty({
    type: () => BillerCustomerDto,
    description: 'BillerCustomer [input here api field description]',
  })
  customer?: BillerCustomerDto;

  @ApiProperty({
    type: String,
    description:
      'The device this charge relates to, if any. Nullable: a charge against a customer with no device selected is a valid record (e.g. a one-off service fee unrelated to any toll tag).',
    example: '4137bd16-33db-5d72-af17-cff410deb118',
  })
  deviceId?: string;

  @ApiProperty({
    type: () => BillerDeviceDto,
    description: 'BillerDevice [input here api field description]',
  })
  device?: BillerDeviceDto;

  @ApiProperty({
    type: String,
    description:
      'Free-text description of what the charge is for, entered by the operator issuing it.',
  })
  concept: string;

  @ApiProperty({
    type: Number,
    description: 'Amount to be charged.',
  })
  amount: number;

  @ApiProperty({
    type: String,
    description:
      'Date the operator assigns the charge to. This is what decides which billing period picks the charge up, regardless of when the row was created.',
  })
  chargedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Null while the charge is pending, set once a billing run has taken it into an invoice. Read-only: the property is absent from create/update inputs and a payload carrying it is rejected, naming the field — only the backend may set it going forward.',
  })
  billedAt?: string;

  @ApiProperty({
    type: String,
    description:
      "Null while the charge is pending, set alongside billedAt to the run that took it into an invoice. A customer can move to another cycle between runs, so a date window alone no longer identifies which run billed a charge; cancelling a run reverts exactly the charges that carry its own id, never a sibling cycle's. Read-only: only the backend sets it, and it is cleared back to null when the run that set it is cancelled.",
    example: '28aa1653-2bc2-5b88-b291-a888030bdd1e',
  })
  billedByBillingRunId?: string;

  @ApiProperty({
    type: () => BillerBillingRunDto,
    description: 'BillerBillingRun [input here api field description]',
  })
  billedByBillingRun?: BillerBillingRunDto;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the charge record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the charge record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
