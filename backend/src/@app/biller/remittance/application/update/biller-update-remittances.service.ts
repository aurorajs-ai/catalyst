/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerUpdateRemittancesInput } from '@api/graphql';
import { BillerDrizzleRemittanceRepository } from '@app/biller/remittance/infrastructure/drizzle/biller-drizzle-remittance.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateRemittancesService {
  constructor(private readonly repository: BillerDrizzleRemittanceRepository) {}

  async main(
    payload: BillerUpdateRemittancesInput,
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
