/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica, PartnerUpdatePartnerReplicaByIdInput } from '@api/graphql.js';
import { PartnerUpdatePartnerReplicaByIdHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.update')
export class PartnerUpdatePartnerReplicaByIdResolver {
  constructor(private readonly handler: PartnerUpdatePartnerReplicaByIdHandler) {}

  @Mutation('partnerUpdatePartnerReplicaById')
  async main(
    @Args('payload') payload: PartnerUpdatePartnerReplicaByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<PartnerPartnerReplica> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
