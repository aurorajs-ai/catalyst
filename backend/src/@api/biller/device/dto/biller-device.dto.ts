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
      'Sequential numeric identifier for the device, used for human-readable references and ordering.',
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
      'CRM identifier for the device (e.g. "A1".."A18" in the delivered dataset), resolved by the import change against transit and promotion rows that reference it by this code.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'The tariff this device bills against, chosen from the tariff master rather than typed as an amount on the device. Nullable: a device may carry no tariff, e.g. before assignment from the CRM face.',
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
      'ANNUAL: charged its full yearly fee on the `deliveredAt` anniversary, no proration. PAY_PER_USE: charged per the `payPerUseFrom`/`payPerUseTo` window instead. Editable after registration; the value is the single first-level discriminator of how the subscription fee is charged.',
  })
  feeMode: BillerDeviceFeeModeEnum;

  @ApiProperty({
    type: String,
    description:
      'Serial number printed on the physical device (PAN) and on the invoice, distinct from the internal `code`.',
  })
  serialNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'Vehicle licence plate the device is mounted on. Optional: some devices are not yet associated with a specific vehicle.',
  })
  licensePlate?: string;

  @ApiProperty({
    enum: BillerDeviceStatusEnum,
    description:
      'Subscription lifecycle, independent of the transits already recorded against the device. ACTIVE: currently billable. INACTIVE: deregistered, see `deregisteredAt`; its transits remain readable and linked.',
  })
  status: BillerDeviceStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Date the device was delivered to the customer. This is the annual-fee anniversary — the month and day an `ANNUAL` device is charged its full yearly fee — and stays fixed across every later edit to licence plate, tariff or status.',
  })
  deliveredAt: string;

  @ApiProperty({
    type: String,
    description:
      "Date the device was deregistered. Null while active; setting it does not delete or detach the device's transits.",
  })
  deregisteredAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Start of the period during which the `PAY_PER_USE` modality applies, kept explicit and auditable regardless of the current `feeMode`.',
  })
  payPerUseFrom?: string;

  @ApiProperty({
    type: String,
    description:
      'End of the pay-per-use period. Null means the window is still open — not that pay-per-use never applied.',
  })
  payPerUseTo?: string;

  @ApiProperty({
    type: () => [BillerPromotionDto],
    description:
      "Promotions bound to this device. Navigation only; a device may accumulate several promotions with overlapping validity windows, and choosing which one applies is the billing engine's decision, not a model constraint.",
  })
  promotions?: BillerPromotionDto[];

  @ApiProperty({
    type: () => [BillerTransitDto],
    description:
      'Transits recorded against this device. Navigation only, managed from its own screen.',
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
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
