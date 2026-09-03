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
      'Sequential numeric identifier for the transit, used for human-readable references andordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Source transaction identifier (`id_transaccion`), trimmed before comparison because thesource file right-pads it. The natural key that stops the same source transaction from everbeing loaded twice.',
  })
  externalId: string;

  @ApiProperty({
    type: String,
    description:
      'The device this transit was recorded against, resolved by the import change against`device.code`.',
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
      'The customer this transit is invoiced to, resolved by the import change against`customer.code`. Kept as a direct reference so invoice grouping needs no join through thedevice.',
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
      'CHARGE: a normal toll transit. CREDIT: a highway rebate or subsidy, stored with its amountsas delivered — including a zero tax rate when supplied — with no sign correction applied.',
  })
  eventType: BillerTransitEventTypeEnum;

  @ApiProperty({
    enum: BillerTransitBusinessLineEnum,
    description:
      "HIGHWAY / OTHER discriminator the pay-per-use fee rule keys off directly: a monthly fee isdue only in a month with at least one HIGHWAY transit. A two-value enum on purpose(design.md D8, assumption A2) — the source's `id_linea_negocio_transaccion` is `1` for everydelivered row, so a wider taxonomy would be invented, not observed. The import maps `1` toHIGHWAY and anything else to OTHER.",
  })
  businessLine: BillerTransitBusinessLineEnum;

  @ApiProperty({
    type: String,
    description:
      'When the transit happened (`Fecha_Transaccion`), the instant the billing engine groups intoan invoice period.',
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
      'Base amount before tax and discount, exactly as delivered by the concessionaire. Neverrecomputed or overwritten by any biller operation (design.md, "Transit amounts are stored asdelivered").',
  })
  baseAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Discount amount already applied by the concessionaire, exactly as delivered. Neverrecomputed or overwritten.',
  })
  discountAmount: number;

  @ApiProperty({
    type: Number,
    description:
      "Tax rate applied to the transit (e.g. `0.2100`), exactly as delivered. Four decimal placesper design.md D5 — the same precision the PRD's `numeric(5,4)` uses. Never recomputed.",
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
      'Amount including tax, exactly as delivered. Never recomputed or overwritten — the billeraggregates transits into invoices, it does not revalue them.',
  })
  grossAmount: number;

  @ApiProperty({
    type: String,
    description:
      "Toll entry point (`Entrada_Transito`), kept under the source's own invoice-detail vocabulary(design.md D9) rather than renamed.",
  })
  entry?: string;

  @ApiProperty({
    type: String,
    description:
      "Route travelled (`Recorrido_Transaccion`), kept under the source's own invoice-detailvocabulary (design.md D9) rather than renamed.",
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
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded fromnormal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
