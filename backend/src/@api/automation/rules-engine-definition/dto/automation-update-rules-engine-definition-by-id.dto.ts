/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateRulesEngineDefinitionByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the definition. UUID v4 format, supplied by the client on the first save so the same payload can create or update it.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the definition. Every rule generated from its rows carries this name, which is why it shares the rule name length.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Optional multiline free text explaining what the definition is for. Part of the table structure: changing it requires the structure permission. It is not propagated to the generated rules.',
  })
  description?: string;

  @ApiProperty({
    type: Number,
    description:
      'Position of the definition among the definitions of its entity, ascending. It is the first level of the evaluation order: every row of an earlier definition runs before any row of a later one. Renumbered by the save, the reorder and the delete operations, so gaps and ties never persist.',
  })
  sort?: number;
}
