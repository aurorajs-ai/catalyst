/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureGetRelationHostViewsService } from '@app/fixture/relation-host-view/application/get/fixture-get-relation-host-views.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetRelationHostViewsHandler {
  constructor(private readonly getService: FixtureGetRelationHostViewsService) {}

  @Format(FixtureRelationHostViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
