/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeMailboxDto,
  AutomationRulesEngineDestinationCodeMailboxDto,
} from '@api/automation/rules-engine-destination-code-mailbox/index.js';
import { AutomationCreateRulesEngineDestinationCodeMailboxesHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code-mailbox')
@Controller('automation/rules-engine-destination-code-mailboxes/create')
@Auth('automation.rulesEngineDestinationCodeMailbox.create')
export class AutomationCreateRulesEngineDestinationCodeMailboxesController {
  constructor(
    private readonly handler: AutomationCreateRulesEngineDestinationCodeMailboxesHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-destination-code-mailboxes in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [AutomationRulesEngineDestinationCodeMailboxDto],
  })
  @ApiBody({ type: [AutomationCreateRulesEngineDestinationCodeMailboxDto] })
  async main(
    @Body() payload: AutomationCreateRulesEngineDestinationCodeMailboxDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
