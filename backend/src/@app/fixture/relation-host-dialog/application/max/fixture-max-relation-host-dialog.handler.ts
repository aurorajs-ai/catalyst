/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureMaxRelationHostDialogService } from '@app/fixture/relation-host-dialog/application/max/fixture-max-relation-host-dialog.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureMaxRelationHostDialogHandler {
  constructor(private readonly maxService: FixtureMaxRelationHostDialogService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.maxService.main(column, queryStatement, constraint, handlerMeta);
  }
}
