/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerDrizzlePartnerReplicaRepository } from '@app/partner/partner-replica/infrastructure/drizzle/partner-drizzle-partner-replica.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerDeletePartnerReplicasService {
  constructor(private readonly repository: PartnerDrizzlePartnerReplicaRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const partnerReplicas = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (partnerReplicas.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
