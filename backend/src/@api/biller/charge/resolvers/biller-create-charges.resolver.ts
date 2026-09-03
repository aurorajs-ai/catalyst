/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCreateChargeInput } from '@api/graphql';
import { BillerCreateChargesHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.charge.create')
export class BillerCreateChargesResolver {
  constructor(private readonly handler: BillerCreateChargesHandler) {}

  @Mutation('billerCreateCharges')
  async main(
    @Args('payload') payload: BillerCreateChargeInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
