/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureMinRelationHostDialogService } from '@app/fixture/relation-host-dialog/application/min/fixture-min-relation-host-dialog.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureMinRelationHostDialogHandler {
  constructor(private readonly minService: FixtureMinRelationHostDialogService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.minService.main(column, queryStatement, constraint, handlerMeta);
  }
}
