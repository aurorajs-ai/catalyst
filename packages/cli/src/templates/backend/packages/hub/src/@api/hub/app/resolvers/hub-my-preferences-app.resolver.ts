/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - No query/constraint args — result is always scoped to currentAccount.
 *   - @CurrentAccount() param decorator for account injection.
 *   - Return type: HubAppPreference[].
 */
import { HubAppPreference, IamAccount } from '@api/graphql.js';
import { HubMyPreferencesAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints.
@Auth('hub.launchpad.access')
export class HubMyPreferencesAppResolver {
  constructor(private readonly handler: HubMyPreferencesAppHandler) {}

  @Query('hubMyPreferencesApp')
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<HubAppPreference[]> {
    return await this.handler.main(currentAccount);
  }
}
