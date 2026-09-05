/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateRemittancesService } from '@app/biller/remittance/application/paginate/biller-paginate-remittances.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateRemittancesHandler {
  constructor(private readonly paginateService: BillerPaginateRemittancesService) {}

  @Format(BillerRemittanceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
