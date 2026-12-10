/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/paginate/fixture-paginate-large-catalog-items.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateLargeCatalogItemsHandler {
  constructor(private readonly paginateService: FixturePaginateLargeCatalogItemsService) {}

  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
