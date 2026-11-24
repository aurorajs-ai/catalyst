/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageProviderEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateFileStorageByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the file storage. UUID v4 format, generated automatically on creation. It is the reference other bounded contexts store to write to the file storage.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name that tells administrators what the file storage is for (e.g. "Purchase invoice archive"). Shown in selectors and listings.',
  })
  name?: string;

  @ApiProperty({
    enum: ToolsFileStorageProviderEnum,
    description:
      'Provider the platform writes through. It selects the adapter and therefore the format of secret. Only providers with an implemented adapter are listed. Changing it requires a new secret in the same request.',
  })
  provider?: ToolsFileStorageProviderEnum;

  @ApiProperty({
    type: String,
    description:
      "JSON secret the platform presents to the provider; its fields depend on provider (see the secret template served by get-secret-template). Validated with the adapter's own parser on save, encrypted at rest, never returned by any read, decrypted only server-side and never handed to another bounded context. An update that omits the secret leaves the stored secret untouched; an empty string is rejected.",
  })
  secret?: string;
}
