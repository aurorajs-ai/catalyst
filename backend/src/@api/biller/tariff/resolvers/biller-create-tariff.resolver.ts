/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffInput, BillerTariff } from '@api/graphql';
import { BillerCreateTariffHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.tariff.create')
export class BillerCreateTariffResolver {
  constructor(private readonly handler: BillerCreateTariffHandler) {}

  @Mutation('billerCreateTariff')
  async main(
    @Args('payload') payload: BillerCreateTariffInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerTariff> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
