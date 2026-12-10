/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateRelationHostViewsService } from '@app/fixture/relation-host-view/application/paginate/fixture-paginate-relation-host-views.service.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateRelationHostViewsHandler {
  constructor(private readonly paginateService: FixturePaginateRelationHostViewsService) {}

  @Format(FixtureRelationHostViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
