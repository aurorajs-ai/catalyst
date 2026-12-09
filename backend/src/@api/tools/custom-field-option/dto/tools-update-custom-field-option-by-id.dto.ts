/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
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
      "Machine identifier for the option, unique within its definition (see the uniqueDefinitionIdCode compound index on definitionId). Stable; used to resolve the option programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the option's whole lifetime — only the translatable label is editable afterwards, enforced by a guard in the update handler. No catalogued business rule covers this invariant yet (BR-TOOLS-CUSTOM-FIELD-001 governs custom-field-definition.key, a different aggregate).",
  })
  code?: string;

  @ApiProperty({
    type: Object,
    description:
      'Human-readable, translatable label of the option, keyed by locale — e.g. { "en": "Email", "es": "Correo electrónico" }. Display-only; never used to resolve the option (that is code\'s job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler. The generator derives the technical columns from this single declaration: label_i18n (the per-locale map), label_i18n_search_text (plain-text concatenation of every locale, for server-side iLike search across all of them — an internal column, deliberately not exposed over GraphQL) and translated_locales (the locale codes actually present, which lets the read path fall back to an available locale when the requested one is missing). Filtering a SELECT/MULTISELECT custom-field column by free text does NOT go through this column: the term is resolved to optionIds client-side via meta.resolveOptionIds, never by joining on the search text (see resolve-custom-field-filter).',
  })
  labelI18n?: any;
}
