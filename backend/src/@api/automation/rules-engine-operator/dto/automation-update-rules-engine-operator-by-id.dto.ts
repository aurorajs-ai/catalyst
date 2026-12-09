/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineOperatorByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the operator. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the operator shown in the condition dropdown. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label?: string;
}
