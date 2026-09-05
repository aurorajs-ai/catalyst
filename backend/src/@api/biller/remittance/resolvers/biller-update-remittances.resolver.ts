/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance, BillerUpdateRemittancesInput } from '@api/graphql';
import { BillerUpdateRemittancesHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.update')
export class BillerUpdateRemittancesResolver {
  constructor(private readonly handler: BillerUpdateRemittancesHandler) {}

  @Mutation('billerUpdateRemittances')
  async main(
    @Args('payload') payload: BillerUpdateRemittancesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerRemittance[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
