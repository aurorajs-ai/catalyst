/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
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
      'Human-readable name of the rule shown in the admin screens and in the evaluation result.',
  })
  name?: string;

  @ApiProperty({
    type: Number,
    description:
      'Evaluation order of the rule among the rules of its entity. Ascending: the lowest number runs first, and ties run by creation order (rowId). The order is semantic, not cosmetic: a rule sees the effects of the actions of the rules before it.',
  })
  priority?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'False takes the rule out of every evaluation: it is neither evaluated nor reported. Lets the client switch a rule off without deleting its conditions and actions.',
  })
  isActive?: boolean;
}
