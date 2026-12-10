/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureDrizzleRelationHostViewRepository } from '@app/fixture/relation-host-view/infrastructure/drizzle/fixture-drizzle-relation-host-view.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateRelationHostViewsService {
  constructor(private readonly repository: FixtureDrizzleRelationHostViewRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<FixtureRelationHostView>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
