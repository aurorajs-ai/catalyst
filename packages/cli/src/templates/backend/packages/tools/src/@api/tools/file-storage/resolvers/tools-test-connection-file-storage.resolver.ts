/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  ToolsFileStorageConnectionTestResult,
  ToolsTestConnectionFileStorageInput,
} from '@api/graphql.js';
import { ToolsTestConnectionFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.update')
export class ToolsTestConnectionFileStorageResolver {
  constructor(private readonly handler: ToolsTestConnectionFileStorageHandler) {}

  @Mutation('toolsTestConnectionFileStorage')
  async main(
    @Args('payload') payload: ToolsTestConnectionFileStorageInput,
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
