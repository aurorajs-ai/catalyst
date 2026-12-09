/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsGetVisibleTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Controller, Get, HttpCode, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/get-visible')
@Auth()
export class ToolsGetVisibleTableViewController {
  constructor(private readonly handler: ToolsGetVisibleTableViewHandler) {}

  // Authenticated only: the list's read permission is derived from the tableId inside the handler.
  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-visible table-view' })
  @ApiQuery({ name: 'tableId', type: String })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsTableViewDto,
    isArray: true,
  })
  async main(
    @Query('tableId') tableId: string,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(tableId, currentAccount, { timezone });
  }
}
