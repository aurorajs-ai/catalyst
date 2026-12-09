/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FiscalPaginateTaxGroupsHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.get')
export class FiscalPaginateTaxGroupsResolver {
  constructor(private readonly handler: FiscalPaginateTaxGroupsHandler) {}

  @Query('fiscalPaginateTaxGroups')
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
