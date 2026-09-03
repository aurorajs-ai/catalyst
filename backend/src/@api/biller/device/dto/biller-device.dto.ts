/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCustomerDto } from '@api/biller/customer';
import { BillerPromotionDto } from '@api/biller/promotion';
import { BillerTariffDto } from '@api/biller/tariff';
import { BillerTransitDto } from '@api/biller/transit';
import { BillerDeviceFeeModeEnum, BillerDeviceStatusEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerDeviceDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the device. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the device, used for human-readable references andordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'The customer this device is registered to. A device always belongs to exactly one customer.',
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
      'CRM identifier for the device (e.g. "A1".."A18" in the delivered dataset), resolved by theimport change against transit and promotion rows that reference it by this code.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'The tariff this device bills against, chosen from the tariff master rather than typed as anamount on the device. Nullable: a device may carry no tariff, e.g. before assignment fromthe CRM face.',
    example: '05e3a494-f8b6-542b-9323-e3ad10566610',
  })
  tariffId?: string;

  @ApiProperty({
    type: () => BillerTariffDto,
    description: 'BillerTariff [input here api field description]',
  })
  tariff?: BillerTariffDto;

  @ApiProperty({
    enum: BillerDeviceFeeModeEnum,
    description:
      'ANNUAL: charged its full yearly fee on the `deliveredAt` anniversary, no proration.PAY_PER_USE: charged per the `payPerUseFrom`/`payPerUseTo` window instead. Editable afterregistration; the value is the single first-level discriminator of how the subscription feeis charged.',
  })
  feeMode: BillerDeviceFeeModeEnum;

  @ApiProperty({
    type: String,
    description:
      'Serial number printed on the physical device (PAN) and on the invoice, distinct from theinternal `code`.',
  })
  serialNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'Vehicle licence plate the device is mounted on. Optional: some devices are not yetassociated with a specific vehicle.',
  })
  licensePlate?: string;

  @ApiProperty({
    enum: BillerDeviceStatusEnum,
    description:
      'Subscription lifecycle, independent of the transits already recorded against the device.ACTIVE: currently billable. INACTIVE: deregistered, see `deregisteredAt`; its transits remainreadable and linked.',
  })
  status: BillerDeviceStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Date the device was delivered to the customer. This is the annual-fee anniversary — themonth and day an `ANNUAL` device is charged its full yearly fee — and stays fixed acrossevery later edit to licence plate, tariff or status.',
  })
  deliveredAt: string;

  @ApiProperty({
    type: String,
    description:
      "Date the device was deregistered. Null while active; setting it does not delete or detachthe device's transits.",
  })
  deregisteredAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Start of the period during which the `PAY_PER_USE` modality applies, kept explicit andauditable regardless of the current `feeMode`.',
  })
  payPerUseFrom?: string;

  @ApiProperty({
    type: String,
    description:
      'End of the pay-per-use period. Null means the window is still open — not that pay-per-usenever applied.',
  })
  payPerUseTo?: string;

  @ApiProperty({
    type: () => [BillerPromotionDto],
    description:
      "Promotions bound to this device. Navigation only (design.md D10); a device may accumulateseveral promotions with overlapping validity windows, and choosing which one applies is thebilling engine's decision, not a model constraint.",
  })
  promotions?: BillerPromotionDto[];

  @ApiProperty({
    type: () => [BillerTransitDto],
    description: 'Transits recorded against this device. Navigation only (design.md D10).',
  })
  transits?: BillerTransitDto[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when the device record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the device record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded fromnormal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
