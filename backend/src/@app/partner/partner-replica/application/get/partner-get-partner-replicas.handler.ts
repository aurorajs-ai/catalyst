/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerGetPartnerReplicasService } from '@app/partner/partner-replica/application/get/partner-get-partner-replicas.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerGetPartnerReplicasHandler {
  constructor(private readonly getService: PartnerGetPartnerReplicasService) {}

  @Format(PartnerPartnerReplicaFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
