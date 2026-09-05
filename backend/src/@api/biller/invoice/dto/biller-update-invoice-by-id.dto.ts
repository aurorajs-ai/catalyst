/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateInvoiceByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the invoice. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'The run that produced this invoice.',
    example: 'c20effde-ef37-5768-b7b6-96b26807d27e',
  })
  billingRunId?: string;

  @ApiProperty({
    type: String,
    description: 'The customer this invoice is issued to.',
    example: 'adcb6314-b949-558f-a686-d0c8241ba371',
  })
  customerId?: string;

  @ApiProperty({
    type: String,
    description:
      'The period this invoice bills, in AAAAMM format, independent of the date the run happened to execute.',
  })
  period?: string;

  @ApiProperty({
    type: String,
    description: 'First calendar day of the billed period.',
  })
  periodStart?: string;

  @ApiProperty({
    type: String,
    description: 'Last calendar day of the billed period.',
  })
  periodEnd?: string;

  @ApiProperty({
    type: String,
    description: 'Date the invoice was issued.',
  })
  issuedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Date payment is due, computed from issuedAt plus the configured number of due days.',
  })
  dueDate?: string;

  @ApiProperty({
    type: String,
    description:
      'The remittance this invoice was collected into. Null until the remittance stage runs, and permanently null for a refund-flagged invoice, which is never collected.',
    example: 'a97a57d3-da11-511f-86fa-4fff7730d5eb',
  })
  remittanceId?: string;
}
