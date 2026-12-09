/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsFindFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.fileStorage.get')
export class ToolsFindFileStorageResolver {
  constructor(private readonly handler: ToolsFindFileStorageHandler) {}

  @Query('toolsFindFileStorage')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsFileStorage> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
