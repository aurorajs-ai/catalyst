/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateTariffsService } from '@app/biller/tariff/application/paginate/biller-paginate-tariffs.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateTariffsHandler {
  constructor(private readonly paginateService: BillerPaginateTariffsService) {}

  @Format(BillerTariffFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
