/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginatePromotionsService } from '@app/biller/promotion/application/paginate/biller-paginate-promotions.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginatePromotionsHandler {
  constructor(private readonly paginateService: BillerPaginatePromotionsService) {}

  @Format(BillerPromotionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
