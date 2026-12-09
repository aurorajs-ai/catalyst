/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @Auth('dashboard.layout.get') — scoped to the authenticated account.
 *  - No query/constraint args — result is always scoped to currentAccount.
 *  - @CurrentAccount() param decorator for account injection.
 *  - Return type: DashboardLayout | null (single layout per account).
 */
import { DashboardLayout, IamAccount } from '@api/graphql.js';
import { DashboardMyLayoutLayoutHandler } from '@app/dashboard/layout/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('dashboard.layout.get')
export class DashboardMyLayoutLayoutResolver {
  constructor(private readonly handler: DashboardMyLayoutLayoutHandler) {}

  @Query('dashboardMyLayoutLayout')
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<DashboardLayout | null> {
    return await this.handler.main(currentAccount.id);
  }
}
