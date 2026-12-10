/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureCreateRelationHostViewInput, FixtureRelationHostView } from '@api/graphql.js';
import { FixtureCreateRelationHostViewService } from '@app/fixture/relation-host-view/application/create/fixture-create-relation-host-view.service.js';
import { FixtureFindRelationHostViewByIdService } from '@app/fixture/relation-host-view/application/find/fixture-find-relation-host-view-by-id.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateRelationHostViewHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateRelationHostViewService,
    private readonly findByIdService: FixtureFindRelationHostViewByIdService,
  ) {}

  @EmitEvent('fixture.relationHostView.created')
  @ApplySchema({ schema: FixtureRelationHostViewFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateRelationHostViewInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
