/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql';
import { PartnerSequelizePartnerReplicaRepository } from '@app/partner/partner-replica';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerFindPartnerReplicaByIdService {
  constructor(private readonly repository: PartnerSequelizePartnerReplicaRepository) {}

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
