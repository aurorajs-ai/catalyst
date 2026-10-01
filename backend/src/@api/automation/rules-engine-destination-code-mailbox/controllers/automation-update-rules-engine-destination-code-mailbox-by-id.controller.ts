/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeMailboxDto,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdDto,
} from '@api/automation/rules-engine-destination-code-mailbox/index.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code-mailbox')
@Controller('automation/rules-engine-destination-code-mailbox/update')
@Auth('automation.rulesEngineDestinationCodeMailbox.update')
export class AutomationUpdateRulesEngineDestinationCodeMailboxByIdController {
  constructor(
    private readonly handler: AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-destination-code-mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineDestinationCodeMailboxDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineDestinationCodeMailboxByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
