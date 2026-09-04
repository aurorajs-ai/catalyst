/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge, BillerCreateChargeInput } from '@api/graphql';
import { BillerCreateChargeHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.charge.create')
export class BillerCreateChargeResolver {
  constructor(private readonly handler: BillerCreateChargeHandler) {}

  @Mutation('billerCreateCharge')
  async main(
    @Args('payload') payload: BillerCreateChargeInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerCharge> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
