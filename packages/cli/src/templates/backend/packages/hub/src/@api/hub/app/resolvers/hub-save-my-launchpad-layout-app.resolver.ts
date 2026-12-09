/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — guards all user-facing launchpad endpoints.
 *   - Input type: HubSaveMyLaunchpadLayoutInput (not HubUpdateAppByIdInput).
 *   - @CurrentAccount() param decorator for IDOR-safe account injection.
 *   - No constraint arg — the save is always scoped to the current account.
 */
import { HubSaveMyLaunchpadLayoutInput, IamAccount } from '@api/graphql.js';
import { HubSaveMyLaunchpadLayoutAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.launchpad.access')
export class HubSaveMyLaunchpadLayoutAppResolver {
  constructor(private readonly handler: HubSaveMyLaunchpadLayoutAppHandler) {}

  @Mutation('hubSaveMyLaunchpadLayoutApp')
  async main(
    @Args('payload') payload: HubSaveMyLaunchpadLayoutInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, currentAccount, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
