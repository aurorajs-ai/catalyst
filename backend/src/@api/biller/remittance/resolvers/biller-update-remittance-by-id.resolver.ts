/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance, BillerUpdateRemittanceByIdInput } from '@api/graphql';
import { BillerUpdateRemittanceByIdHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.update')
export class BillerUpdateRemittanceByIdResolver {
  constructor(private readonly handler: BillerUpdateRemittanceByIdHandler) {}

  @Mutation('billerUpdateRemittanceById')
  async main(
    @Args('payload') payload: BillerUpdateRemittanceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerRemittance> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
