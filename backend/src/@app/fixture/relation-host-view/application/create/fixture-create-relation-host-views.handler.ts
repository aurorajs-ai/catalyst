/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureCreateRelationHostViewInput } from '@api/graphql.js';
import { FixtureCreateRelationHostViewsService } from '@app/fixture/relation-host-view/application/create/fixture-create-relation-host-views.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateRelationHostViewsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateRelationHostViewsService,
  ) {}

  @EmitEvent('fixture.relationHostView.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureRelationHostViewFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateRelationHostViewInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
