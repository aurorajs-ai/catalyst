/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateCustomFieldOptionByIdDto {
  @ApiProperty({
    type: String,
    description:
      "Unique identifier for the custom field option. UUID v4 format, generated automatically on creation. This is the value a consumer's <entity>_custom_field_value.value_option_id / value_option_ids soft-reference.",
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the custom_field_definition (SELECT/MULTISELECT) this option belongs to. Required — every option SHALL belong to exactly one definition. Combined with code, forms the unique constraint that keeps a machine code unambiguous within its own definition's catalog (a code MAY repeat across different definitions).",
    example: 'd1541efc-2742-5d46-8365-c17661455ec6',
  })
  definitionId?: string;

  @ApiProperty({
    type: String,
    description:
      "Machine identifier for the option, unique within its definition (see the uniqueDefinitionIdCode compound index on definitionId). Stable; used to resolve the option programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the option's whole lifetime — only label_i18n is editable (business rule BR-TOOLS-CUSTOM-FIELD-001, enforced in the update handler, out of this task's scope).",
  })
  code?: string;

  @ApiProperty({
    type: Object,
    description:
      'Human-readable, translatable label of the option, keyed by locale — e.g. { "en": "Email", "es": "Correo electrónico" }. Display-only; never used to resolve the option (that is code\'s job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler (out of this task\'s scope).',
  })
  labelI18N?: any;

  @ApiProperty({
    type: String,
    description:
      "Plain-text concatenation of every locale's label present in label_i18n. Used both for general search (iLike) and — client-side, per design.md D4 — to resolve a free-text search term to matching optionIds when the option's definition is SELECT/MULTISELECT and searchable. No _i18n suffix because it is not a per-locale map. Computed/recomputed server-side whenever label_i18n changes (out of this task's scope).",
  })
  searchText?: string;

  @ApiProperty({
    type: Array,
    description:
      'Locale codes actually present in label_i18n (e.g. ["en", "es"]). Lets a consumer know which locales have a translation without inspecting the label_i18n map, and lets the label-read path fall back to an available locale when the requested one is missing. Computed/recomputed server-side alongside label_i18n (out of this task\'s scope).',
  })
  translatedLocales?: string[];
}
