/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureGetLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/get/fixture-get-large-catalog-items.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetLargeCatalogItemsHandler {
  constructor(private readonly getService: FixtureGetLargeCatalogItemsService) {}

  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
