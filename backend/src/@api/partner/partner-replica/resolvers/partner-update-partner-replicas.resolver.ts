/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica, PartnerUpdatePartnerReplicasInput } from '@api/graphql';
import { PartnerUpdatePartnerReplicasHandler } from '@app/partner/partner-replica';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.update')
export class PartnerUpdatePartnerReplicasResolver {
  constructor(private readonly handler: PartnerUpdatePartnerReplicasHandler) {}

  @Mutation('partnerUpdatePartnerReplicas')
  async main(
    @Args('payload') payload: PartnerUpdatePartnerReplicasInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<PartnerPartnerReplica[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
