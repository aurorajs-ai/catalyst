/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittanceStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateRemittanceByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the remittance. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'The run this remittance was produced from. A run produces at most one remittance.',
    example: 'c20effde-ef37-5768-b7b6-96b26807d27e',
  })
  billingRunId?: string;

  @ApiProperty({
    type: String,
    description: 'The period this remittance covers, in AAAAMM format.',
  })
  period?: string;

  @ApiProperty({
    enum: BillerRemittanceStatusEnum,
    description:
      'Lifecycle state of the remittance. GENERATED is the only state this change produces; writing the SEPA file is a later change.',
  })
  status?: BillerRemittanceStatusEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'Set when the run had one or more dead-lettered jobs at the moment the invoice stage closed. A customer retried successfully afterwards still joins this remittance rather than producing a second one.',
  })
  isPartial?: boolean;

  @ApiProperty({
    type: Number,
    description: 'Number of invoices collected into this remittance.',
  })
  invoiceCount?: number;

  @ApiProperty({
    type: Number,
    description: 'Sum of the gross totals of every invoice collected into this remittance.',
  })
  totalAmount?: number;

  @ApiProperty({
    type: String,
    description: 'When this remittance was generated.',
  })
  generatedAt?: string;
}
