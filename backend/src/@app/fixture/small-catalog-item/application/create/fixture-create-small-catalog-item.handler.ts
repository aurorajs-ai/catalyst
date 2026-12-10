/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureCreateSmallCatalogItemInput, FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureCreateSmallCatalogItemService } from '@app/fixture/small-catalog-item/application/create/fixture-create-small-catalog-item.service.js';
import { FixtureFindSmallCatalogItemByIdService } from '@app/fixture/small-catalog-item/application/find/fixture-find-small-catalog-item-by-id.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateSmallCatalogItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateSmallCatalogItemService,
    private readonly findByIdService: FixtureFindSmallCatalogItemByIdService,
  ) {}

  @EmitEvent('fixture.smallCatalogItem.created')
  @ApplySchema({ schema: FixtureSmallCatalogItemFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateSmallCatalogItemInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
