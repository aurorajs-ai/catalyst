/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAssistantUsagesHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistantUsage.get')
export class ToolsPaginateAssistantUsagesResolver {
  constructor(private readonly handler: ToolsPaginateAssistantUsagesHandler) {}

  @Query('toolsPaginateAssistantUsages')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
