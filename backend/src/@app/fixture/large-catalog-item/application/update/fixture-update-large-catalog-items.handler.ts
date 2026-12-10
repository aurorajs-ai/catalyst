/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem, FixtureUpdateLargeCatalogItemsInput } from '@api/graphql.js';
import { FixtureGetLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/get/fixture-get-large-catalog-items.service.js';
import { FixtureUpdateLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/update/fixture-update-large-catalog-items.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateLargeCatalogItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FixtureUpdateLargeCatalogItemsService,
    private readonly getService: FixtureGetLargeCatalogItemsService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.updated')
  @ApplySchema({ schema: FixtureLargeCatalogItemFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateLargeCatalogItemsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
