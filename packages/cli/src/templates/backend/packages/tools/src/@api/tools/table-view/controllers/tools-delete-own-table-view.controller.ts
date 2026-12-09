/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsDeleteOwnTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Controller, Delete, Param } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/delete-own')
@Auth()
export class ToolsDeleteOwnTableViewController {
  constructor(private readonly handler: ToolsDeleteOwnTableViewHandler) {}

  // Authenticated only: ownership and the list's read permission are checked inside the handler.
  @Delete(':id')
  @ApiOperation({ summary: 'delete-own table-view' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Param('id') id: string,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, currentAccount, { timezone });
  }
}
