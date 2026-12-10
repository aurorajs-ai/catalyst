/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureUpdateSmallCatalogItemsInput } from '@api/graphql.js';
import { FixtureDrizzleSmallCatalogItemRepository } from '@app/fixture/small-catalog-item/infrastructure/drizzle/fixture-drizzle-small-catalog-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureUpdateAndIncrementSmallCatalogItemsService {
  constructor(private readonly repository: FixtureDrizzleSmallCatalogItemRepository) {}

  async main(
    payload: FixtureUpdateSmallCatalogItemsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateAndIncrement(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateAndIncrementOptions: handlerMeta?.repositoryOptions,
    });
  }
}
