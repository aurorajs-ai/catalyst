/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerFindTariffService } from '@app/biller/tariff/application/find/biller-find-tariff.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindTariffHandler {
  constructor(private readonly findService: BillerFindTariffService) {}

  @Format(BillerTariffFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff> {
    const tariff = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!tariff) {
      throw new NotFoundException(`BillerTariff not found`);
    }

    return tariff;
  }
}
