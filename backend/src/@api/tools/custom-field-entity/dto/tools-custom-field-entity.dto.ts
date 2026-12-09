/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsCustomFieldEntityDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the custom field entity registration. UUID v4 format, generatedautomatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering.Unique across all custom field entity records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "The consuming aggregate's aggregateName (BC-prefixed PascalCase, e.g. 'IamTag') — the exactstring a custom_field_group.entityTypes array-contains match resolves against. Globallyunique: one registration row per consuming aggregate. Set once by the registering BC's bootself-registration and never renamed afterwards (renaming would silently break every groupalready associated to the old string).",
  })
  entityType: string;

  @ApiProperty({
    type: String,
    description:
      "Human-readable display name shown in the custom-field-group form's entityTypes selector(e.g. 'Tags' for entityType 'IamTag'). NULL falls back to the raw entityType string on thefrontend. Refreshed on every boot registration if the registering BC changes it — the oneregistration field that IS re-synced (unlike isActive).",
  })
  label?: string;

  @ApiProperty({
    type: Boolean,
    description:
      "Operator-owned enablement flag for this entity in the custom-field-group form's selector.Defaults to true when a BC first self-registers. Boot registration NEVER writes isActive onan existing row — only a human via this module's admin screen can deactivate or reactivatean entry, and that choice survives every reboot of the registering BC.",
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the record was created. Automatically set by the system. Part of the audittrail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. Automatically updated by the system on each modification. Partof the audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active registration. Part of the audit trail.',
  })
  deletedAt?: string;
}
