/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeMailboxDto,
  AutomationUpdateRulesEngineDestinationCodeMailboxesDto,
} from '@api/automation/rules-engine-destination-code-mailbox/index.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxesHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code-mailbox')
@Controller('automation/rules-engine-destination-code-mailboxes/update')
@Auth('automation.rulesEngineDestinationCodeMailbox.update')
export class AutomationUpdateRulesEngineDestinationCodeMailboxesController {
  constructor(
    private readonly handler: AutomationUpdateRulesEngineDestinationCodeMailboxesHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-destination-code-mailboxes' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineDestinationCodeMailboxDto,
  })
  async main(
    @Body('payload') payload: AutomationUpdateRulesEngineDestinationCodeMailboxesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
