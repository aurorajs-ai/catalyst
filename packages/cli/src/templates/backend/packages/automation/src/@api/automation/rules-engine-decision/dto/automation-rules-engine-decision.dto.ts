/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineEntityDto } from '@api/automation/rules-engine-entity/index.js';
import { IamAccountDto } from '@api/iam/account/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineDecisionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the decision. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and as the tie-breaker when two decisions share an instant: insertion order. Unique across all decision records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the rules-engine entity the item was evaluated as. A real foreign key: catalog entities are never deleted, so a decision always resolves its entity.',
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
      "Identifier of the consumer's row that was evaluated. A soft reference: it points into the consumer's own table, which the engine cannot know, so it carries no relationship and no foreign key. It stays valid after the item is deleted.",
  })
  itemId: string;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the iam account that caused the evaluation, as the consumer passed it. NULL when the system acted. Has a relationship to the iam account so a decision can show who acted, but deliberately NO foreign key (avoidConstraint): the record must survive the deletion of an account, and the relationship then resolves to null. Only the engine writes it.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: String,
    description:
      "SHA-256 (64 hexadecimal characters) of a canonical serialization of the active rules the evaluation loaded: rule, definition and definition row ids, priority, stop flag, and each condition's field, operator and operands and each action's type, order and parameters. Equal content gives an equal hash whatever the row ids of conditions and actions or the order the rules were read, and the rule name does not count. It identifies the content of the decision table that ran, without storing a version.",
  })
  contentHash: string;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the matching rule flagged to stop the evaluation that ended the collection. NULL when every active rule was processed. Deliberately NO relationship and NO foreign key: the rule may be deleted by a later save of its definition, and the decision must survive; it is a reference for reading, never resolved by a join.',
  })
  stoppedAtRuleId?: string;

  @ApiProperty({
    type: Object,
    description:
      'Map from field code to the value of every field resolved during the step, by a condition or by an action (a line field holds the list of its positions). A field whose resolution failed does not appear, and a field resolved to nothing is stored as null. Deliberate frozen snapshot, not synced with anything (category 2 of the JSONB rule: the record of what was true when the decision was taken): later changes of the data do not change it, and that drift is the purpose of the record. It holds codes and values, never foreign aggregate ids to be resolved.',
  })
  facts: any;

  @ApiProperty({
    type: Object,
    description:
      'Array with one element per evaluated rule, in evaluation order, each with ruleId, definitionId, definitionRowId, ruleName, priority, isMatched, its conditions (fieldCode, operatorCode, value, values, outcome, error) and its actions (actionTypeCode, sort, parameters, status, output, error). Deliberate frozen snapshot, not synced with anything (category 2 of the JSONB rule): later edits of the rules do not change it, and that drift is the feature. The rule, definition and definition row ids are references for reading, never resolved by a join. Condition and action ids are deliberately absent: every save of a definition recreates them, so they would point nowhere after the next save. The fact each condition read is in facts, found by its fieldCode.',
  })
  rules: any;

  @ApiProperty({
    type: String,
    description:
      'Instant of the evaluation. Automatically set when the row is written, which happens in the same transaction as the actions it describes.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. Decisions are append-only, so it always equals createdAt. Kept for schema consistency.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Decisions are never deleted and no code reads or writes this column.',
  })
  deletedAt?: string;
}
