/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailboxDto,
  AutomationUpdateRulesEngineMailboxByIdDto,
} from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationUpsertRulesEngineMailboxHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailbox/upsert')
@Auth('automation.rulesEngineMailbox.upsert')
export class AutomationUpsertRulesEngineMailboxController {
  constructor(private readonly handler: AutomationUpsertRulesEngineMailboxHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert rules-engine-mailbox' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: AutomationRulesEngineMailboxDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineMailboxByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
