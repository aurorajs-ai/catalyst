/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailboxDto } from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationDeleteRulesEngineMailboxByIdHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailbox/delete')
@Auth('automation.rulesEngineMailbox.delete')
export class AutomationDeleteRulesEngineMailboxByIdController {
  constructor(private readonly handler: AutomationDeleteRulesEngineMailboxByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete rules-engine-mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationRulesEngineMailboxDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
