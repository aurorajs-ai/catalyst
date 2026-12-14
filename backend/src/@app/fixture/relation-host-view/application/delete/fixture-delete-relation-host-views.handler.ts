/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureDeleteRelationHostViewsService } from '@app/fixture/relation-host-view/application/delete/fixture-delete-relation-host-views.service.js';
import { FixtureGetRelationHostViewsService } from '@app/fixture/relation-host-view/application/get/fixture-get-relation-host-views.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteRelationHostViewsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteRelationHostViewsService,
    private readonly getService: FixtureGetRelationHostViewsService,
  ) {}

  @EmitEvent('fixture.relationHostView.deleted')
  @Format(FixtureRelationHostViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView[]> {
    const relationHostViews = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return relationHostViews;
  }
}
