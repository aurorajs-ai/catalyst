/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureCreateSmallCatalogItemInput } from '@api/graphql.js';
import { FixtureDrizzleSmallCatalogItemRepository } from '@app/fixture/small-catalog-item/infrastructure/drizzle/fixture-drizzle-small-catalog-item.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCreateSmallCatalogItemsService {
  constructor(private readonly repository: FixtureDrizzleSmallCatalogItemRepository) {}

  async main(
    payload: FixtureCreateSmallCatalogItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
