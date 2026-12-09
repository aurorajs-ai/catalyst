/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailboxDto } from '@api/tools/mailbox/index.js';
import { ToolsDeleteMailboxByIdHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] mailbox')
@Controller('tools/mailbox/delete')
@Auth('tools.mailbox.delete')
export class ToolsDeleteMailboxByIdController {
  constructor(private readonly handler: ToolsDeleteMailboxByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete mailbox by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsMailboxDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
