/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerCreatePartnerReplicaInput, PartnerPartnerReplica } from '@api/graphql.js';
import { PartnerCreatePartnerReplicaService } from '@app/partner/partner-replica/application/create/partner-create-partner-replica.service.js';
import { PartnerFindPartnerReplicaByIdService } from '@app/partner/partner-replica/application/find/partner-find-partner-replica-by-id.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PartnerCreatePartnerReplicaHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: PartnerCreatePartnerReplicaService,
    private readonly findByIdService: PartnerFindPartnerReplicaByIdService,
  ) {}

  @EmitEvent('partner.partnerReplica.created')
  @ApplySchema({ schema: PartnerPartnerReplicaFieldSchema, operation: 'create' })
  async main(
    payload: PartnerCreatePartnerReplicaInput,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
