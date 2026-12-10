/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureDrizzleSmallCatalogItemRepository } from '@app/fixture/small-catalog-item/infrastructure/drizzle/fixture-drizzle-small-catalog-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindSmallCatalogItemByIdService {
  constructor(private readonly repository: FixtureDrizzleSmallCatalogItemRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    const smallCatalogItem = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return smallCatalogItem;
  }
}
