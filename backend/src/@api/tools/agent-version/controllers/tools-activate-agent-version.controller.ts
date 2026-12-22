/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsActivateAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsActivateAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/activate')
@Auth('tools.agentVersion.activate')
export class ToolsActivateAgentVersionController {
  constructor(private readonly handler: ToolsActivateAgentVersionHandler) {}

  @Post()
  @ApiOperation({ summary: 'activate agent-version' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsActivateAgentVersionDto,
    @CurrentAccount() account: AuthenticatedAccount,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(
      payload,
      { accountId: account.id, accountUsername: account.username },
      constraint,
      { timezone },
    );
  }
}
