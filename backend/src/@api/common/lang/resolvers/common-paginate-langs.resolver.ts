/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateLangsHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.lang.get')
export class CommonPaginateLangsResolver {
  constructor(private readonly handler: CommonPaginateLangsHandler) {}

  @Query('commonPaginateLangs')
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
