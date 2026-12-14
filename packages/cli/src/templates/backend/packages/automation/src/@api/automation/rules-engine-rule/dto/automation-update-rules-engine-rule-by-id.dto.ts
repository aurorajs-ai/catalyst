/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineRuleByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the rule. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the rule shown in the admin screens and in the evaluation result. Generated from the name of its definition.',
  })
  name?: string;

  @ApiProperty({
    type: Number,
    description:
      'Order of the rule among the rules of its entity. Ascending: the lowest number is collected first and its actions are applied first, and ties go by creation order (rowId). No rule sees the effect of the actions of another rule in the same evaluation: the order decides which actions are applied first and where a rule flagged to stop cuts the collection. Derived, never typed: every save and reorder renumbers the whole entity in steps of 10 from the position of the definition and then of the row.',
  })
  priority?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'False takes the rule out of every evaluation: it is neither evaluated nor reported. Copied from the active flag of its row, so the client switches a rule off by switching its row off.',
  })
  isActive?: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'True makes a matching rule end the collection: no rule of later priority is evaluated. The collected rules, this one included, still apply their actions whatever their outcome. A rule that does not match, or is inactive, stops nothing. Copied from the `isStopsEvaluation` flag of its row, like `isActive`.',
  })
  isStopsEvaluation?: boolean;
}
