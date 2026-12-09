/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCountCustomFieldChildHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.get')
export class FixtureCountCustomFieldChildResolver {
  constructor(private readonly handler: FixtureCountCustomFieldChildHandler) {}

  @Query('fixtureCountCustomFieldChild')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
