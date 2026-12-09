/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage, ToolsUpdateFileStorageByIdInput } from '@api/graphql.js';
import { ToolsUpdateFileStorageByIdHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.update')
export class ToolsUpdateFileStorageByIdResolver {
  constructor(private readonly handler: ToolsUpdateFileStorageByIdHandler) {}

  @Mutation('toolsUpdateFileStorageById')
  async main(
    @Args('payload') payload: ToolsUpdateFileStorageByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsFileStorage> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
