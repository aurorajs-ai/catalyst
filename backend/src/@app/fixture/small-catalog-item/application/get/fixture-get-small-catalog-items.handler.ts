/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureGetSmallCatalogItemsService } from '@app/fixture/small-catalog-item/application/get/fixture-get-small-catalog-items.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetSmallCatalogItemsHandler {
  constructor(private readonly getService: FixtureGetSmallCatalogItemsService) {}

  @Format(FixtureSmallCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
