/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerGetPartnerReplicasHandler } from '@app/partner/partner-replica/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('partner.partnerReplica.get')
export class PartnerGetPartnerReplicasResolver {
  constructor(private readonly handler: PartnerGetPartnerReplicasHandler) {}

  @Query('partnerGetPartnerReplicas')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<PartnerPartnerReplica[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
