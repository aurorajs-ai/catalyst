/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsFindMailboxByIdHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.get')
export class ToolsFindMailboxByIdResolver {
  constructor(private readonly handler: ToolsFindMailboxByIdHandler) {}

  @Query('toolsFindMailboxById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsMailbox> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
