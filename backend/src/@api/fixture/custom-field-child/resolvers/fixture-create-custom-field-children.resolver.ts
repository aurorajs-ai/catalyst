/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCreateCustomFieldChildInput } from '@api/graphql.js';
import { FixtureCreateCustomFieldChildrenHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.create')
export class FixtureCreateCustomFieldChildrenResolver {
  constructor(private readonly handler: FixtureCreateCustomFieldChildrenHandler) {}

  @Mutation('fixtureCreateCustomFieldChildren')
  async main(
    @Args('payload') payload: FixtureCreateCustomFieldChildInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
