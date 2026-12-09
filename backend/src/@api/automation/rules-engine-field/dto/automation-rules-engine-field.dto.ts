/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineEntityDto } from '@api/automation/rules-engine-entity/index.js';
import { AutomationRulesEngineFieldValueTypeEnum } from '@api/graphql.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationRulesEngineFieldDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the field. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all field records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the rules-engine entity that owns this field. Fixed at creation (createOnly). Combined with code, forms the unique constraint that keeps a field code unambiguous within its entity (the same code MAY repeat across entities).',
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
      "Machine identifier of the field, unique within its entity, up to 128 characters so a consumer may build codes from a prefix plus a 64-character identifier. Declared by the consumer's registration, where it is bound to its resolver, and referenced by the conditions of the rules, so it is fixed at creation (createOnly) and never edited from the admin screens.",
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the field shown in the admin screens and in the condition dropdown. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label: string;

  @ApiProperty({
    enum: AutomationRulesEngineFieldValueTypeEnum,
    description:
      "Type of the value the field exposes, which tells a client how to render and validate the value of a condition on it: free text, a number, one code out of a list, one code that references consumer data (OPTIONS and REFERENCE take their choices from the consumer's options resolver), or a yes/no fact (BOOLEAN: its value is the text true or false and it takes no options resolver). Owned by the code: the registration writes it at creation and rewrites it on every boot when the declaration differs, so no client writes it (readOnly). The column default TEXT exists only so the migration can add the column to rows registered before the type existed; the next boot overwrites it with the declared type.",
  })
  valueType: AutomationRulesEngineFieldValueTypeEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'True when the field exposes one value per line of the item (a list of positions) instead of a single value; a condition on it holds when at least one position satisfies it. Owned by the code: the registration writes it at creation and rewrites it on every boot when the declaration differs, so no client writes it (readOnly). The column default false exists only so the migration can add the column to rows registered before the flag existed.',
  })
  isLine: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the field was created. Automatically set by the system. Part of the audit trail.',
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
