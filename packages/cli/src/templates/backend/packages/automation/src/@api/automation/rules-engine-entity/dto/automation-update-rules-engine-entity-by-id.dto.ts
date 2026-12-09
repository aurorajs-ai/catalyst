/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineEntityByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the rules-engine entity. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Human-readable name of the entity shown in the admin screens. Seeded by the consumer's registration and freely editable afterwards: once the row exists the registration never overwrites it.",
  })
  label?: string;
}
