/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.dashboard.access') — FIX 3: replaces bare @Auth().
 *   - @CurrentAccount() param: feeds the per-app permission filter (H2.5).
 */
import { HubApp, IamAccount } from '@api/graphql';
import { HubGetAppsHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
// Re-apply after regen — bare @Auth() was replaced with the scoped permission.
@Auth('hub.dashboard.access')
export class HubGetAppsResolver {
  constructor(private readonly handler: HubGetAppsHandler) {}

  @Query('hubGetApps')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @CurrentAccount() currentAccount?: IamAccount,
  ): Promise<HubApp[]> {
    // Narrow IamAccount.dPermissions (typed JSON) to the DashboardCaller slice the handler expects.
    // IamAccount always carries dPermissions at runtime; the cast is safe and avoids double-cast via `as unknown as`.
    return await this.handler.main(
      queryStatement,
      constraint,
      { timezone },
      currentAccount as { dPermissions?: { all?: string[] } },
    );
  }
}
