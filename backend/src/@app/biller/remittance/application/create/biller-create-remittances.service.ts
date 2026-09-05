/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceInput } from '@api/graphql';
import { BillerDrizzleRemittanceRepository } from '@app/biller/remittance/infrastructure/drizzle/biller-drizzle-remittance.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateRemittancesService {
  constructor(private readonly repository: BillerDrizzleRemittanceRepository) {}

  async main(payload: BillerCreateRemittanceInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
