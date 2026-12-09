/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild, FixtureUpdateCustomFieldChildByIdInput } from '@api/graphql.js';
import { FixtureUpdateCustomFieldChildByIdHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.update')
export class FixtureUpdateCustomFieldChildByIdResolver {
  constructor(private readonly handler: FixtureUpdateCustomFieldChildByIdHandler) {}

  @Mutation('fixtureUpdateCustomFieldChildById')
  async main(
    @Args('payload') payload: FixtureUpdateCustomFieldChildByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldChild> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
