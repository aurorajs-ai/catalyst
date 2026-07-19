/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCustomFieldGroupDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the custom field group. UUID v4 format, generated automatically on creation. Referenced by custom_field_definition.groupId and by custom_field_group_entity.groupId.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field group records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Machine identifier for the group. Stable, globally unique, used to resolve the group programmatically (e.g. reference data, seeds). MUST be fixed at creation and MUST stay immutable for the group's whole lifetime — only label_i18n is editable. Immutability is enforced by hand-written validation in the update handler (out of this task's scope; see business rule BR-TOOLS-CUSTOM-FIELD-001).",
  })
  code: string;

  @ApiProperty({
    type: Object,
    description:
      'Human-readable, translatable label of the group\'s section. Declared with its logical scalar type; the embedded i18n strategy derives the physical shape — a label_i18n jsonb map keyed by locale (e.g. { "en": "Shipping details", "es": "Detalles de envío" }), a label_i18n_search_text column for cross-locale iLike search, and the row-level translated_locales column — all computed server-side, never declared here. Display-only; never used to resolve the group (that is code\'s job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler.',
  })
  labelI18n?: any;

  @ApiProperty({
    type: Number,
    description:
      "Display order of this group's section among the other custom-field-group sections rendered on a consuming entity's form. Lower numbers appear first. NULL falls back to alphabetical/creation order.",
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      "Icon identifier (a lucide icon name) shown next to the group's section header on the consuming entity's form. NULL renders the section without an icon.",
  })
  icon?: string;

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
      "Soft delete timestamp. NULL indicates an active group. Soft-deleting a group never destroys the values already persisted for its definitions (design.md D6): it only stops the group's definitions from surfacing to consumers.",
  })
  deletedAt?: string;
}
