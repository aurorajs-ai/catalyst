/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureFindSmallCatalogItemService } from '@app/fixture/small-catalog-item/application/find/fixture-find-small-catalog-item.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindSmallCatalogItemHandler {
  constructor(private readonly findService: FixtureFindSmallCatalogItemService) {}

  @Format(FixtureSmallCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    const smallCatalogItem = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!smallCatalogItem) {
      throw new NotFoundException(`FixtureSmallCatalogItem not found`);
    }

    return smallCatalogItem;
  }
}
