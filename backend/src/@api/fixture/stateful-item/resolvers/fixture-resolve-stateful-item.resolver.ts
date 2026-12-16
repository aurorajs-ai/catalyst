/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is FixtureResolveStatefulItemInput and the mutation returns the item. The `Upload`
 *    promise of the photo is resolved into a stream here, before the handler runs.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import { FixtureResolveStatefulItemInput, FixtureStatefulItem } from '@api/graphql.js';
import { FixtureResolveStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.update')
export class FixtureResolveStatefulItemResolver {
  constructor(private readonly handler: FixtureResolveStatefulItemHandler) {}

  @Mutation('fixtureResolveStatefulItem')
  async main(
    @Args('payload') payload: FixtureResolveStatefulItemInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureStatefulItem> {
    const upload = await payload.photo;

    return await this.handler.main(
      {
        id: payload.id,
        quantity: payload.quantity,
        photo: {
          stream: upload.createReadStream(),
          filename: upload.filename,
          mimetype: upload.mimetype,
        },
      },
      {
        currentAccount,
        timezone,
        repositoryOptions: { auditing },
      },
    );
  }
}
