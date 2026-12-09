/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @Auth('dashboard.layout.update') — scoped to the authenticated account.
 *  - Payload type: DashboardSaveMyLayoutInput (custom, includes items array).
 *  - @CurrentAccount() param decorator — accountId resolved from JWT principal.
 *  - No constraint arg — the save path is always scoped to the principal.
 */
import { DashboardSaveMyLayoutInput, IamAccount } from '@api/graphql.js';
import { DashboardSaveMyLayoutLayoutHandler } from '@app/dashboard/layout/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('dashboard.layout.update')
export class DashboardSaveMyLayoutLayoutResolver {
  constructor(private readonly handler: DashboardSaveMyLayoutLayoutHandler) {}

  @Mutation('dashboardSaveMyLayoutLayout')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: DashboardSaveMyLayoutInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(currentAccount.id, payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
