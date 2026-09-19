/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerDrizzlePartnerReplicaRepository } from '@app/partner/partner-replica/infrastructure/drizzle/partner-drizzle-partner-replica.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerFindPartnerReplicaByIdService {
  constructor(private readonly repository: PartnerDrizzlePartnerReplicaRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
