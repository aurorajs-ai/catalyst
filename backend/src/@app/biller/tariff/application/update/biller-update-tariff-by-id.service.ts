/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerUpdateTariffByIdInput } from '@api/graphql';
import { BillerDrizzleTariffRepository } from '@app/biller/tariff/infrastructure/drizzle/biller-drizzle-tariff.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateTariffByIdService {
  constructor(private readonly repository: BillerDrizzleTariffRepository) {}

  async main(
    payload: BillerUpdateTariffByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
