/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDirectionEnum, ToolsMailboxSecretTemplate } from '@api/graphql.js';
import { ToolsGetSecretTemplateMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.get')
export class ToolsGetSecretTemplateMailboxResolver {
  constructor(private readonly handler: ToolsGetSecretTemplateMailboxHandler) {}

  @Query('toolsGetSecretTemplateMailbox')
  async main(
    @Args('direction') direction: ToolsMailboxDirectionEnum,
    @Args('provider') provider: string,
  ): Promise<ToolsMailboxSecretTemplate> {
    return await this.handler.main(direction, provider);
  }
}
