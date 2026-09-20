/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerCreatePartnerReplicaInput,
  PartnerPartnerReplica,
  PartnerUpdatePartnerReplicaByIdInput,
} from '@api/graphql.js';
import { PartnerFindPartnerReplicaByIdService } from '@app/partner/partner-replica/application/find/partner-find-partner-replica-by-id.service.js';
import { PartnerUpsertPartnerReplicaService } from '@app/partner/partner-replica/application/upsert/partner-upsert-partner-replica.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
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
  @ApplySchema({ schema: PartnerPartnerReplicaFieldSchema, operation: 'update' })
  async main(
    payload: PartnerUpdatePartnerReplicaByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    await this.upsertService.main(payload as PartnerCreatePartnerReplicaInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
