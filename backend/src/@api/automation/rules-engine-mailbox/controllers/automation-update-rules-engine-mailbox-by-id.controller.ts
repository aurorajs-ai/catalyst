/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailboxDto,
  AutomationUpdateRulesEngineMailboxByIdDto,
} from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationUpdateRulesEngineMailboxByIdHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailbox/update')
@Auth('automation.rulesEngineMailbox.update')
export class AutomationUpdateRulesEngineMailboxByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineMailboxByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineMailboxDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineMailboxByIdDto,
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
