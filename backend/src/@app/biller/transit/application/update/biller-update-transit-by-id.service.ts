/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerUpdateTransitByIdInput } from '@api/graphql';
import { BillerDrizzleTransitRepository } from '@app/biller/transit/infrastructure/drizzle/biller-drizzle-transit.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateTransitByIdService {
  constructor(private readonly repository: BillerDrizzleTransitRepository) {}

  async main(
    payload: BillerUpdateTransitByIdInput,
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
