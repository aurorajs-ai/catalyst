/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog, FixtureUpdateRelationHostDialogsInput } from '@api/graphql.js';
import { FixtureGetRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/get/fixture-get-relation-host-dialogs.service.js';
import { FixtureUpdateRelationHostDialogsService } from '@app/fixture/relation-host-dialog/application/update/fixture-update-relation-host-dialogs.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateRelationHostDialogsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FixtureUpdateRelationHostDialogsService,
    private readonly getService: FixtureGetRelationHostDialogsService,
  ) {}

  @EmitEvent('fixture.relationHostDialog.updated')
  @ApplySchema({ schema: FixtureRelationHostDialogFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateRelationHostDialogsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
