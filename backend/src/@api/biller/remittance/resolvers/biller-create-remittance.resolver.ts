/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceInput, BillerRemittance } from '@api/graphql';
import { BillerCreateRemittanceHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.create')
export class BillerCreateRemittanceResolver {
  constructor(private readonly handler: BillerCreateRemittanceHandler) {}

  @Mutation('billerCreateRemittance')
  async main(
    @Args('payload') payload: BillerCreateRemittanceInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerRemittance> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
