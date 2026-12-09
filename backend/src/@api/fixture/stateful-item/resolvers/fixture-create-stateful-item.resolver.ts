/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount, so the state machine entry
 *    records who created the item.
 */
import { FixtureCreateStatefulItemInput, FixtureStatefulItem } from '@api/graphql.js';
import { FixtureCreateStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.create')
export class FixtureCreateStatefulItemResolver {
  constructor(private readonly handler: FixtureCreateStatefulItemHandler) {}

  @Mutation('fixtureCreateStatefulItem')
  async main(
    @Args('payload') payload: FixtureCreateStatefulItemInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureStatefulItem> {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
