/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailboxDto } from '@api/automation/rules-engine-destination-code-mailbox/index.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code-mailbox')
@Controller('automation/rules-engine-destination-code-mailbox/find')
@Auth('automation.rulesEngineDestinationCodeMailbox.get')
export class AutomationFindRulesEngineDestinationCodeMailboxByIdController {
  constructor(
    private readonly handler: AutomationFindRulesEngineDestinationCodeMailboxByIdHandler,
  ) {}

  @Post(':rulesEngineDestinationCodeId/:mailboxId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-destination-code-mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineDestinationCodeMailboxDto,
  })
  async main(
    @Param('rulesEngineDestinationCodeId') rulesEngineDestinationCodeId: string,
    @Param('mailboxId') mailboxId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(rulesEngineDestinationCodeId, mailboxId, constraint, {
      timezone,
    });
  }
}
