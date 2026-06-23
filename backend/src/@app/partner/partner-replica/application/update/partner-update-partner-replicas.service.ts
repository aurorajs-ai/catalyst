/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import { PartnerUpdatePartnerReplicasInput } from '@api/graphql';
import { PartnerSequelizePartnerReplicaRepository } from '@app/partner/partner-replica';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PartnerUpdatePartnerReplicasService {
  constructor(private readonly repository: PartnerSequelizePartnerReplicaRepository) {}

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
