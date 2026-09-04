/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateChargesService } from '@app/biller/charge/application/paginate/biller-paginate-charges.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateChargesHandler {
  constructor(private readonly paginateService: BillerPaginateChargesService) {}

  @Format(BillerChargeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
