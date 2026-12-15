/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureDeleteCustomFieldChildrenHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.delete')
export class FixtureDeleteCustomFieldChildrenResolver {
  constructor(private readonly handler: FixtureDeleteCustomFieldChildrenHandler) {}

  @Mutation('fixtureDeleteCustomFieldChildren')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureCustomFieldChild[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
