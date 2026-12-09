/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinitionColumnDto } from '@api/automation/rules-engine-definition-column/index.js';
import { AutomationRulesEngineDefinitionRowDto } from '@api/automation/rules-engine-definition-row/index.js';
import { AutomationRulesEngineEntityDto } from '@api/automation/rules-engine-entity/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineDefinitionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the definition. UUID v4 format, supplied by the client on the first save so the same payload can create or update it.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all definition records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the rules-engine entity this definition evaluates. Fixed at creation (createOnly): its columns point at the fields and action types of that entity's catalog, and its generated rules belong to it.",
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
      'Human-readable name of the definition. Every rule generated from its rows carries this name, which is why it shares the rule name length.',
  })
  name: string;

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
  sort: number;

  @ApiProperty({
    type: () => [AutomationRulesEngineDefinitionColumnDto],
    description:
      'One-to-many navigation to the columns of the definition: the conditions to compare and the actions to run. Written only through the save operation.',
  })
  columns?: WrapperType<AutomationRulesEngineDefinitionColumnDto>[];

  @ApiProperty({
    type: () => [AutomationRulesEngineDefinitionRowDto],
    description:
      'One-to-many navigation to the rows of the definition; each row generates one rule. Written only through the save operation.',
  })
  rows?: WrapperType<AutomationRulesEngineDefinitionRowDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the definition was created. Automatically set by the system. Part of the audit trail.',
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
