/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateServicesService } from '@app/biller/service/application/paginate/biller-paginate-services.service';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateServicesHandler {
  constructor(private readonly paginateService: BillerPaginateServicesService) {}

  @Format(BillerServiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
