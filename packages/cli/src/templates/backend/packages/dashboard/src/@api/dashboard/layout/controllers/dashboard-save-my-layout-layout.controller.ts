/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @Auth('dashboard.layout.update') — scoped to the authenticated account.
 *  - Body type: DashboardSaveMyLayoutInput (custom, includes items array).
 *  - @CurrentAccount() param decorator — accountId resolved from JWT principal only.
 */
import { IamAccount } from '@api/graphql.js';
import { DashboardSaveMyLayoutLayoutHandler } from '@app/dashboard/layout/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[dashboard] layout')
@Controller('dashboard/layout/save-my-layout')
@Auth('dashboard.layout.update')
export class DashboardSaveMyLayoutLayoutController {
  constructor(private readonly handler: DashboardSaveMyLayoutLayoutHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert the current account layout and replace its items' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: Record<string, unknown>,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(currentAccount.id, payload as any, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
