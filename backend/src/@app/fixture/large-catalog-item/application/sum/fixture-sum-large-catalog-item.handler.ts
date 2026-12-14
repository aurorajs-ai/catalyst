/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureSumLargeCatalogItemService } from '@app/fixture/large-catalog-item/application/sum/fixture-sum-large-catalog-item.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureSumLargeCatalogItemHandler {
  constructor(private readonly sumService: FixtureSumLargeCatalogItemService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.sumService.main(column, queryStatement, constraint, handlerMeta);
  }
}
