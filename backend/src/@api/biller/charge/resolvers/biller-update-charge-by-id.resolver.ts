/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge, BillerUpdateChargeByIdInput } from '@api/graphql';
import { BillerUpdateChargeByIdHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.charge.update')
export class BillerUpdateChargeByIdResolver {
  constructor(private readonly handler: BillerUpdateChargeByIdHandler) {}

  @Mutation('billerUpdateChargeById')
  async main(
    @Args('payload') payload: BillerUpdateChargeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerCharge> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
