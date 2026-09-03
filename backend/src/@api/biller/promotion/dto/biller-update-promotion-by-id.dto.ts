/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotionRuleTypeEnum, BillerPromotionScopeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdatePromotionByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the promotion row. UUID v4 format, generated automatically oncreation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Commercial promotion code (e.g. "O387", "O4"). Deliberately indexed but NOT unique(design.md D2): the same code is bound to several devices, each with its own row and its ownvalidity window.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'The device this promotion applies to. Every promotion belongs to exactly one device; thereis no shared promotion entity to link, because a promotion row already carries its owndevice-scoped validity window (design.md D2).',
    example: '4137bd16-33db-5d72-af17-cff410deb118',
  })
  deviceId?: string;

  @ApiProperty({
    type: String,
    description:
      "Commercial description of the promotion, resolved by the import change from the source'spromotion catalogue. Empty when the source has no matching description for the code.",
  })
  description?: string;

  @ApiProperty({
    enum: BillerPromotionScopeEnum,
    description:
      "DEVICE: the promotion discounts the device's subscription fee. SERVICE: the promotiondiscounts one-off services consumed with this device (resolved by the billing engine against`service.deviceCode`, design.md D3 — a text comparison, not a join).",
  })
  scope?: BillerPromotionScopeEnum;

  @ApiProperty({
    enum: BillerPromotionRuleTypeEnum,
    description:
      "PERCENTAGE: discount `ruleValue` percent. FIXED_AMOUNT: discount `ruleValue` as a fixedamount. FREE: the fee is waived, `ruleValue` unused. FORCE_PAY_PER_USE: the device is billedas pay-per-use regardless of its `feeMode`, `ruleValue` unused. Named `ruleType`/`ruleValue`rather than bare `rule`/`value` (design.md D9) because `rule` alone collides conceptuallywith Postgres' legacy RULE object.",
  })
  ruleType?: BillerPromotionRuleTypeEnum;

  @ApiProperty({
    type: Number,
    description:
      'Percentage or fixed amount the `ruleType` applies, in the same column (design.md D5): apercentage like `30` or a fixed amount like `5.00`. Null for `FREE` and`FORCE_PAY_PER_USE`, which need no value.',
  })
  ruleValue?: number;

  @ApiProperty({
    type: String,
    description: "Start of the promotion's validity window, inclusive.",
  })
  startsAt?: string;

  @ApiProperty({
    type: String,
    description:
      "End of the promotion's validity window, inclusive. Null means the window has no end — notthat the promotion never applies. The source's sentinel `2099-12-31` is mapped to null by theimport change.",
  })
  endsAt?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the promotion is currently eligible to apply. Clearing it deactivates the promotionwithout deleting it — it stays in the list, flagged inactive.',
  })
  isActive?: boolean;
}
