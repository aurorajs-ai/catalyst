/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureCreateRelationHostViewGridMultipleItemInput } from '@api/graphql.js';
import { FixtureCreateRelationHostViewGridMultipleItemsService } from '@app/fixture/relation-host-view-grid-multiple-item/application/create/fixture-create-relation-host-view-grid-multiple-items.service.js';
import { FixtureRelationHostViewGridMultipleItemFieldSchema } from '@app/fixture/relation-host-view-grid-multiple-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateRelationHostViewGridMultipleItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateRelationHostViewGridMultipleItemsService,
  ) {}

  @EmitEvent('fixture.relationHostViewGridMultipleItem.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureRelationHostViewGridMultipleItemFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateRelationHostViewGridMultipleItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
