/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerDrizzleTransitRepository } from '@app/biller/transit/infrastructure/drizzle/biller-drizzle-transit.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindTransitService {
  constructor(private readonly repository: BillerDrizzleTransitRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit> {
    const transit = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return transit;
  }
}
