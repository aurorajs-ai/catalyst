/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateInvoiceLineByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the invoice line. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'The invoice this line belongs to.',
    example: '3a9ccda5-d037-5044-83c2-ca4e0aa7eeae',
  })
  invoiceId?: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable description of what this line prices, printed on the invoice detail.',
  })
  concept?: string;

  @ApiProperty({
    type: String,
    description:
      'The device this line prices, if any. Null for a line composed from a one-off service or charge, neither of which is tied to a single device.',
    example: '4137bd16-33db-5d72-af17-cff410deb118',
  })
  deviceId?: string;

  @ApiProperty({
    type: Number,
    description:
      "How many devices this line's amount was computed over, for a concept several devices share under one grouped line.",
  })
  deviceCount?: number;

  @ApiProperty({
    type: Number,
    description:
      "Quantity this line's amount was computed over — a count of transits, a number of days, or 1 for a flat fee.",
  })
  quantity?: number;

  @ApiProperty({
    type: Number,
    description: 'Amount of this line before tax.',
  })
  netAmount?: number;

  @ApiProperty({
    type: Number,
    description: 'Tax rate applied to this line, e.g. 0.2100.',
  })
  taxRate?: number;

  @ApiProperty({
    type: Number,
    description: 'Amount of this line including tax.',
  })
  grossAmount?: number;

  @ApiProperty({
    type: String,
    description:
      'Free-text reference to the transit, service or charge row this line was composed from, for traceability. Not a foreign key, because it can point into more than one source table.',
  })
  sourceRef?: string;

  @ApiProperty({
    type: Number,
    description:
      "Sort order for displaying an invoice's lines. Lower numbers appear first. NULL indicates no specific order preference.",
  })
  sort?: number;
}
