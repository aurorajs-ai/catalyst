/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureFindLargeCatalogItemService } from '@app/fixture/large-catalog-item/application/find/fixture-find-large-catalog-item.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindLargeCatalogItemHandler {
  constructor(private readonly findService: FixtureFindLargeCatalogItemService) {}

  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem> {
    const largeCatalogItem = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!largeCatalogItem) {
      throw new NotFoundException(`FixtureLargeCatalogItem not found`);
    }

    return largeCatalogItem;
  }
}
