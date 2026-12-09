/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalFindTaxGroupHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.get')
export class FiscalFindTaxGroupResolver {
  constructor(private readonly handler: FiscalFindTaxGroupHandler) {}

  @Query('fiscalFindTaxGroup')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalTaxGroup> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
