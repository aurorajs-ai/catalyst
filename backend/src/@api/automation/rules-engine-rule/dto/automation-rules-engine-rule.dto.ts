/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import { AutomationRulesEngineActionDto } from '@api/automation/rules-engine-action/index.js';
import { AutomationRulesEngineConditionDto } from '@api/automation/rules-engine-condition/index.js';
import { AutomationRulesEngineEntityDto } from '@api/automation/rules-engine-entity/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineRuleDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the rule. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all rule records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the rules-engine entity this rule evaluates. Fixed at creation (createOnly): moving a rule to another entity would leave its conditions and actions pointing at the old entity's catalog.",
    example: '43ec377f-a5d5-5210-b953-af167d4b8916',
  })
  entityId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineEntityDto,
    description: 'AutomationRulesEngineEntity [input here api field description]',
  })
  entity?: WrapperType<AutomationRulesEngineEntityDto>;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the rule shown in the admin screens and in the evaluation result.',
  })
  name: string;

  @ApiProperty({
    type: Number,
    description:
      'Evaluation order of the rule among the rules of its entity. Ascending: the lowest number runs first, and ties run by creation order (rowId). The order is semantic, not cosmetic: a rule sees the effects of the actions of the rules before it.',
  })
  priority: number;

  @ApiProperty({
    type: Boolean,
    description:
      'False takes the rule out of every evaluation: it is neither evaluated nor reported. Lets the client switch a rule off without deleting its conditions and actions.',
  })
  isActive: boolean;

  @ApiProperty({
    type: () => [AutomationRulesEngineConditionDto],
    description:
      "One-to-many navigation to the conditions of the rule, edited from the rule's own detail screen. The rule matches when every condition holds; a rule with no conditions always matches.",
  })
  conditions?: WrapperType<AutomationRulesEngineConditionDto>[];

  @ApiProperty({
    type: () => [AutomationRulesEngineActionDto],
    description:
      "One-to-many navigation to the actions of the rule, edited from the rule's own detail screen. When the rule matches, its actions run one at a time by ascending sort, then creation order.",
  })
  actions?: WrapperType<AutomationRulesEngineActionDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the rule was created. Automatically set by the system. Part of the audit trail.',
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
