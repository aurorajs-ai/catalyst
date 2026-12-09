/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDto, ToolsUpdateMailboxByIdDto } from '@api/tools/mailbox/index.js';
import { ToolsUpdateMailboxByIdHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/update')
@Auth('tools.mailbox.update')
export class ToolsUpdateMailboxByIdController {
  constructor(private readonly handler: ToolsUpdateMailboxByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsMailboxDto,
  })
  async main(
    @Body() payload: ToolsUpdateMailboxByIdDto,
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
