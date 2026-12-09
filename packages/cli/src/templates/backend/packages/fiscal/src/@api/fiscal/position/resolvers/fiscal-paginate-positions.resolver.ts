/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FiscalPaginatePositionsHandler } from '@app/fiscal/position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.position.get')
export class FiscalPaginatePositionsResolver {
  constructor(private readonly handler: FiscalPaginatePositionsHandler) {}

  @Query('fiscalPaginatePositions')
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
