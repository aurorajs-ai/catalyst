/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerInvoiceLineDto } from '@api/biller/invoice-line';
import { BillerRemittanceDto } from '@api/biller/remittance';
import { ApiProperty } from '@nestjs/swagger';

export class BillerInvoiceDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the invoice. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the invoice, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'The run that produced this invoice.',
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
    description: 'The customer this invoice is issued to.',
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
      'The period this invoice bills, in AAAAMM format, independent of the date the run happened to execute.',
  })
  period: string;

  @ApiProperty({
    type: String,
    description: 'First calendar day of the billed period.',
  })
  periodStart: string;

  @ApiProperty({
    type: String,
    description: 'Last calendar day of the billed period.',
  })
  periodEnd: string;

  @ApiProperty({
    type: String,
    description: 'Date the invoice was issued.',
  })
  issuedAt: string;

  @ApiProperty({
    type: String,
    description:
      'Date payment is due, computed from issuedAt plus the configured number of due days.',
  })
  dueDate: string;

  @ApiProperty({
    type: String,
    description:
      'Invoice number composed of the prefix, a zero-padded ten-digit sequential value and the month and year of the billed period. Read-only: assigned by the backend from a sequence, no client can supply or change it.',
  })
  number: string;

  @ApiProperty({
    type: String,
    description:
      'Synthetic key computed as the run id, the customer id and the period joined together, enforcing at most one invoice per that combination so a relaunch of the same customer job never duplicates it. Read-only: computed by the backend alone.',
  })
  idempotencyKey: string;

  @ApiProperty({
    type: Number,
    description:
      "Sum of the invoice's lines before tax. Read-only: computed and written by the backend from the calculator's draft.",
  })
  netTotal: number;

  @ApiProperty({
    type: Number,
    description:
      "Total tax amount of the invoice. Read-only: computed and written by the backend from the calculator's draft.",
  })
  taxTotal: number;

  @ApiProperty({
    type: Number,
    description:
      "Total amount of the invoice including tax. Read-only: computed and written by the backend from the calculator's draft.",
  })
  grossTotal: number;

  @ApiProperty({
    type: Boolean,
    description:
      "Set when the invoice's total is negative. A refund-flagged invoice keeps its series and number but is excluded from its run's remittance. Read-only: set by the backend from the calculator's draft.",
  })
  toRefund: boolean;

  @ApiProperty({
    type: String,
    description:
      'The remittance this invoice was collected into. Null until the remittance stage runs, and permanently null for a refund-flagged invoice, which is never collected.',
    example: 'a97a57d3-da11-511f-86fa-4fff7730d5eb',
  })
  remittanceId?: string;

  @ApiProperty({
    type: () => BillerRemittanceDto,
    description: 'BillerRemittance [input here api field description]',
  })
  remittance?: BillerRemittanceDto;

  @ApiProperty({
    type: () => [BillerInvoiceLineDto],
    description:
      'The priced lines of this invoice. Navigation only, composed once by the customer stage and never edited afterwards.',
  })
  lines?: BillerInvoiceLineDto[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when the invoice record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the invoice record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
