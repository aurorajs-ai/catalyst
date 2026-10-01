/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeMailboxDto } from '@api/automation/rules-engine-destination-code-mailbox/index.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code-mailbox')
@Controller('automation/rules-engine-destination-code-mailbox/delete')
@Auth('automation.rulesEngineDestinationCodeMailbox.delete')
export class AutomationDeleteRulesEngineDestinationCodeMailboxByIdController {
  constructor(
    private readonly handler: AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler,
  ) {}

  @Delete(':rulesEngineDestinationCodeId/:mailboxId')
  @ApiOperation({ summary: 'Delete rules-engine-destination-code-mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationRulesEngineDestinationCodeMailboxDto,
  })
  async main(
    @Param('rulesEngineDestinationCodeId') rulesEngineDestinationCodeId: string,
    @Param('mailboxId') mailboxId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(rulesEngineDestinationCodeId, mailboxId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
