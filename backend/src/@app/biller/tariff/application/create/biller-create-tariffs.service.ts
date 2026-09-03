/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffInput } from '@api/graphql';
import { BillerDrizzleTariffRepository } from '@app/biller/tariff/infrastructure/drizzle/biller-drizzle-tariff.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateTariffsService {
  constructor(private readonly repository: BillerDrizzleTariffRepository) {}

  async main(payload: BillerCreateTariffInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
