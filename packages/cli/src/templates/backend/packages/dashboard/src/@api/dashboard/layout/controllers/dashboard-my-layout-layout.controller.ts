/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @Auth('dashboard.layout.get') — scoped to the authenticated account.
 *  - No body payload — result is always scoped to currentAccount.
 *  - @CurrentAccount() param decorator for account injection.
 */
import { IamAccount } from '@api/graphql.js';
import { DashboardMyLayoutLayoutHandler } from '@app/dashboard/layout/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[dashboard] layout')
@Controller('dashboard/layout/my-layout')
@Auth('dashboard.layout.get')
export class DashboardMyLayoutLayoutController {
  constructor(private readonly handler: DashboardMyLayoutLayoutHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Return the persisted layout for the current account' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.' })
  async main(@CurrentAccount() currentAccount: IamAccount) {
    return await this.handler.main(currentAccount.id);
  }
}
