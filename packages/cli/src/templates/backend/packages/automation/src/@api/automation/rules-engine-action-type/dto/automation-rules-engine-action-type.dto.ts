/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineEntityDto } from '@api/automation/rules-engine-entity/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineActionTypeDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the action type. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all action type records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the rules-engine entity that owns this action type. Fixed at creation (createOnly). Combined with code, forms the unique constraint that keeps an action code unambiguous within its entity (the same code MAY repeat across entities).',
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
      "Machine identifier of the action type, unique within its entity. Declared by the consumer's registration, where it is bound to its handler, and referenced by the actions of the rules, so it is fixed at creation (createOnly) and never edited from the admin screens.",
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the action type shown in the admin screens and in the action dropdown. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label: string;

  @ApiProperty({
    type: Object,
    description:
      'Declaration of the typed parameters the action takes, as an array of objects with code, label, type, required; the options resolver of an OPTIONS or REFERENCE parameter is code and stays in the in-memory registry. It lets a client render one control per parameter and validate what it stores. Owned by the code: the registration writes it and rewrites it on every boot when the declaration differs, so no client writes it (readOnly). NULL means the action takes no parameters. This is NOT the "foreign aggregate ids in jsonb" case the schema rule warns about: it holds parameter declarations (codes, labels, types), never foreign aggregate ids.',
  })
  parameters?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the action type was created. Automatically set by the system. Part of the audit trail.',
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
