/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerDrizzleServiceRepository } from '@app/biller/service/infrastructure/drizzle/biller-drizzle-service.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindServiceService {
  constructor(private readonly repository: BillerDrizzleServiceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService> {
    const service = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return service;
  }
}
