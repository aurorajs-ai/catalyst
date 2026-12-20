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
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const relationHostViews = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return relationHostViews;
  }
}
