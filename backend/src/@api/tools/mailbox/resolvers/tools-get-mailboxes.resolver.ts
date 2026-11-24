/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsGetMailboxesHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.get')
export class ToolsGetMailboxesResolver {
  constructor(private readonly handler: ToolsGetMailboxesHandler) {}

  @Query('toolsGetMailboxes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsMailbox[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
