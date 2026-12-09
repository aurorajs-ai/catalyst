/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCreateCustomFieldChildInput, FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureCreateCustomFieldChildHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.create')
export class FixtureCreateCustomFieldChildResolver {
  constructor(private readonly handler: FixtureCreateCustomFieldChildHandler) {}

  @Mutation('fixtureCreateCustomFieldChild')
  async main(
    @Args('payload') payload: FixtureCreateCustomFieldChildInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldChild> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
