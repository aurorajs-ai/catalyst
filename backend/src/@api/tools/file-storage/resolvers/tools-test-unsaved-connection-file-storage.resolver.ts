/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  ToolsFileStorageConnectionTestResult,
  ToolsTestUnsavedConnectionFileStorageInput,
} from '@api/graphql.js';
import { ToolsTestUnsavedConnectionFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.create', 'tools.fileStorage.update')
export class ToolsTestUnsavedConnectionFileStorageResolver {
  constructor(private readonly handler: ToolsTestUnsavedConnectionFileStorageHandler) {}

  @Mutation('toolsTestUnsavedConnectionFileStorage')
  async main(
    @Args('payload') payload: ToolsTestUnsavedConnectionFileStorageInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsFileStorageConnectionTestResult> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
