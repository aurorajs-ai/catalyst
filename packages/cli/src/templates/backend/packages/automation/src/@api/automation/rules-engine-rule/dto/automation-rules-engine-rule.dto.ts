/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineActionDto } from '@api/automation/rules-engine-action/index.js';
import { AutomationRulesEngineConditionDto } from '@api/automation/rules-engine-condition/index.js';
import { AutomationRulesEngineDefinitionRowDto } from '@api/automation/rules-engine-definition-row/index.js';
import { AutomationRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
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
      'Foreign key to the decision table this rule was generated from. Written only when the definition is saved and fixed at creation (createOnly): a rule never moves to another table. It lets the evaluator group rules by definition and lets a definition delete cascade to its rules.',
    example: 'd1541efc-2742-5d46-8365-c17661455ec6',
  })
  definitionId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineDefinitionDto,
    description: 'AutomationRulesEngineDefinition [input here api field description]',
  })
  definition?: WrapperType<AutomationRulesEngineDefinitionDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the one row of the decision table that generated this rule. Unique: a row generates exactly one rule. Written only when the definition is saved and fixed at creation (createOnly).',
    example: 'e56055f7-7dbc-5c1e-bfeb-2c5033f2aada',
  })
  definitionRowId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineDefinitionRowDto,
    description: 'AutomationRulesEngineDefinitionRow [input here api field description]',
  })
  definitionRow?: WrapperType<AutomationRulesEngineDefinitionRowDto>;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the rule shown in the admin screens and in the evaluation result. Generated from the name of its definition.',
  })
  name: string;

  @ApiProperty({
    type: Number,
    description:
      'Order of the rule among the rules of its entity. Ascending: the lowest number is collected first and its actions are applied first, and ties go by creation order (rowId). No rule sees the effect of the actions of another rule in the same evaluation: the order decides which actions are applied first and where a rule flagged to stop cuts the collection. Derived, never typed: every save and reorder renumbers the whole entity in steps of 10 from the position of the definition and then of the row.',
  })
  priority: number;

  @ApiProperty({
    type: Boolean,
    description:
      'False takes the rule out of every evaluation: it is neither evaluated nor reported. Copied from the active flag of its row, so the client switches a rule off by switching its row off.',
  })
  isActive: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'True makes a matching rule end the collection: no rule of later priority is evaluated. The collected rules, this one included, still apply their actions whatever their outcome. A rule that does not match, or is inactive, stops nothing. Copied from the `isStopsEvaluation` flag of its row, like `isActive`.',
  })
  isStopsEvaluation: boolean;

  @ApiProperty({
    type: () => [AutomationRulesEngineConditionDto],
    description:
      'One-to-many navigation to the conditions of the rule, generated from the condition cells of its row. The rule matches when every condition holds; a rule with no conditions always matches.',
  })
  conditions?: WrapperType<AutomationRulesEngineConditionDto>[];

  @ApiProperty({
    type: () => [AutomationRulesEngineActionDto],
    description:
      'One-to-many navigation to the actions of the rule, generated from the action cells of its row. When the rule matches, its actions run one at a time by ascending sort, then creation order.',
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
