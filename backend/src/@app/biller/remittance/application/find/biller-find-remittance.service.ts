/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerDrizzleRemittanceRepository } from '@app/biller/remittance/infrastructure/drizzle/biller-drizzle-remittance.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindRemittanceService {
  constructor(private readonly repository: BillerDrizzleRemittanceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance> {
    const remittance = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return remittance;
  }
}
