/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureDrizzleRelationHostViewRepository } from '@app/fixture/relation-host-view/infrastructure/drizzle/fixture-drizzle-relation-host-view.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureSumRelationHostViewService {
  constructor(private readonly repository: FixtureDrizzleRelationHostViewRepository) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.repository.sum(column, {
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
