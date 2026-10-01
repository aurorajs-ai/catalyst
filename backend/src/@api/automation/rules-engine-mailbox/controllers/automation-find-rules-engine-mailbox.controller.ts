/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailboxDto } from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationFindRulesEngineMailboxHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailbox/find')
@Auth('automation.rulesEngineMailbox.get')
export class AutomationFindRulesEngineMailboxController {
  constructor(private readonly handler: AutomationFindRulesEngineMailboxHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-mailbox according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineMailboxDto,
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
