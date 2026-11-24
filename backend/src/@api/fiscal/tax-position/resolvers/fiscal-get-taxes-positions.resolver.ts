/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalGetTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxPosition.get')
export class FiscalGetTaxesPositionsResolver {
  constructor(private readonly handler: FiscalGetTaxesPositionsHandler) {}

  @Query('fiscalGetTaxesPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalTaxPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
