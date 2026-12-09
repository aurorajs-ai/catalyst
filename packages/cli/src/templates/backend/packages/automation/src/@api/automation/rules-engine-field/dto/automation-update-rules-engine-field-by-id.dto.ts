/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineFieldByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the field. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the field shown in the admin screens and in the condition dropdown. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label?: string;
}
