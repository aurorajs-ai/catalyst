/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerDeletePartnerReplicasHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.delete')
export class PartnerDeletePartnerReplicasResolver {
  constructor(private readonly handler: PartnerDeletePartnerReplicasHandler) {}

  @Mutation('partnerDeletePartnerReplicas')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<PartnerPartnerReplica[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
