/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild, FixtureUpdateCustomFieldChildrenInput } from '@api/graphql.js';
import { FixtureUpdateCustomFieldChildrenHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.update')
export class FixtureUpdateCustomFieldChildrenResolver {
  constructor(private readonly handler: FixtureUpdateCustomFieldChildrenHandler) {}

  @Mutation('fixtureUpdateCustomFieldChildren')
  async main(
    @Args('payload') payload: FixtureUpdateCustomFieldChildrenInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldChild[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
