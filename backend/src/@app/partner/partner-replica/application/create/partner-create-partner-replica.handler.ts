/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerCreatePartnerReplicaInput, PartnerPartnerReplica } from '@api/graphql';
import {
  PartnerCreatePartnerReplicaService,
  PartnerFindPartnerReplicaByIdService,
} from '@app/partner/partner-replica';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain';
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
  @ApplySchema(PartnerPartnerReplicaFieldSchema)
  async main(
    payload: PartnerCreatePartnerReplicaInput,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
