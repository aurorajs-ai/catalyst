/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateTransitsService } from '@app/biller/transit/application/paginate/biller-paginate-transits.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateTransitsHandler {
  constructor(private readonly paginateService: BillerPaginateTransitsService) {}

  @Format(BillerTransitFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
