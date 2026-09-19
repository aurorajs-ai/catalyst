/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerFindPartnerReplicaByIdService } from '@app/partner/partner-replica/application/find/partner-find-partner-replica-by-id.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class PartnerFindPartnerReplicaByIdHandler {
  constructor(private readonly findByIdService: PartnerFindPartnerReplicaByIdService) {}

  @Format(PartnerPartnerReplicaFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    const partnerReplica = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerReplica) {
      throw new NotFoundException(`PartnerPartnerReplica with id: ${id}, not found`);
    }

    return partnerReplica;
  }
}
