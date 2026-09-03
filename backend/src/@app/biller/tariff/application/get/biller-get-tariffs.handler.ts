/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerGetTariffsService } from '@app/biller/tariff/application/get/biller-get-tariffs.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetTariffsHandler {
  constructor(private readonly getService: BillerGetTariffsService) {}

  @Format(BillerTariffFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
