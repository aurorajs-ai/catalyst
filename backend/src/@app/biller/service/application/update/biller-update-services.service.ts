/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerUpdateServicesInput } from '@api/graphql';
import { BillerDrizzleServiceRepository } from '@app/biller/service/infrastructure/drizzle/biller-drizzle-service.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateServicesService {
  constructor(private readonly repository: BillerDrizzleServiceRepository) {}

  async main(
    payload: BillerUpdateServicesInput,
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
