/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica, PartnerUpdatePartnerReplicasInput } from '@api/graphql.js';
import { PartnerGetPartnerReplicasService } from '@app/partner/partner-replica/application/get/partner-get-partner-replicas.service.js';
import { PartnerUpdatePartnerReplicasService } from '@app/partner/partner-replica/application/update/partner-update-partner-replicas.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PartnerUpdatePartnerReplicasHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: PartnerUpdatePartnerReplicasService,
    private readonly getService: PartnerGetPartnerReplicasService,
  ) {}

  @EmitEvent('partner.partnerReplica.updated')
  @ApplySchema({ schema: PartnerPartnerReplicaFieldSchema, operation: 'update' })
  async main(
    payload: PartnerUpdatePartnerReplicasInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
