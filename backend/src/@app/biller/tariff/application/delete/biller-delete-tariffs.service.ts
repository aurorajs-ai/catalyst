/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerDrizzleTariffRepository } from '@app/biller/tariff/infrastructure/drizzle/biller-drizzle-tariff.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteTariffsService {
  constructor(private readonly repository: BillerDrizzleTariffRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const tariffs = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (tariffs.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
