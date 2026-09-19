/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerDrizzlePartnerReplicaRepository } from '@app/partner/partner-replica/infrastructure/drizzle/partner-drizzle-partner-replica.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerPaginatePartnerReplicasService {
  constructor(private readonly repository: PartnerDrizzlePartnerReplicaRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<PartnerPartnerReplica>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
