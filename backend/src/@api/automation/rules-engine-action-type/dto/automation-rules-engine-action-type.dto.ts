/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action-type.aurora.yaml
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
