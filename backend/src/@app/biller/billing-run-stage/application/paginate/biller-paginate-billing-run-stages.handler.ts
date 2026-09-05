/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingRunStagesService } from '@app/biller/billing-run-stage/application/paginate/biller-paginate-billing-run-stages.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateBillingRunStagesHandler {
  constructor(private readonly paginateService: BillerPaginateBillingRunStagesService) {}

  @Format(BillerBillingRunStageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
