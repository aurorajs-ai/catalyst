/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineDefinitionRowByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the row. UUID v4 format, supplied by the client on the save so the same payload can create or update it.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      "Position of the row among the rows of its definition, ascending. It is the second level of the evaluation order, after the definition's own position. Renumbered by the save and the reorder operations.",
  })
  sort?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'False switches the generated rule off: it is neither evaluated nor reported, but the row and its cells stay so the administrator can switch it back on.',
  })
  isActive?: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'True makes the generated rule end the collection once it matches: no rule of later priority is evaluated. The collected rules, the generated one included, still apply their actions whatever their outcome. A row that does not match, or is inactive, stops nothing.',
  })
  isStopsEvaluation?: boolean;
}
