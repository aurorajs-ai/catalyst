/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { ToolsCustomFieldGroupDto } from '@api/tools/custom-field-group';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCustomFieldDefinitionDto {
  @ApiProperty({
    type: String,
    description:
      "Unique identifier for the custom field definition. UUID v4 format, generated automatically on creation. This is the value every consumer's <entity>_custom_field_value.definitionId soft-references (design.md D1 — plain uuid, no physical cross-schema FK).",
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
      "Machine identifier for the definition. Stable, globally unique, used to resolve the definition programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the definition's whole lifetime — only label_i18n is editable. Immutability is enforced by hand-written validation in the update handler (out of this task's scope; see business rule BR-TOOLS-CUSTOM-FIELD-001).",
  })
  key: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the custom_field_group this definition belongs to. Required — every definition SHALL belong to exactly one group (spec "Una definición de campo personalizado pertenece a exactamente un grupo"). Creating a definition without groupId MUST be rejected by the generated FieldSchema validation (verified in task 2.4, not hand-written here).',
    example: 'b8b1fad9-8f07-52f8-9fb9-3bed18308536',
  })
  groupId: string;

  @ApiProperty({
    type: () => ToolsCustomFieldGroupDto,
    description: 'ToolsCustomFieldGroup [input here api field description]',
  })
  group?: ToolsCustomFieldGroupDto;

  @ApiProperty({
    type: Object,
    description:
      'Human-readable, translatable label of the field, keyed by locale — e.g. { "en": "Preferred contact method", "es": "Método de contacto preferido" }. Display-only; never used to resolve the definition (that is key\'s job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler (out of this task\'s scope).',
  })
  labelI18N?: any;

  @ApiProperty({
    type: String,
    description:
      "Plain-text concatenation of every locale's label present in label_i18n, used for general search (iLike) across all locales through a single column. No _i18n suffix because it is not a per-locale map. Computed/recomputed server-side whenever label_i18n changes (out of this task's scope).",
  })
  searchText?: string;

  @ApiProperty({
    type: Array,
    description:
      'Locale codes actually present in label_i18n (e.g. ["en", "es"]). Lets a consumer know which locales have a translation without inspecting the label_i18n map, and lets the label-read path fall back to an available locale when the requested one is missing. Computed/recomputed server-side alongside label_i18n (out of this task\'s scope).',
  })
  translatedLocales?: string[];

  @ApiProperty({
    enum: ToolsCustomFieldDefinitionTypeEnum,
    description:
      "Data type of the field's values. TEXT: free text (value_text). NUMBER: decimal, rounded to scale before persisting (value_number, BR-TOOLS-CUSTOM-FIELD-002). DATE: date-only (value_date). BOOLEAN: true/false (value_boolean). SELECT: single choice among the definition's custom_field_option catalog (value_option_id). MULTISELECT: multiple choices (value_option_ids array). A type outside this set MUST be rejected by the generated FieldSchema enum validation (verified in task 2.4, not hand-written here).",
    example: ToolsCustomFieldDefinitionTypeEnum.TEXT,
  })
  type: ToolsCustomFieldDefinitionTypeEnum;

  @ApiProperty({
    type: Number,
    description:
      'Number of decimal digits a NUMBER-type value is rounded to before being persisted in value_number (BR-TOOLS-CUSTOM-FIELD-002 — never compare unrounded toString() digits of a native float). Meaningful only when type is NUMBER; NULL for every other type.',
  })
  scale?: number;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether a value for this definition is mandatory. Enforced at the value-submission boundary of the consuming entity (design.md D6) — a submission that leaves a required definition of an associated group without a non-null value is rejected. NOT enforced atomically inside the parent aggregate's generated create handler. Defaults to false (optional).",
  })
  required: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether this definition's values participate in the consuming entity's general (free-text) search box. Only meaningful for TEXT, SELECT, and MULTISELECT — a NUMBER/DATE/BOOLEAN column would type-mismatch an iLike (design.md D4). Defaults to false; the admin opts a field into general search explicitly.",
  })
  searchable: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether this definition's values are exposed as a per-column filter on the consuming entity's list. Defaults to false; the admin opts a field into filtering explicitly.",
  })
  filterable: boolean;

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
      'Soft delete timestamp. NULL indicates an active definition. Soft-deleting a definition with live values never destroys them (design.md D6): the definition is marked inactive so the reader raises not-found/inactive and consumers stop surfacing it, while its already-persisted values are retained.',
  })
  deletedAt?: string;
}
