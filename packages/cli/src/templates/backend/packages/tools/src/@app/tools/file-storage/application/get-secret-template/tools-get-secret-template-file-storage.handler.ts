/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageSecretTemplate } from '@api/graphql.js';
import {
  FILE_STORAGE_PROVIDER,
  FileStorageCatalogProviders,
  type FileStorageProvider,
} from '@aurora/modules/file-storage/index.js';
import { BadRequestException, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetSecretTemplateFileStorageHandler {
  // #region customizations
  constructor(private readonly fileStorageProviders: FileStorageCatalogProviders) {}
  // #endregion

  // No @ApplySchema on purpose: the argument is a primitive, not an aggregate payload.
  async main(provider: string): Promise<ToolsFileStorageSecretTemplate> {
    // #region customizations
    // `includes` over the values, not `in`: a name such as "toString" must not count as a provider.
    if (!(Object.values(FILE_STORAGE_PROVIDER) as string[]).includes(provider)) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Provider ${provider} is not supported`,
        translation: 'tools.error.fileStorageProviderNotSupported',
        placeholders: { provider },
      });
    }

    return {
      template: this.fileStorageProviders.descriptor(provider as FileStorageProvider).template,
    };
    // #endregion
  }
}
