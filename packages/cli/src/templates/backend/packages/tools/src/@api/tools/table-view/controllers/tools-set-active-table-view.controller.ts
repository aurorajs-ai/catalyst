/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSetActiveTableViewDto, ToolsTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsSetActiveTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/set-active')
@Auth()
export class ToolsSetActiveTableViewController {
  constructor(private readonly handler: ToolsSetActiveTableViewHandler) {}

  // Authenticated only: the pointer lives in the default view of the account of the token and the
  // list's read permission is derived from the tableId inside the handler.
  @Put()
  @ApiOperation({ summary: 'set-active table-view' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsTableViewDto,
  })
  async main(
    @Body() payload: ToolsSetActiveTableViewDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
