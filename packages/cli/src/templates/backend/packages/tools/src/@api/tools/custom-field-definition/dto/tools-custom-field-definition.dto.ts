/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { ToolsCustomFieldGroupDto } from '@api/tools/custom-field-group/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCustomFieldDefinitionDto {
  @ApiProperty({
    type: String,
    description:
      "Unique identifier for the custom field definition. UUID v4 format, generated automatically on creation. This is the value every consumer's <entity>_custom_field_value.definitionId soft-references: a plain uuid, with no physical cross-schema FK.",
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field definition records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Machine identifier for the definition. Stable, globally unique, used to resolve the definition programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the definition's whole lifetime — only label_i18n is editable. Immutability is enforced by hand-written validation in the update handler (business rule BR-TOOLS-CUSTOM-FIELD-001).",
  })
  key: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the custom_field_group this definition belongs to. Required — every definition SHALL belong to exactly one group. Creating a definition without groupId MUST be rejected by the generated FieldSchema validation, never by hand-written code.',
    example: 'b8b1fad9-8f07-52f8-9fb9-3bed18308536',
  })
  groupId: string;

  @ApiProperty({
    type: () => ToolsCustomFieldGroupDto,
    description: 'ToolsCustomFieldGroup [input here api field description]',
  })
  group?: WrapperType<ToolsCustomFieldGroupDto>;

  @ApiProperty({
    type: Object,
    description:
      'Human-readable, translatable label of the field, keyed by locale — e.g. { "en": "Preferred contact method", "es": "Método de contacto preferido" }. Display-only; never used to resolve the definition (that is key\'s job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler.',
  })
  labelI18n?: any;

  @ApiProperty({
    enum: ToolsCustomFieldDefinitionTypeEnum,
    description:
      "Data type of the field's values. TEXT: free text (value_text). NUMBER: decimal, rounded to scale before persisting (value_number). DATE: date-only (value_date). BOOLEAN: true/false (value_boolean). SELECT: single choice among the definition's custom_field_option catalog (value_option_id). MULTISELECT: multiple choices (value_option_ids array). ENCRYPTED: a string stored as ciphertext (value_encrypted), never returned by the API, recoverable only server-side. A type outside this set is rejected by the generated FieldSchema enum validation. Fixed at creation and immutable afterward: changing it would leave existing rows in the old value column, unreadable under the new one.",
    example: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  })
  type: ToolsCustomFieldDefinitionTypeEnum;

  @ApiProperty({
    type: Number,
    description:
      'Number of decimal digits a NUMBER-type value is rounded to before being persisted in value_number. Round before validating: the decimal handler counts the digits of the raw toString(), so an unrounded native float is rejected for exceeding its precision. Meaningful only when type is NUMBER; NULL for every other type.',
  })
  scale?: number;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether a value for this definition is mandatory. Enforced at the value-submission boundary of the consuming entity — a submission that leaves a required definition of an associated group without a non-null value is rejected. NOT enforced atomically inside the parent aggregate's generated create handler. Defaults to false (optional).",
  })
  required: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether this definition's values participate in the consuming entity's general (free-text) search box. Only meaningful for TEXT, SELECT, and MULTISELECT — a NUMBER/DATE/BOOLEAN column would type-mismatch an iLike. Defaults to false; the admin opts a field into general search explicitly.",
  })
  searchable: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether this definition's values are exposed as a per-column filter on the consuming entity's list. Defaults to false; the admin opts a field into filtering explicitly.",
  })
  filterable: boolean;

  @ApiProperty({
    type: Number,
    description:
      "Display order of this definition among the other definitions of its group, on the consuming entity's form. Ascending, NULLs last (after every definition that has a sort), ties broken by rowId ascending — the same type and comparator as custom_field_group.sort, so both orders share one ordering rule.",
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      "CSS utility classes merged over the definition type's default width classes on the consuming entity's form (the merge, owned by custom-field-value-frontend, lets an administrator class win only where it conflicts with the default, e.g. md:col-span-4 replaces the default md width without losing col-span-12). NULL keeps the default width classes unchanged.",
  })
  classes?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the record was created. Automatically set by the system. Part of the audit trail.',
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
      'Soft delete timestamp. NULL indicates an active definition. Soft-deleting a definition with live values never destroys them: the definition is marked inactive so the reader raises not-found/inactive and consumers stop surfacing it, while its already-persisted values are retained.',
  })
  deletedAt?: string;
}
