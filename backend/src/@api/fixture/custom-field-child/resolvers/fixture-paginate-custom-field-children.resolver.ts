/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateCustomFieldChildrenHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldChild.get')
export class FixturePaginateCustomFieldChildrenResolver {
  constructor(private readonly handler: FixturePaginateCustomFieldChildrenHandler) {}

  @Query('fixturePaginateCustomFieldChildren')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
