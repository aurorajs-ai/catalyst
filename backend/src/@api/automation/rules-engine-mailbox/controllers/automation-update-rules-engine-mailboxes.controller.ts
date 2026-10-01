/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailboxDto,
  AutomationUpdateRulesEngineMailboxesDto,
} from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationUpdateRulesEngineMailboxesHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailboxes/update')
@Auth('automation.rulesEngineMailbox.update')
export class AutomationUpdateRulesEngineMailboxesController {
  constructor(private readonly handler: AutomationUpdateRulesEngineMailboxesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-mailboxes' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineMailboxDto,
  })
  async main(
    @Body('payload') payload: AutomationUpdateRulesEngineMailboxesDto,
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
