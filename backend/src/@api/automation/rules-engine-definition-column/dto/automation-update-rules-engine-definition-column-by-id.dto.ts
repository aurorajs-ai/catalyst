/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineDefinitionColumnByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the column. UUID v4 format, supplied by the client on the save so the cells of the same payload can point at it.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Position of the column among the columns of its definition, ascending. For an ACTION column it becomes the sort of the generated actions, so actions run in column order.',
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the field a CONDITION column compares. It must belong to the entity of the definition. NULL for an ACTION column.',
    example: '79bdf207-718a-5074-9172-f725284ac8f8',
  })
  fieldId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the operator a CONDITION column applies. Its valueKind decides whether the cells of the column carry a value (SINGLE), a list of values (LIST) or neither (NONE). NULL for an ACTION column.',
    example: '21e24127-dae5-55b4-9d51-58bf2a7b95e2',
  })
  operatorId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the action type an ACTION column runs. It must belong to the entity of the definition. NULL for a CONDITION column.',
    example: '675434bb-b180-54c2-a906-7429831baced',
  })
  actionTypeId?: string;

  @ApiProperty({
    type: Array,
    description:
      "Optional list of plain text values a CONDITION cell may hold, a value array without identity (it references no aggregate). When present, a cell value must be one of them; NULL accepts any value the field's type allows. The array is replaced as a whole on every save.",
  })
  allowedValues?: string[];
}
