/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureSumCustomFieldChildHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.get')
export class FixtureSumCustomFieldChildResolver {
  constructor(private readonly handler: FixtureSumCustomFieldChildHandler) {}

  @Query('fixtureSumCustomFieldChild')
  async main(
    @Args('field') field: string,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
