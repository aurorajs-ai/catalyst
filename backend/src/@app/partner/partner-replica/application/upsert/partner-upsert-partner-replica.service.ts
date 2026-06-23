/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerCreatePartnerReplicaInput } from '@api/graphql';
import { PartnerSequelizePartnerReplicaRepository } from '@app/partner/partner-replica';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerUpsertPartnerReplicaService {
  constructor(private readonly repository: PartnerSequelizePartnerReplicaRepository) {}

  async main(payload: PartnerCreatePartnerReplicaInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.upsert(payload, {
      upsertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
