/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineConditionByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the condition. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the field the condition reads. It must belong to the same entity as the condition's rule; saving the definition rejects a field of another entity.",
    example: '79bdf207-718a-5074-9172-f725284ac8f8',
  })
  fieldId?: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the operator that compares the field's value with the condition value. Its valueKind decides whether the value is required (SINGLE), the values are required (LIST) or neither is allowed (NONE).",
    example: '21e24127-dae5-55b4-9d51-58bf2a7b95e2',
  })
  operatorId?: string;

  @ApiProperty({
    type: String,
    description:
      'Text a SINGLE operator compares the fact against (for example "A-1" for EQUALS). Required for a SINGLE operator and absent otherwise; an empty string counts as absent. Comparison is by exact text, with no trimming or case folding.',
  })
  value?: string;

  @ApiProperty({
    type: Array,
    description:
      'List of texts a LIST operator compares the fact against (for example ["A-1", "B-2"] for IN). Required, with at least one element, for a LIST operator and absent otherwise. Each element is compared by exact text, with no trimming or case folding.',
  })
  values?: string[];
}
