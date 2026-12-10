/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureCreateSmallCatalogItemInput } from '@api/graphql.js';
import { FixtureCreateSmallCatalogItemsService } from '@app/fixture/small-catalog-item/application/create/fixture-create-small-catalog-items.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateSmallCatalogItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateSmallCatalogItemsService,
  ) {}

  @EmitEvent('fixture.smallCatalogItem.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureSmallCatalogItemFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateSmallCatalogItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
