/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem, FixtureUpdateStatefulItemByIdInput } from '@api/graphql.js';
import { FixtureUpdateStatefulItemByIdHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.update')
export class FixtureUpdateStatefulItemByIdResolver {
  constructor(private readonly handler: FixtureUpdateStatefulItemByIdHandler) {}

  @Mutation('fixtureUpdateStatefulItemById')
  async main(
    @Args('payload') payload: FixtureUpdateStatefulItemByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureStatefulItem> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
