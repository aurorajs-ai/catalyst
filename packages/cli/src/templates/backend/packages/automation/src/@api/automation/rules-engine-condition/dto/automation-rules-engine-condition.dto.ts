/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineFieldDto } from '@api/automation/rules-engine-field/index.js';
import { AutomationRulesEngineOperatorDto } from '@api/automation/rules-engine-operator/index.js';
import { AutomationRulesEngineRuleDto } from '@api/automation/rules-engine-rule/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineConditionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the condition. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all condition records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the rule this condition belongs to. Fixed at creation (createOnly): the field check compares against the rule's entity, so the rule cannot change underneath it.",
    example: 'fd114cf8-aab3-5ceb-8c2a-f6e7f73452db',
  })
  ruleId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineRuleDto,
    description: 'AutomationRulesEngineRule [input here api field description]',
  })
  rule?: WrapperType<AutomationRulesEngineRuleDto>;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the field the condition reads. It must belong to the same entity as the condition's rule; saving the definition rejects a field of another entity.",
    example: '79bdf207-718a-5074-9172-f725284ac8f8',
  })
  fieldId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineFieldDto,
    description: 'AutomationRulesEngineField [input here api field description]',
  })
  field?: WrapperType<AutomationRulesEngineFieldDto>;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the operator that compares the field's value with the condition value. Its valueKind decides whether the value is required (SINGLE), the values are required (LIST) or neither is allowed (NONE).",
    example: '21e24127-dae5-55b4-9d51-58bf2a7b95e2',
  })
  operatorId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineOperatorDto,
    description: 'AutomationRulesEngineOperator [input here api field description]',
  })
  operator?: WrapperType<AutomationRulesEngineOperatorDto>;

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

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the condition was created. Automatically set by the system. Part of the audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Deletes in this platform are physical and no code reads or writes this column.',
  })
  deletedAt?: string;
}
