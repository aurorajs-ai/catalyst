/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureFindLargeCatalogItemByIdService } from '@app/fixture/large-catalog-item/application/find/fixture-find-large-catalog-item-by-id.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindLargeCatalogItemByIdHandler {
  constructor(private readonly findByIdService: FixtureFindLargeCatalogItemByIdService) {}

  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem> {
    const largeCatalogItem = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!largeCatalogItem) {
      throw new NotFoundException(`FixtureLargeCatalogItem with id: ${id}, not found`);
    }

    return largeCatalogItem;
  }
}
