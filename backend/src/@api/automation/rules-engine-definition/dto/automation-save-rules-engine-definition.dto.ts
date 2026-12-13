import { AutomationRulesEngineDefinitionColumnKindEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Body of the save operation. Hand-written: the scaffold reuses the update-by-id DTO, which cannot
 * carry columns, rows and cells. The classes of the nested items live here because nothing else
 * uses them.
 */
export class AutomationSaveRulesEngineDefinitionCellDto {
  @ApiProperty({
    type: String,
    description: 'Id of the column of this definition the cell belongs to.',
  })
  columnId: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'The value a condition column compares against. Absent for an action column.',
  })
  value?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description:
      'The values a condition column compares against, for a LIST operator. Absent for any other column.',
  })
  values?: string[];

  @ApiProperty({
    type: Object,
    required: false,
    description:
      'The parameters of an action column, keyed by parameter code. Absent for a condition column.',
  })
  parameters?: Record<string, unknown>;
}

export class AutomationSaveRulesEngineDefinitionRowDto {
  @ApiProperty({ type: String, description: 'Client-generated UUID of the row.' })
  id: string;

  @ApiProperty({ type: Boolean, description: 'Whether the generated rule is evaluated.' })
  isActive: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether a matching rule ends the collection: no rule of later priority is evaluated.',
  })
  isStopsEvaluation: boolean;

  @ApiProperty({
    type: [AutomationSaveRulesEngineDefinitionCellDto],
    description:
      'One cell per column that is not empty; an absent cell means any value or no action.',
  })
  cells: AutomationSaveRulesEngineDefinitionCellDto[];
}

export class AutomationSaveRulesEngineDefinitionColumnDto {
  @ApiProperty({ type: String, description: 'Client-generated UUID of the column.' })
  id: string;

  @ApiProperty({
    enum: AutomationRulesEngineDefinitionColumnKindEnum,
    description: 'CONDITION or ACTION. Fixed once the column is stored.',
  })
  kind: AutomationRulesEngineDefinitionColumnKindEnum;

  @ApiProperty({ type: String, required: false, description: 'Field a condition column compares.' })
  fieldId?: string;

  @ApiProperty({ type: String, required: false, description: 'Operator of a condition column.' })
  operatorId?: string;

  @ApiProperty({ type: String, required: false, description: 'Action type of an action column.' })
  actionTypeId?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Values a condition cell may hold; only for TEXT and NUMBER fields.',
  })
  allowedValues?: string[];
}

export class AutomationSaveRulesEngineDefinitionDto {
  @ApiProperty({
    type: String,
    description:
      'Client-generated UUID of the definition; the save creates it when it does not exist.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Entity of the definition. It cannot change once stored.',
  })
  entityId: string;

  @ApiProperty({ type: String, description: 'Name of the definition, at most 128 characters.' })
  name: string;

  /* #region AI customizations */
  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    description:
      'Optional multiline free text explaining what the definition is for. Changing it requires the structure permission.',
  })
  description?: string | null;
  /* #endregion AI customizations */

  @ApiProperty({
    type: [AutomationSaveRulesEngineDefinitionColumnDto],
    description: 'The complete list of columns; array order is the stored order.',
  })
  columns: AutomationSaveRulesEngineDefinitionColumnDto[];

  @ApiProperty({
    type: [AutomationSaveRulesEngineDefinitionRowDto],
    description: 'The complete list of rows; array order is the stored order.',
  })
  rows: AutomationSaveRulesEngineDefinitionRowDto[];
}
