/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica, PartnerUpdatePartnerReplicaByIdInput } from '@api/graphql.js';
import { PartnerUpsertPartnerReplicaHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.upsert')
export class PartnerUpsertPartnerReplicaResolver {
  constructor(private readonly handler: PartnerUpsertPartnerReplicaHandler) {}

  @Mutation('partnerUpsertPartnerReplica')
  async main(
    @Args('payload') payload: PartnerUpdatePartnerReplicaByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<PartnerPartnerReplica> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
