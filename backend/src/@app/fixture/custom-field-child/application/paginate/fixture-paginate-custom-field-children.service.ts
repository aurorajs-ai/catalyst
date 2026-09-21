/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateCustomFieldChildrenService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<FixtureCustomFieldChild>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
