/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerDeviceDto } from '@api/biller/device';
import { BillerTransitBusinessLineEnum, BillerTransitEventTypeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerTransitDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the transit. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the transit, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Source transaction identifier (`id_transaccion`), trimmed before comparison because the source file right-pads it. The natural key that stops the same source transaction from ever being loaded twice.',
  })
  externalId: string;

  @ApiProperty({
    type: String,
    description:
      'The device this transit was recorded against, resolved by the import change against `device.code`.',
    example: '4137bd16-33db-5d72-af17-cff410deb118',
  })
  deviceId: string;

  @ApiProperty({
    type: () => BillerDeviceDto,
    description: 'BillerDevice [input here api field description]',
  })
  device?: BillerDeviceDto;

  @ApiProperty({
    type: String,
    description:
      'The customer this transit is invoiced to, resolved by the import change against `customer.code`. Kept as a direct reference so invoice grouping needs no join through the device.',
    example: 'adcb6314-b949-558f-a686-d0c8241ba371',
  })
  customerId: string;

  @ApiProperty({
    type: () => BillerCustomerDto,
    description: 'BillerCustomer [input here api field description]',
  })
  customer?: BillerCustomerDto;

  @ApiProperty({
    enum: BillerTransitEventTypeEnum,
    description:
      'CHARGE: a normal toll transit. CREDIT: a highway rebate or subsidy, stored with its amounts as delivered — including a zero tax rate when supplied — with no sign correction applied.',
  })
  eventType: BillerTransitEventTypeEnum;

  @ApiProperty({
    enum: BillerTransitBusinessLineEnum,
    description:
      "HIGHWAY / OTHER discriminator the pay-per-use fee rule keys off directly: a monthly fee is due only in a month with at least one HIGHWAY transit. A two-value enum on purpose — the source's `id_linea_negocio_transaccion` is `1` for every delivered row, so a wider taxonomy would be invented, not observed. The import maps `1` to HIGHWAY and anything else to OTHER.",
  })
  businessLine: BillerTransitBusinessLineEnum;

  @ApiProperty({
    type: String,
    description:
      'When the transit happened (`Fecha_Transaccion`), the instant the billing engine groups into an invoice period.',
  })
  occurredAt: string;

  @ApiProperty({
    type: String,
    description: 'Free-text description of the transit as supplied by the concessionaire.',
  })
  description?: string;

  @ApiProperty({
    type: Number,
    description:
      'Base amount before tax and discount, exactly as delivered by the concessionaire. Never recomputed or overwritten by any biller operation.',
  })
  baseAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Discount amount already applied by the concessionaire, exactly as delivered. Never recomputed or overwritten.',
  })
  discountAmount: number;

  @ApiProperty({
    type: Number,
    description:
      "Tax rate applied to the transit (e.g. `0.2100`), exactly as delivered. Four decimal places, the same precision the PRD's `numeric(5,4)` uses. Never recomputed.",
  })
  taxRate: number;

  @ApiProperty({
    type: Number,
    description: 'Amount before tax, exactly as delivered. Never recomputed or overwritten.',
  })
  netAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Amount including tax, exactly as delivered. Never recomputed or overwritten — the biller aggregates transits into invoices, it does not revalue them.',
  })
  grossAmount: number;

  @ApiProperty({
    type: String,
    description:
      "Toll entry point (`Entrada_Transito`), kept under the source's own invoice-detail vocabulary rather than renamed.",
  })
  entry?: string;

  @ApiProperty({
    type: String,
    description:
      "Route travelled (`Recorrido_Transaccion`), kept under the source's own invoice-detail vocabulary rather than renamed.",
  })
  route?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the transit record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the transit record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
