/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionCellDto } from '@api/automation/rules-engine-definition-cell/index.js';
import { AutomationRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineDefinitionRowDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the row. UUID v4 format, supplied by the client on the save so the same payload can create or update it.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all row records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the definition this row belongs to. Fixed at creation (createOnly): a row never moves to another table, so its generated rule keeps its definition.',
    example: 'd1541efc-2742-5d46-8365-c17661455ec6',
  })
  definitionId: string;

  @ApiProperty({
    type: () => AutomationRulesEngineDefinitionDto,
    description: 'AutomationRulesEngineDefinition [input here api field description]',
  })
  definition?: WrapperType<AutomationRulesEngineDefinitionDto>;

  @ApiProperty({
    type: Number,
    description:
      "Position of the row among the rows of its definition, ascending. It is the second level of the evaluation order, after the definition's own position. Renumbered by the save and the reorder operations.",
  })
  sort: number;

  @ApiProperty({
    type: Boolean,
    description:
      'False switches the generated rule off: it is neither evaluated nor reported, but the row and its cells stay so the administrator can switch it back on.',
  })
  isActive: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'True makes the generated rule end the collection once it matches: no rule of later priority is evaluated. The collected rules, the generated one included, still apply their actions whatever their outcome. A row that does not match, or is inactive, stops nothing.',
  })
  isStopsEvaluation: boolean;

  @ApiProperty({
    type: () => [AutomationRulesEngineDefinitionCellDto],
    description:
      'One-to-many navigation to the cells of the row, at most one per column. A missing cell means "any value" in a condition column and "do nothing" in an action column. Written only through the save operation.',
  })
  cells?: WrapperType<AutomationRulesEngineDefinitionCellDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the row was created. Automatically set by the system. Part of the audit trail.',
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
