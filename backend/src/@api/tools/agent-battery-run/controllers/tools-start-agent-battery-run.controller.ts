/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsStartAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
import { ToolsStartAgentBatteryRunHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-run')
@Controller('tools/agent-battery-run/start')
@Auth('tools.agentBatteryRun.start')
export class ToolsStartAgentBatteryRunController {
  constructor(private readonly handler: ToolsStartAgentBatteryRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'start agent-battery-run' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsStartAgentBatteryRunDto,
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
