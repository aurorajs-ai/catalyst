/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsCreateFileStorageInput, ToolsFileStorage } from '@api/graphql.js';
import { ToolsCreateFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.create')
export class ToolsCreateFileStorageResolver {
  constructor(private readonly handler: ToolsCreateFileStorageHandler) {}

  @Mutation('toolsCreateFileStorage')
  async main(
    @Args('payload') payload: ToolsCreateFileStorageInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsFileStorage> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
