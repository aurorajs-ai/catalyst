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
      'The run this remittance was produced from. A run can hold more than one remittance, since a new one is produced once the earlier one has already been sent.',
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
      'Lifecycle state of the remittance. GENERATED means it is still open for invoices to join it; SENT means the SEPA file has already gone out and no further invoice can join it.',
  })
  status?: BillerRemittanceStatusEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'Set when the run had one or more dead-lettered jobs at the moment the invoice stage closed. A customer retried successfully afterwards joins this remittance while it is still open, or lands in a new remittance for the same run once this one has already been sent.',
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
