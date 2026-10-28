/**
 * @aurora-catalyst-generated
 * @source cliter/tools/mailbox.aurora.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsFindMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.get')
export class ToolsFindMailboxResolver {
  constructor(private readonly handler: ToolsFindMailboxHandler) {}

  @Query('toolsFindMailbox')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsMailbox> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
