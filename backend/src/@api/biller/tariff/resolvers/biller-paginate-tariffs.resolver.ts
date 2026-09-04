/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateTariffsHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.tariff.get')
export class BillerPaginateTariffsResolver {
  constructor(private readonly handler: BillerPaginateTariffsHandler) {}

  @Query('billerPaginateTariffs')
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
