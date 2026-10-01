/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineMailboxDto,
  AutomationRulesEngineMailboxDto,
} from '@api/automation/rules-engine-mailbox/index.js';
import { AutomationCreateRulesEngineMailboxesHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-mailbox')
@Controller('automation/rules-engine-mailboxes/create')
@Auth('automation.rulesEngineMailbox.create')
export class AutomationCreateRulesEngineMailboxesController {
  constructor(private readonly handler: AutomationCreateRulesEngineMailboxesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-mailboxes in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [AutomationRulesEngineMailboxDto],
  })
  @ApiBody({ type: [AutomationCreateRulesEngineMailboxDto] })
  async main(
    @Body() payload: AutomationCreateRulesEngineMailboxDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
