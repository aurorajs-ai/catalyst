/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - Payload type: HubToggleFavoriteAppInput (not HubUpdateAppByIdInput).
 *   - @CurrentAccount() param decorator for account injection.
 *   - Return type: HubToggleFavoriteResult.
 */
import { HubToggleFavoriteAppInput, HubToggleFavoriteResult, IamAccount } from '@api/graphql.js';
import { HubToggleFavoriteAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
// FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints.
@Auth('hub.launchpad.access')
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
