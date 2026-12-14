/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem, FixtureUpdateSmallCatalogItemsInput } from '@api/graphql.js';
import { FixtureGetSmallCatalogItemsService } from '@app/fixture/small-catalog-item/application/get/fixture-get-small-catalog-items.service.js';
import { FixtureUpdateSmallCatalogItemsService } from '@app/fixture/small-catalog-item/application/update/fixture-update-small-catalog-items.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateSmallCatalogItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FixtureUpdateSmallCatalogItemsService,
    private readonly getService: FixtureGetSmallCatalogItemsService,
  ) {}

  @EmitEvent('fixture.smallCatalogItem.updated')
  @ApplySchema({ schema: FixtureSmallCatalogItemFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateSmallCatalogItemsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
