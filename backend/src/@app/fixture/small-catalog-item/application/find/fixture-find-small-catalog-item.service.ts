/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureDrizzleSmallCatalogItemRepository } from '@app/fixture/small-catalog-item/infrastructure/drizzle/fixture-drizzle-small-catalog-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindSmallCatalogItemService {
  constructor(private readonly repository: FixtureDrizzleSmallCatalogItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    const smallCatalogItem = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return smallCatalogItem;
  }
}
