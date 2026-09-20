/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerUpdatePartnerReplicasInput } from '@api/graphql.js';
import { PartnerDrizzlePartnerReplicaRepository } from '@app/partner/partner-replica/infrastructure/drizzle/partner-drizzle-partner-replica.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerUpdatePartnerReplicasService {
  constructor(private readonly repository: PartnerDrizzlePartnerReplicaRepository) {}

  async main(
    payload: PartnerUpdatePartnerReplicasInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
