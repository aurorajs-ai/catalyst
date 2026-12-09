/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineActionTypeDto } from '@api/automation/rules-engine-action-type/index.js';
import { AutomationRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
import { AutomationRulesEngineFieldDto } from '@api/automation/rules-engine-field/index.js';
import { AutomationRulesEngineOperatorDto } from '@api/automation/rules-engine-operator/index.js';
import { AutomationRulesEngineDefinitionColumnKindEnum } from '@api/graphql.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineDefinitionColumnDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the column. UUID v4 format, supplied by the client on the save so the cells of the same payload can point at it.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all column records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the definition this column belongs to. Fixed at creation (createOnly): the field and action type checks compare against the definition's entity.",
    example: 'd1541efc-2742-5d46-8365-c17661455ec6',
  })
  definitionId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineDefinitionDto,
    description: 'AutomationRulesEngineDefinition [input here api field description]',
  })
  definition?: WrapperType<AutomationRulesEngineDefinitionDto>;

  @ApiProperty({
    enum: AutomationRulesEngineDefinitionColumnKindEnum,
    description:
      'What the column holds. CONDITION: a field and an operator, and each cell is the value the operator compares against. ACTION: an action type, and each cell is the parameters of that action. Fixed at creation (createOnly): changing it would invalidate every cell of the column.',
  })
  kind: AutomationRulesEngineDefinitionColumnKindEnum;

  @ApiProperty({
    type: Number,
    description:
      'Position of the column among the columns of its definition, ascending. For an ACTION column it becomes the sort of the generated actions, so actions run in column order.',
  })
  sort: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the field a CONDITION column compares. It must belong to the entity of the definition. NULL for an ACTION column.',
    example: '79bdf207-718a-5074-9172-f725284ac8f8',
  })
  fieldId?: string;

  @ApiProperty({
    type: () => AutomationRulesEngineFieldDto,
    description: 'AutomationRulesEngineField [input here api field description]',
  })
  field?: WrapperType<AutomationRulesEngineFieldDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the operator a CONDITION column applies. Its valueKind decides whether the cells of the column carry a value (SINGLE), a list of values (LIST) or neither (NONE). NULL for an ACTION column.',
    example: '21e24127-dae5-55b4-9d51-58bf2a7b95e2',
  })
  operatorId?: string;

  @ApiProperty({
    type: () => AutomationRulesEngineOperatorDto,
    description: 'AutomationRulesEngineOperator [input here api field description]',
  })
  operator?: WrapperType<AutomationRulesEngineOperatorDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the action type an ACTION column runs. It must belong to the entity of the definition. NULL for a CONDITION column.',
    example: '675434bb-b180-54c2-a906-7429831baced',
  })
  actionTypeId?: string;

  @ApiProperty({
    type: () => AutomationRulesEngineActionTypeDto,
    description: 'AutomationRulesEngineActionType [input here api field description]',
  })
  actionType?: WrapperType<AutomationRulesEngineActionTypeDto>;

  @ApiProperty({
    type: Array,
    description:
      "Optional list of plain text values a CONDITION cell may hold, a value array without identity (it references no aggregate). When present, a cell value must be one of them; NULL accepts any value the field's type allows. The array is replaced as a whole on every save.",
  })
  allowedValues?: string[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the column was created. Automatically set by the system. Part of the audit trail.',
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
