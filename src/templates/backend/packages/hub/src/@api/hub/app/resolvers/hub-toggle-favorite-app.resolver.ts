/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.dashboard.access') — FIX 3: replaces bare @Auth().
 *   - Payload type: HubToggleFavoriteAppInput (not HubUpdateAppByIdInput).
 *   - @CurrentAccount() param decorator for account injection.
 *   - Return type: HubToggleFavoriteResult.
 */
import { HubToggleFavoriteAppInput, HubToggleFavoriteResult, IamAccount } from '@api/graphql';
import { HubToggleFavoriteAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
@Auth('hub.dashboard.access')
export class HubToggleFavoriteAppResolver {
  constructor(private readonly handler: HubToggleFavoriteAppHandler) {}

  @Mutation('hubToggleFavoriteApp')
  async main(
    @Args('payload') payload: HubToggleFavoriteAppInput,
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<HubToggleFavoriteResult> {
    return await this.handler.main(payload, currentAccount);
  }
}
