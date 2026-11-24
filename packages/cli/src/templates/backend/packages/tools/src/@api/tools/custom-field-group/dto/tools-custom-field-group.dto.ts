/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCustomFieldGroupDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the custom field group. UUID v4 format, generated automatically on creation. Referenced by custom_field_definition.groupId.',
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
      'Machine identifier for the group. Globally unique (DB unique index) and EDITABLE — every persisted relation references the group by its UUID id, nothing resolves the group by code, and the UI only shows it as a display fallback when the label has no translation, so renaming it is safe (product decision 2026-07-19; supersedes the earlier immutability reserve). Any future seed or integration wanting a stable external key must reference the id, not the code.',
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
      "Display order of this group among the other custom-field-group sections or group-tabs rendered on a consuming entity's form. Ascending, NULLs last (after every group that has a sort), ties broken by rowId ascending.",
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      "Image URL shown as an <img> next to the group's label — on its tab trigger when isTab is true, or in its section header otherwise. No longer an icon-set name. NULL renders the label without an image. maxLength 2046 is the byte-optimized URL length ceiling (catalyst-schema/types-reference.md).",
  })
  icon?: string;

  @ApiProperty({
    type: Boolean,
    description:
      "Whether this group renders as its own tab on the consuming entity's form instead of a section below the static fields. Placement (which forms create group-tabs, where non-tab groups render, the dialog/form-embed fallback to a section) is owned by the custom-field-value-frontend capability, not by this flag alone. Defaults to false: a new group is a section, never a tab, until an administrator opts it in.",
  })
  isTab: boolean;

  @ApiProperty({
    type: String,
    description:
      "CSS utility classes merged over the default section-header classes when this group renders as a section (isTab: false, or isTab: true rendered as a section in a dialog/form-embed). Ignored when the group renders as a tab, because the tab panel's own card title already carries the header. NULL keeps the default header classes unchanged.",
  })
  headerClasses?: string;

  @ApiProperty({
    type: Array,
    description:
      "Category-1 value array WITHOUT identity (catalyst-schema doctrine): each value is the aggregateName of a consuming entity (BC-prefixed PascalCase, e.g. 'IamTag'), a string discriminator that references NO aggregate table — so a pivot would overshoot the criterion. Source of truth for group↔entity associations (replaces the custom_field_group_entity M2M). Sync semantics: replaced atomically on write (never index-diffed); resolution is fail-closed (NULL/empty = associated to nothing). GIN-indexed for array-contains (@>) filtering.",
  })
  entityTypes?: string[];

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
      "Soft delete timestamp. NULL indicates an active group. Soft-deleting a group never destroys the values already persisted for its definitions: it only stops the group's definitions from surfacing to consumers.",
  })
  deletedAt?: string;
}
