/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureCreateLargeCatalogItemInput } from '@api/graphql.js';
import { FixtureCreateLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/create/fixture-create-large-catalog-items.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateLargeCatalogItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateLargeCatalogItemsService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureLargeCatalogItemFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateLargeCatalogItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
