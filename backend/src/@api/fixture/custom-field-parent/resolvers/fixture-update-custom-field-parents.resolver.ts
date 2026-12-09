/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent, FixtureUpdateCustomFieldParentsInput } from '@api/graphql.js';
import { FixtureUpdateCustomFieldParentsHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldParent.update')
export class FixtureUpdateCustomFieldParentsResolver {
  constructor(private readonly handler: FixtureUpdateCustomFieldParentsHandler) {}

  @Mutation('fixtureUpdateCustomFieldParents')
  async main(
    @Args('payload') payload: FixtureUpdateCustomFieldParentsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldParent[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
