/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerDrizzleTariffRepository } from '@app/biller/tariff/infrastructure/drizzle/biller-drizzle-tariff.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteTariffByIdService {
  constructor(private readonly repository: BillerDrizzleTariffRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const tariff = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(tariff.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
