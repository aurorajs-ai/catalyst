/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsDeleteFileStorageByIdHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.delete')
export class ToolsDeleteFileStorageByIdResolver {
  constructor(private readonly handler: ToolsDeleteFileStorageByIdHandler) {}

  @Mutation('toolsDeleteFileStorageById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsFileStorage> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
