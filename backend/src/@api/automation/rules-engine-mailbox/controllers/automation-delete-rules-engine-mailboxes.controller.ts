/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailboxDto } from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationDeleteRulesEngineMailboxesHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailboxes/delete')
@Auth('automation.rulesEngineMailbox.delete')
export class AutomationDeleteRulesEngineMailboxesController {
  constructor(private readonly handler: AutomationDeleteRulesEngineMailboxesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete rules-engine-mailboxes in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [AutomationRulesEngineMailboxDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
