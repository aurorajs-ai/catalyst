/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.dashboard.access') — FIX 3: replaces bare @Auth().
 *   - Payload type: HubReorderAppsInput (not HubUpdateAppByIdInput).
 *   - @CurrentAccount() param decorator for account injection.
 */
import { HubReorderAppsInput, IamAccount } from '@api/graphql';
import { HubReorderAppsAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
@Auth('hub.dashboard.access')
export class HubReorderAppsAppResolver {
  constructor(private readonly handler: HubReorderAppsAppHandler) {}

  @Mutation('hubReorderAppsApp')
  async main(
    @Args('payload') payload: HubReorderAppsInput,
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<boolean> {
    return await this.handler.main(payload, currentAccount);
  }
}
