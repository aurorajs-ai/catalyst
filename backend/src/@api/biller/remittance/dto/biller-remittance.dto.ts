/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { BillerInvoiceDto } from '@api/biller/invoice';
import { BillerRemittanceStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerRemittanceDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the remittance. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the remittance, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'The run this remittance was produced from. A run produces at most one remittance.',
    example: 'c20effde-ef37-5768-b7b6-96b26807d27e',
  })
  billingRunId: string;

  @ApiProperty({
    type: () => BillerBillingRunDto,
    description: 'BillerBillingRun [input here api field description]',
  })
  billingRun?: BillerBillingRunDto;

  @ApiProperty({
    type: String,
    description: 'The period this remittance covers, in AAAAMM format.',
  })
  period: string;

  @ApiProperty({
    enum: BillerRemittanceStatusEnum,
    description:
      'Lifecycle state of the remittance. GENERATED is the only state this change produces; writing the SEPA file is a later change.',
  })
  status: BillerRemittanceStatusEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'Set when the run had one or more dead-lettered jobs at the moment the invoice stage closed. A customer retried successfully afterwards still joins this remittance rather than producing a second one.',
  })
  isPartial: boolean;

  @ApiProperty({
    type: Number,
    description: 'Number of invoices collected into this remittance.',
  })
  invoiceCount: number;

  @ApiProperty({
    type: Number,
    description: 'Sum of the gross totals of every invoice collected into this remittance.',
  })
  totalAmount: number;

  @ApiProperty({
    type: String,
    description: 'When this remittance was generated.',
  })
  generatedAt: string;

  @ApiProperty({
    type: () => [BillerInvoiceDto],
    description:
      "Invoices collected into this remittance. Navigation only, managed from the invoice's own screen.",
  })
  invoices?: BillerInvoiceDto[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the remittance record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the remittance record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
