/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerUpdateTransitsInput } from '@api/graphql';
import { BillerDrizzleTransitRepository } from '@app/biller/transit/infrastructure/drizzle/biller-drizzle-transit.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateTransitsService {
  constructor(private readonly repository: BillerDrizzleTransitRepository) {}

  async main(
    payload: BillerUpdateTransitsInput,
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
