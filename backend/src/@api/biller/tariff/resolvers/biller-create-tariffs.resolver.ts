/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffInput } from '@api/graphql';
import { BillerCreateTariffsHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.tariff.create')
export class BillerCreateTariffsResolver {
  constructor(private readonly handler: BillerCreateTariffsHandler) {}

  @Mutation('billerCreateTariffs')
  async main(
    @Args('payload') payload: BillerCreateTariffInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
