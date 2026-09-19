/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerFindPartnerReplicaService } from '@app/partner/partner-replica/application/find/partner-find-partner-replica.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class PartnerFindPartnerReplicaHandler {
  constructor(private readonly findService: PartnerFindPartnerReplicaService) {}

  @Format(PartnerPartnerReplicaFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    const partnerReplica = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!partnerReplica) {
      throw new NotFoundException(`PartnerPartnerReplica not found`);
    }

    return partnerReplica;
  }
}
