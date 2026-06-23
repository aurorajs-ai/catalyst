/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerSequelizePartnerReplicaRepository } from '@app/partner/partner-replica';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerDeletePartnerReplicaByIdService {
  constructor(private readonly repository: PartnerSequelizePartnerReplicaRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const partnerReplica = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(partnerReplica.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
