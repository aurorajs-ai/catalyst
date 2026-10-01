/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationCreateRulesEngineActionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the action. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the rule this action belongs to. Fixed at creation (createOnly): the action type check compares against the rule's entity, so the rule cannot change underneath it.",
    example: 'fd114cf8-aab3-5ceb-8c2a-f6e7f73452db',
  })
  ruleId: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the action type that runs. It must belong to the same entity as the action's rule; the create and update-by-id handlers reject an action type of another entity.",
    example: '675434bb-b180-54c2-a906-7429831baced',
  })
  actionTypeId: string;

  @ApiProperty({
    type: Object,
    description:
      'Opaque, action-owned configuration (for example the stateCode of MOVE_TO_STATE or the destination code of a mail action). The rules engine stores it and hands it to the action handler exactly as sent, without reading, validating or migrating its content; a bad parameter fails its own action at evaluation and the result says why. This is NOT the "foreign aggregate ids in jsonb" case the schema rule warns about: it holds codes (a state code, a destination code, a field code), never foreign aggregate ids, because the engine never interprets it. NULL means the action takes no parameters.',
  })
  parameters?: any;

  @ApiProperty({
    type: Number,
    description:
      'Execution order of the action among the actions of its rule. Ascending; ties run by creation order (rowId).',
  })
  sort: number;
}
