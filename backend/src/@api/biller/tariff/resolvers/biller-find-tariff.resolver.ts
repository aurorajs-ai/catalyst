/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerFindTariffHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.tariff.get')
export class BillerFindTariffResolver {
  constructor(private readonly handler: BillerFindTariffHandler) {}

  @Query('billerFindTariff')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTariff> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
