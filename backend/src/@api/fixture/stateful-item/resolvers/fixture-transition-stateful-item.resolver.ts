/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is FixtureTransitionStatefulItemInput and the mutation returns the item.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import { FixtureStatefulItem, FixtureTransitionStatefulItemInput } from '@api/graphql.js';
import { FixtureTransitionStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.update')
export class FixtureTransitionStatefulItemResolver {
  constructor(private readonly handler: FixtureTransitionStatefulItemHandler) {}

  @Mutation('fixtureTransitionStatefulItem')
  async main(
    @Args('payload') payload: FixtureTransitionStatefulItemInput,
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
