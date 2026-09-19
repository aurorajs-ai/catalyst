/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerFindPartnerReplicaByIdHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.get')
export class PartnerFindPartnerReplicaByIdResolver {
  constructor(private readonly handler: PartnerFindPartnerReplicaByIdHandler) {}

  @Query('partnerFindPartnerReplicaById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<PartnerPartnerReplica> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
