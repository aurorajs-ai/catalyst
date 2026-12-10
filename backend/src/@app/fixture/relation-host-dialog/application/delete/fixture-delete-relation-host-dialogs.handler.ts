/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureDeleteRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/delete/fixture-delete-relation-host-dialogs.service.js';
import { FixtureGetRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/get/fixture-get-relation-host-dialogs.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteRelationHostDialogsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteRelationHostDialogsService,
    private readonly getService: FixtureGetRelationHostDialogsService,
  ) {}

  @EmitEvent('fixture.relationHostDialog.deleted')
  @Format(FixtureRelationHostDialogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog[]> {
    const relationHostDialogs = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return relationHostDialogs;
  }
}
