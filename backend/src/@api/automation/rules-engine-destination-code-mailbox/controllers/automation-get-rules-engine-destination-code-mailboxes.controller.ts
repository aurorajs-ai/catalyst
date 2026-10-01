/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailboxDto } from '@api/automation/rules-engine-destination-code-mailbox/index.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code-mailbox')
@Controller('automation/rules-engine-destination-code-mailboxes/get')
@Auth('automation.rulesEngineDestinationCodeMailbox.get')
export class AutomationGetRulesEngineDestinationCodeMailboxesController {
  constructor(private readonly handler: AutomationGetRulesEngineDestinationCodeMailboxesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get rules-engine-destination-code-mailboxes according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AutomationRulesEngineDestinationCodeMailboxDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
