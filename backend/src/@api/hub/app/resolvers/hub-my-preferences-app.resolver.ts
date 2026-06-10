/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.dashboard.access') — FIX 3: replaces bare @Auth().
 *   - No query/constraint args — result is always scoped to currentAccount.
 *   - @CurrentAccount() param decorator for account injection.
 *   - Return type: HubAppPreference[].
 */
import { HubAppPreference, IamAccount } from '@api/graphql';
import { HubMyPreferencesAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
@Auth('hub.dashboard.access')
export class HubMyPreferencesAppResolver {
  constructor(private readonly handler: HubMyPreferencesAppHandler) {}

  @Query('hubMyPreferencesApp')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<HubAppPreference[]> {
    return await this.handler.main(currentAccount);
  }
}
