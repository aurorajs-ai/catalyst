/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceInput } from '@api/graphql';
import { BillerCreateRemittancesHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.create')
export class BillerCreateRemittancesResolver {
  constructor(private readonly handler: BillerCreateRemittancesHandler) {}

  @Mutation('billerCreateRemittances')
  async main(
    @Args('payload') payload: BillerCreateRemittanceInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
