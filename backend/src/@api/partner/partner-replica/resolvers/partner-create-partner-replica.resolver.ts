/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerCreatePartnerReplicaInput, PartnerPartnerReplica } from '@api/graphql';
import { PartnerCreatePartnerReplicaHandler } from '@app/partner/partner-replica';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.create')
export class PartnerCreatePartnerReplicaResolver {
  constructor(private readonly handler: PartnerCreatePartnerReplicaHandler) {}

  @Mutation('partnerCreatePartnerReplica')
  async main(
    @Args('payload') payload: PartnerCreatePartnerReplicaInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<PartnerPartnerReplica> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
