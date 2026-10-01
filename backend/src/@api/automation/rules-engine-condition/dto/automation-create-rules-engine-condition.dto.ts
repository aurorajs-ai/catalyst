/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationCreateRulesEngineConditionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the condition. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the rule this condition belongs to. Fixed at creation (createOnly): the field check compares against the rule's entity, so the rule cannot change underneath it.",
    example: 'fd114cf8-aab3-5ceb-8c2a-f6e7f73452db',
  })
  ruleId: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the field the condition reads. It must belong to the same entity as the condition's rule; the create and update-by-id handlers reject a field of another entity.",
    example: '79bdf207-718a-5074-9172-f725284ac8f8',
  })
  fieldId: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the operator that compares the field's value with the condition value. Its requiresValue flag decides whether the value is required or forbidden.",
    example: '21e24127-dae5-55b4-9d51-58bf2a7b95e2',
  })
  operatorId: string;

  @ApiProperty({
    type: String,
    description:
      'Text the operator compares the fact against (for example "A-1" for EQUALS). Required when the operator takes a value and absent when it does not; an empty string counts as absent. Comparison is by exact text, with no trimming or case folding.',
  })
  value?: string;
}
