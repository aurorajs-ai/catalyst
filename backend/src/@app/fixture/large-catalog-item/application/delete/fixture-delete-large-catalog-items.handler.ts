/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureDeleteLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/delete/fixture-delete-large-catalog-items.service.js';
import { FixtureGetLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/get/fixture-get-large-catalog-items.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteLargeCatalogItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteLargeCatalogItemsService,
    private readonly getService: FixtureGetLargeCatalogItemsService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.deleted')
  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem[]> {
    const largeCatalogItems = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return largeCatalogItems;
  }
}
