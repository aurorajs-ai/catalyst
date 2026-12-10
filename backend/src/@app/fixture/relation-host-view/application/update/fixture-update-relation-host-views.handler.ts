/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView, FixtureUpdateRelationHostViewsInput } from '@api/graphql.js';
import { FixtureGetRelationHostViewsService } from '@app/fixture/relation-host-view/application/get/fixture-get-relation-host-views.service.js';
import { FixtureUpdateRelationHostViewsService } from '@app/fixture/relation-host-view/application/update/fixture-update-relation-host-views.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateRelationHostViewsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FixtureUpdateRelationHostViewsService,
    private readonly getService: FixtureGetRelationHostViewsService,
  ) {}

  @EmitEvent('fixture.relationHostView.updated')
  @ApplySchema({ schema: FixtureRelationHostViewFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateRelationHostViewsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
