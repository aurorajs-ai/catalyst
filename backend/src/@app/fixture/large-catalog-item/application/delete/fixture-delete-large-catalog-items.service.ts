/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureDrizzleLargeCatalogItemRepository } from '@app/fixture/large-catalog-item/infrastructure/drizzle/fixture-drizzle-large-catalog-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDeleteLargeCatalogItemsService {
  constructor(private readonly repository: FixtureDrizzleLargeCatalogItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const largeCatalogItems = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (largeCatalogItems.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
