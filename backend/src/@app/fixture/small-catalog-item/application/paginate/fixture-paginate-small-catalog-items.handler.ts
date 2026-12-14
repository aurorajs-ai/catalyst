/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateSmallCatalogItemsService } from '@app/fixture/small-catalog-item/application/paginate/fixture-paginate-small-catalog-items.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateSmallCatalogItemsHandler {
  constructor(private readonly paginateService: FixturePaginateSmallCatalogItemsService) {}

  @Format(FixtureSmallCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
