/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageSecretTemplate } from '@api/graphql.js';
import { ToolsGetSecretTemplateFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.get')
export class ToolsGetSecretTemplateFileStorageResolver {
  constructor(private readonly handler: ToolsGetSecretTemplateFileStorageHandler) {}

  @Query('toolsGetSecretTemplateFileStorage')
  async main(@Args('provider') provider: string): Promise<ToolsFileStorageSecretTemplate> {
    return await this.handler.main(provider);
  }
}
