/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild, FixtureUpdateCustomFieldChildByIdInput } from '@api/graphql.js';
import { FixtureUpsertCustomFieldChildHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.upsert')
export class FixtureUpsertCustomFieldChildResolver {
  constructor(private readonly handler: FixtureUpsertCustomFieldChildHandler) {}

  @Mutation('fixtureUpsertCustomFieldChild')
  async main(
    @Args('payload') payload: FixtureUpdateCustomFieldChildByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldChild> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
