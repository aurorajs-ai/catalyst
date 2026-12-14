/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureFindRelationHostDialogService } from '@app/fixture/relation-host-dialog/application/find/fixture-find-relation-host-dialog.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindRelationHostDialogHandler {
  constructor(private readonly findService: FixtureFindRelationHostDialogService) {}

  @Format(FixtureRelationHostDialogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog> {
    const relationHostDialog = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!relationHostDialog) {
      throw new NotFoundException(`FixtureRelationHostDialog not found`);
    }

    return relationHostDialog;
  }
}
