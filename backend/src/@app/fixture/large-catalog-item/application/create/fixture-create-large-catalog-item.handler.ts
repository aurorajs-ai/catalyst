/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureCreateLargeCatalogItemInput, FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureCreateLargeCatalogItemService } from '@app/fixture/large-catalog-item/application/create/fixture-create-large-catalog-item.service.js';
import { FixtureFindLargeCatalogItemByIdService } from '@app/fixture/large-catalog-item/application/find/fixture-find-large-catalog-item-by-id.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateLargeCatalogItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateLargeCatalogItemService,
    private readonly findByIdService: FixtureFindLargeCatalogItemByIdService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.created')
  @ApplySchema({ schema: FixtureLargeCatalogItemFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateLargeCatalogItemInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
