/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureDrizzleLargeCatalogItemRepository } from '@app/fixture/large-catalog-item/infrastructure/drizzle/fixture-drizzle-large-catalog-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindLargeCatalogItemService {
  constructor(private readonly repository: FixtureDrizzleLargeCatalogItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem> {
    const largeCatalogItem = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return largeCatalogItem;
  }
}
