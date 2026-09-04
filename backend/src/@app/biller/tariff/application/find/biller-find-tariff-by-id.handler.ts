/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerFindTariffByIdService } from '@app/biller/tariff/application/find/biller-find-tariff-by-id.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindTariffByIdHandler {
  constructor(private readonly findByIdService: BillerFindTariffByIdService) {}

  @Format(BillerTariffFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff> {
    const tariff = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tariff) {
      throw new NotFoundException(`BillerTariff with id: ${id}, not found`);
    }

    return tariff;
  }
}
