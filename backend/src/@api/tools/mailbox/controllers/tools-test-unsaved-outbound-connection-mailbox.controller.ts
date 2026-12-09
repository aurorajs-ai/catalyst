/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsTestUnsavedOutboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsMailboxConnectionTestResultDto } from '../dto/tools-mailbox-connection-test-result.dto.js';
import { ToolsTestUnsavedOutboundConnectionMailboxDto } from '../dto/tools-test-unsaved-outbound-connection-mailbox.dto.js';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/test-unsaved-outbound-connection')
@Auth('tools.mailbox.create', 'tools.mailbox.update')
export class ToolsTestUnsavedOutboundConnectionMailboxController {
  constructor(private readonly handler: ToolsTestUnsavedOutboundConnectionMailboxHandler) {}

  @Post()
  @ApiOperation({ summary: 'test-unsaved-outbound-connection mailbox' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsMailboxConnectionTestResultDto,
  })
  async main(
    @Body() payload: ToolsTestUnsavedOutboundConnectionMailboxDto,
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
