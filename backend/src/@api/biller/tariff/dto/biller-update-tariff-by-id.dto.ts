/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffFeeModeEnum } from '@api/graphql';
import { ApiProperty } from '@nestjs/swagger';

export class BillerUpdateTariffByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the tariff. UUID v4 format. The seeder assigns fixed UUIDs to its defaults so a re-created database reproduces the same ids.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Unique commercial plan code (e.g. "O387", "O4" in the delivered dataset) that identifies this tariff across the panel and the import.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the tariff (e.g. "Cuota anual"), the value shown throughout the panel.',
  })
  name?: string;

  @ApiProperty({
    type: Number,
    description:
      'Base fee amount, editable from the panel at any time. Later billing periods read this value, never a copy taken at device-assignment time.',
  })
  feeAmount?: number;

  @ApiProperty({
    enum: BillerTariffFeeModeEnum,
    description:
      "Which of a device's two fee modes this tariff prices. Matched against `device.feeMode` by the billing engine, not enforced as a foreign-key constraint here.",
  })
  feeMode?: BillerTariffFeeModeEnum;

  @ApiProperty({
    type: String,
    description: "Date from which this tariff's amount applies.",
  })
  validFrom?: string;

  @ApiProperty({
    type: String,
    description:
      "Date until which this tariff's amount applies. Null means the tariff is valid indefinitely from `validFrom` — an open-ended tariff has no end of validity.",
  })
  validTo?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the tariff is currently eligible to apply. Clearing it deactivates the plan without deleting it or detaching the devices assigned to it — it stays in the list, flagged inactive.',
  })
  isActive?: boolean;
}
