/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerFindTariffByIdHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.tariff.get')
export class BillerFindTariffByIdResolver {
  constructor(private readonly handler: BillerFindTariffByIdHandler) {}

  @Query('billerFindTariffById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerTariff> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
