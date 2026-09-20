/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerPartnerReplica, PartnerUpdatePartnerReplicaByIdInput } from '@api/graphql.js';
import { PartnerFindPartnerReplicaByIdService } from '@app/partner/partner-replica/application/find/partner-find-partner-replica-by-id.service.js';
import { PartnerUpdatePartnerReplicaByIdService } from '@app/partner/partner-replica/application/update/partner-update-partner-replica-by-id.service.js';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class PartnerUpdatePartnerReplicaByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: PartnerUpdatePartnerReplicaByIdService,
    private readonly findByIdService: PartnerFindPartnerReplicaByIdService,
  ) {}

  @EmitEvent('partner.partnerReplica.updated')
  @ApplySchema({ schema: PartnerPartnerReplicaFieldSchema, operation: 'update' })
  async main(
    payload: PartnerUpdatePartnerReplicaByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<PartnerPartnerReplica> {
    const partnerReplica = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!partnerReplica) {
      throw new NotFoundException(`PartnerPartnerReplica with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, partnerReplica);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
