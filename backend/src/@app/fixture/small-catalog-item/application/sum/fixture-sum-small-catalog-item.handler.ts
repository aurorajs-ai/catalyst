/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSumSmallCatalogItemService } from '@app/fixture/small-catalog-item/application/sum/fixture-sum-small-catalog-item.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureSumSmallCatalogItemHandler {
  constructor(private readonly sumService: FixtureSumSmallCatalogItemService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.sumService.main(column, queryStatement, constraint, handlerMeta);
  }
}
