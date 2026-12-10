/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureDeleteRelationHostDialogByIdService } from '@app/fixture/relation-host-dialog/application/delete/fixture-delete-relation-host-dialog-by-id.service.js';
import { FixtureFindRelationHostDialogByIdService } from '@app/fixture/relation-host-dialog/application/find/fixture-find-relation-host-dialog-by-id.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteRelationHostDialogByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteRelationHostDialogByIdService,
    private readonly findByIdService: FixtureFindRelationHostDialogByIdService,
  ) {}

  @EmitEvent('fixture.relationHostDialog.deleted')
  @Format(FixtureRelationHostDialogFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog> {
    const relationHostDialog = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!relationHostDialog) {
      throw new NotFoundException(`FixtureRelationHostDialog with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return relationHostDialog;
  }
}
