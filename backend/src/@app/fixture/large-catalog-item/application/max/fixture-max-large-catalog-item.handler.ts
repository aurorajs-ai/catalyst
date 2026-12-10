/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureMaxLargeCatalogItemService } from '@app/fixture/large-catalog-item/application/max/fixture-max-large-catalog-item.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureMaxLargeCatalogItemHandler {
  constructor(private readonly maxService: FixtureMaxLargeCatalogItemService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.maxService.main(column, queryStatement, constraint, handlerMeta);
  }
}
