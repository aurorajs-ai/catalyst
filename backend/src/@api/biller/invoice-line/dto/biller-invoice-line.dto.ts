/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerDeviceDto } from '@api/biller/device';
import { BillerInvoiceDto } from '@api/biller/invoice';
import { ApiProperty } from '@nestjs/swagger';

export class BillerInvoiceLineDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the invoice line. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the invoice line, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'The invoice this line belongs to.',
    example: '3a9ccda5-d037-5044-83c2-ca4e0aa7eeae',
  })
  invoiceId: string;

  @ApiProperty({
    type: () => BillerInvoiceDto,
    description: 'BillerInvoice [input here api field description]',
  })
  invoice?: BillerInvoiceDto;

  @ApiProperty({
    type: String,
    description:
      'Human-readable description of what this line prices, printed on the invoice detail.',
  })
  concept: string;

  @ApiProperty({
    type: String,
    description:
      'The device this line prices, if any. Null for a line composed from a one-off service or charge, neither of which is tied to a single device.',
    example: '4137bd16-33db-5d72-af17-cff410deb118',
  })
  deviceId?: string;

  @ApiProperty({
    type: () => BillerDeviceDto,
    description: 'BillerDevice [input here api field description]',
  })
  device?: BillerDeviceDto;

  @ApiProperty({
    type: Number,
    description:
      "How many devices this line's amount was computed over, for a concept several devices share under one grouped line.",
  })
  deviceCount: number;

  @ApiProperty({
    type: Number,
    description:
      "Quantity this line's amount was computed over — a count of transits, a number of days, or 1 for a flat fee.",
  })
  quantity: number;

  @ApiProperty({
    type: Number,
    description: 'Amount of this line before tax.',
  })
  netAmount: number;

  @ApiProperty({
    type: Number,
    description: 'Tax rate applied to this line, e.g. 0.2100.',
  })
  taxRate: number;

  @ApiProperty({
    type: Number,
    description: 'Amount of this line including tax.',
  })
  grossAmount: number;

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

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the invoice line record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the invoice line record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
