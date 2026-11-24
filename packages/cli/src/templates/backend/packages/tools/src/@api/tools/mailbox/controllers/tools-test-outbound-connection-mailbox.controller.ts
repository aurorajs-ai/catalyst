/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsTestOutboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsMailboxConnectionTestResultDto } from '../dto/tools-mailbox-connection-test-result.dto.js';
import { ToolsTestOutboundConnectionMailboxDto } from '../dto/tools-test-outbound-connection-mailbox.dto.js';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/test-outbound-connection')
@Auth('tools.mailbox.update')
export class ToolsTestOutboundConnectionMailboxController {
  constructor(private readonly handler: ToolsTestOutboundConnectionMailboxHandler) {}

  @Post()
  @ApiOperation({ summary: 'test-outbound-connection mailbox' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsMailboxConnectionTestResultDto,
  })
  async main(
    @Body() payload: ToolsTestOutboundConnectionMailboxDto,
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
