/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineMailboxDto,
  AutomationRulesEngineMailboxDto,
} from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationCreateRulesEngineMailboxHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailbox/create')
@Auth('automation.rulesEngineMailbox.create')
export class AutomationCreateRulesEngineMailboxController {
  constructor(private readonly handler: AutomationCreateRulesEngineMailboxHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-mailbox' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineMailboxDto,
  })
  async main(
    @Body() payload: AutomationCreateRulesEngineMailboxDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
