/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff, BillerUpdateTariffByIdInput } from '@api/graphql';
import { BillerUpdateTariffByIdHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.tariff.update')
export class BillerUpdateTariffByIdResolver {
  constructor(private readonly handler: BillerUpdateTariffByIdHandler) {}

  @Mutation('billerUpdateTariffById')
  async main(
    @Args('payload') payload: BillerUpdateTariffByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerTariff> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
