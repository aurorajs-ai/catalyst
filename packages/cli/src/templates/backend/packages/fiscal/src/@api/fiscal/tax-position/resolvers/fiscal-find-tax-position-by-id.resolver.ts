/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalFindTaxPositionByIdHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxPosition.get')
export class FiscalFindTaxPositionByIdResolver {
  constructor(private readonly handler: FiscalFindTaxPositionByIdHandler) {}

  @Query('fiscalFindTaxPositionById')
  async main(
    @Args('taxId') taxId: string,
    @Args('positionId') positionId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalTaxPosition> {
    return await this.handler.main(taxId, positionId, constraint, {
      timezone,
    });
  }
}
