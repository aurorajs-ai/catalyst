/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureSumRelationHostViewService } from '@app/fixture/relation-host-view/application/sum/fixture-sum-relation-host-view.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureSumRelationHostViewHandler {
  constructor(private readonly sumService: FixtureSumRelationHostViewService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.sumService.main(column, queryStatement, constraint, handlerMeta);
  }
}
