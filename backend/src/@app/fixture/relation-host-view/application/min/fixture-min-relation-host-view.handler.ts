/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureMinRelationHostViewService } from '@app/fixture/relation-host-view/application/min/fixture-min-relation-host-view.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureMinRelationHostViewHandler {
  constructor(private readonly minService: FixtureMinRelationHostViewService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.minService.main(column, queryStatement, constraint, handlerMeta);
  }
}
