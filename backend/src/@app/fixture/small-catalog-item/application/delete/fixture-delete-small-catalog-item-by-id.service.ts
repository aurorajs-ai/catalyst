/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureDrizzleSmallCatalogItemRepository } from '@app/fixture/small-catalog-item/infrastructure/drizzle/fixture-drizzle-small-catalog-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureDeleteSmallCatalogItemByIdService {
  constructor(private readonly repository: FixtureDrizzleSmallCatalogItemRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const smallCatalogItem = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!smallCatalogItem) throw new NotFoundException('FixtureSmallCatalogItem not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
