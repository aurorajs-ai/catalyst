/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureGetRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/get/fixture-get-relation-host-dialogs.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetRelationHostDialogsHandler {
  constructor(private readonly getService: FixtureGetRelationHostDialogsService) {}

  @Format(FixtureRelationHostDialogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
