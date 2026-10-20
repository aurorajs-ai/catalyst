/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-operator.aurora.yaml
 */
import { AutomationRulesEngineOperatorValueKindEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineOperatorDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the operator. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all operator records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Machine identifier of the operator (for example EQUALS). Unique across the engine: it is bound to its comparison function in the registry and referenced by the conditions of the rules, so it is fixed at creation (createOnly).',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the operator shown in the condition dropdown. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label: string;

  @ApiProperty({
    enum: AutomationRulesEngineOperatorValueKindEnum,
    description:
      'What the operator takes as comparison operand: NONE (no value, EXISTS), SINGLE (one value, EQUALS) or LIST (a list of values, IN). The condition create and update-by-id handlers read it to require or forbid the value or the values. readOnly: only the registration writes it, so no client can change what an operator takes. The column default SINGLE exists only so the migration can add the column to existing rows; the backfill and every registration overwrite it.',
  })
  valueKind: AutomationRulesEngineOperatorValueKindEnum;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the operator was created. Automatically set by the system. Part of the audit trail.',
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
