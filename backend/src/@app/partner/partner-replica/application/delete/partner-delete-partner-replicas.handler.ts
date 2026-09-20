/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerDeletePartnerReplicasService } from '@app/partner/partner-replica/application/delete/partner-delete-partner-replicas.service.js';
import { PartnerGetPartnerReplicasService } from '@app/partner/partner-replica/application/get/partner-get-partner-replicas.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PartnerDeletePartnerReplicasHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: PartnerDeletePartnerReplicasService,
    private readonly getService: PartnerGetPartnerReplicasService,
  ) {}

  @EmitEvent('partner.partnerReplica.deleted')
  @Format(PartnerPartnerReplicaFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica[]> {
    const partnerReplicas = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return partnerReplicas;
  }
}
