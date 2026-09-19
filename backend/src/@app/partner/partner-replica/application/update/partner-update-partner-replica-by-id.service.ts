/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerUpdatePartnerReplicaByIdInput } from '@api/graphql.js';
import { PartnerDrizzlePartnerReplicaRepository } from '@app/partner/partner-replica/infrastructure/drizzle/partner-drizzle-partner-replica.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerUpdatePartnerReplicaByIdService {
  constructor(private readonly repository: PartnerDrizzlePartnerReplicaRepository) {}

  async main(
    payload: PartnerUpdatePartnerReplicaByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
