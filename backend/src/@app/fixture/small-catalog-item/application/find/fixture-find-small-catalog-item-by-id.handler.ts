/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureFindSmallCatalogItemByIdService } from '@app/fixture/small-catalog-item/application/find/fixture-find-small-catalog-item-by-id.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindSmallCatalogItemByIdHandler {
  constructor(private readonly findByIdService: FixtureFindSmallCatalogItemByIdService) {}

  @Format(FixtureSmallCatalogItemFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    const smallCatalogItem = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!smallCatalogItem) {
      throw new NotFoundException(`FixtureSmallCatalogItem with id: ${id}, not found`);
    }

    return smallCatalogItem;
  }
}
