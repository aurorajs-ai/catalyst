/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateChargeByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the charge. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'The customer this charge is issued against. Every charge belongs to exactly one customer.',
    example: 'adcb6314-b949-558f-a686-d0c8241ba371',
  })
  customerId?: string;

  @ApiProperty({
    type: String,
    description:
      'The device this charge relates to, if any. Nullable: a charge against a customer with no device selected is a valid record (e.g. a one-off service fee unrelated to any toll tag).',
    example: '4137bd16-33db-5d72-af17-cff410deb118',
  })
  deviceId?: string;

  @ApiProperty({
    type: String,
    description:
      'Free-text description of what the charge is for, entered by the operator issuing it.',
  })
  concept?: string;

  @ApiProperty({
    type: Number,
    description: 'Amount to be charged.',
  })
  amount?: number;

  @ApiProperty({
    type: String,
    description:
      'Date the operator assigns the charge to. This is what decides which billing period picks the charge up, regardless of when the row was created.',
  })
  chargedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Null while the charge is pending, set once a billing run has taken it into an invoice. Read-only: the property is absent from create/update inputs and a payload carrying it is rejected, naming the field — only the backend may set it going forward.',
  })
  billedAt?: string;
}
