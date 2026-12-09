/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsTestUnsavedInboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsMailboxConnectionTestResultDto } from '../dto/tools-mailbox-connection-test-result.dto.js';
import { ToolsTestUnsavedInboundConnectionMailboxDto } from '../dto/tools-test-unsaved-inbound-connection-mailbox.dto.js';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/test-unsaved-inbound-connection')
@Auth('tools.mailbox.create', 'tools.mailbox.update')
export class ToolsTestUnsavedInboundConnectionMailboxController {
  constructor(private readonly handler: ToolsTestUnsavedInboundConnectionMailboxHandler) {}

  @Post()
  @ApiOperation({ summary: 'test-unsaved-inbound-connection mailbox' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsMailboxConnectionTestResultDto,
  })
  async main(
    @Body() payload: ToolsTestUnsavedInboundConnectionMailboxDto,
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
