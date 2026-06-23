/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerCreatePartnerReplicaInput,
  PartnerPartnerReplica,
  PartnerUpdatePartnerReplicaByIdInput,
} from '@api/graphql';
import {
  PartnerFindPartnerReplicaByIdService,
  PartnerUpsertPartnerReplicaService,
} from '@app/partner/partner-replica';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PartnerUpsertPartnerReplicaHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: PartnerUpsertPartnerReplicaService,
    private readonly findByIdService: PartnerFindPartnerReplicaByIdService,
  ) {}

  @EmitEvent('partner.partnerReplica.upserted')
  @ApplySchema(PartnerPartnerReplicaFieldSchema)
  async main(
    payload: PartnerUpdatePartnerReplicaByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    await this.upsertService.main(payload as PartnerCreatePartnerReplicaInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
