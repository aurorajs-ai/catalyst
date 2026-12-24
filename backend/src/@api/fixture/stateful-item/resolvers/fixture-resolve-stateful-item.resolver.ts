/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is FixtureResolveStatefulItemInput and the mutation returns the item. The `Upload`
 *    promise of the photo is resolved into a stream here, before the handler runs. The stream opens
 *    the upload on its FIRST READ: an open upload that nobody reads yet has no `error` listener, so
 *    a client that disconnects would end the process.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import { FixtureResolveStatefulItemInput, FixtureStatefulItem } from '@api/graphql.js';
import { FixtureResolveStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { Readable } from 'node:stream';

@Resolver()
@Auth('fixture.statefulItem.update')
export class FixtureResolveStatefulItemResolver {
  constructor(private readonly handler: FixtureResolveStatefulItemHandler) {}

  @Mutation('fixtureResolveStatefulItem')
  async main(
    @Args('payload') payload: FixtureResolveStatefulItemInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<FixtureStatefulItem> {
    const upload = await payload.photo;

    return await this.handler.main(
      {
        id: payload.id,
        quantity: payload.quantity,
        photo: {
          stream: Readable.from(
            (async function* () {
              yield* upload.createReadStream();
            })(),
            { objectMode: false },
          ),
          filename: upload.filename,
          mimetype: upload.mimetype,
        },
      },
      {
        currentAccount,
        timezone,
      },
    );
  }
}
