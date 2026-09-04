/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerDeviceDto } from '@api/biller/device';
import { BillerPromotionRuleTypeEnum, BillerPromotionScopeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerPromotionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the promotion row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Sequential numeric identifier for the promotion row, used for human-readable references and ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Commercial promotion code (e.g. "O387", "O4"). Deliberately indexed but NOT unique: the same code is bound to several devices, each with its own row and its own validity window.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'The device this promotion applies to. Every promotion belongs to exactly one device; there is no shared promotion entity to link, because a promotion row already carries its own device-scoped validity window.',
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
      "Commercial description of the promotion, resolved by the import change from the source's promotion catalogue. Empty when the source has no matching description for the code.",
  })
  description?: string;

  @ApiProperty({
    enum: BillerPromotionScopeEnum,
    description:
      "DEVICE: the promotion discounts the device's subscription fee. SERVICE: the promotion discounts one-off services consumed with this device, resolved by the billing engine against `service.deviceCode` — a text comparison, not a join.",
  })
  scope: BillerPromotionScopeEnum;

  @ApiProperty({
    enum: BillerPromotionRuleTypeEnum,
    description:
      "PERCENTAGE: discount `ruleValue` percent. FIXED_AMOUNT: discount `ruleValue` as a fixed amount. FREE: the fee is waived, `ruleValue` unused. FORCE_PAY_PER_USE: the device is billed as pay-per-use regardless of its `feeMode`, `ruleValue` unused. Named `ruleType`/`ruleValue` rather than bare `rule`/`value` because `rule` alone collides conceptually with Postgres' legacy RULE object.",
  })
  ruleType: BillerPromotionRuleTypeEnum;

  @ApiProperty({
    type: Number,
    description:
      'Percentage or fixed amount the `ruleType` applies, in the same column: a percentage like `30` or a fixed amount like `5.00`. Null for `FREE` and `FORCE_PAY_PER_USE`, which need no value.',
  })
  ruleValue?: number;

  @ApiProperty({
    type: String,
    description: "Start of the promotion's validity window, inclusive.",
  })
  startsAt: string;

  @ApiProperty({
    type: String,
    description:
      "End of the promotion's validity window, inclusive. Null means the window has no end — not that the promotion never applies. The source's sentinel `2099-12-31` is mapped to null by the import change.",
  })
  endsAt?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the promotion is currently eligible to apply. Clearing it deactivates the promotion without deleting it — it stays in the list, flagged inactive.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the promotion record was created. Set automatically by the system.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the promotion record. Set automatically by the system.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means the record is active; when set, it is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
