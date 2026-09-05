/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerDeleteRemittanceByIdHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.remittance.delete')
export class BillerDeleteRemittanceByIdResolver {
  constructor(private readonly handler: BillerDeleteRemittanceByIdHandler) {}

  @Mutation('billerDeleteRemittanceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerRemittance> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
