/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsCreateMailboxDto, ToolsMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsCreateMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/create')
@Auth('tools.mailbox.create')
export class ToolsCreateMailboxController {
  constructor(private readonly handler: ToolsCreateMailboxHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create mailbox' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsMailboxDto,
  })
  async main(
    @Body() payload: ToolsCreateMailboxDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
