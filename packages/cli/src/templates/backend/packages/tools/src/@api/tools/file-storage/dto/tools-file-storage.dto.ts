/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageProviderEnum, ToolsFileStorageStatusEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsFileStorageDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the file storage. UUID v4 format, generated automatically on creation. It is the reference other bounded contexts store to write to the file storage.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name that tells administrators what the file storage is for (e.g. "Purchase invoice archive"). Shown in selectors and listings.',
  })
  name: string;

  @ApiProperty({
    enum: ToolsFileStorageProviderEnum,
    description:
      'Provider the platform writes through. It selects the adapter and therefore the format of secret. Only providers with an implemented adapter are listed. Changing it requires a new secret in the same request.',
  })
  provider: ToolsFileStorageProviderEnum;

  @ApiProperty({
    type: String,
    description:
      "JSON secret the platform presents to the provider; its fields depend on provider (see the secret template served by get-secret-template). Validated with the adapter's own parser on save, encrypted at rest, never returned by any read, decrypted only server-side and never handed to another bounded context. An update that omits the secret leaves the stored secret untouched; an empty string is rejected.",
  })
  secret: string;

  @ApiProperty({
    enum: ToolsFileStorageStatusEnum,
    description:
      'Server-maintained state of the file storage. CONFIGURED: a valid secret was saved and not yet tested. VERIFIED: the last connection test succeeded. CONNECTION_ERROR: the last connection test failed. A failed write does not change it. Never written by the client.',
  })
  status: ToolsFileStorageStatusEnum;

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
      'Legacy audit column kept for schema uniformity; the catalog performs real deletes and never sets it.',
  })
  deletedAt?: string;
}
