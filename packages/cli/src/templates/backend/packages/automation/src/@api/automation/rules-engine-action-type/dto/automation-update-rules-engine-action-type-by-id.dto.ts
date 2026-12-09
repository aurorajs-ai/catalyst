/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineActionTypeByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the action type. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the action type shown in the admin screens and in the action dropdown. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label?: string;
}
