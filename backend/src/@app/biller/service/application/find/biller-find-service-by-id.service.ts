/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerService } from '@api/graphql';
import { BillerDrizzleServiceRepository } from '@app/biller/service/infrastructure/drizzle/biller-drizzle-service.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindServiceByIdService {
  constructor(private readonly repository: BillerDrizzleServiceRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerService> {
    const service = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return service;
  }
}
