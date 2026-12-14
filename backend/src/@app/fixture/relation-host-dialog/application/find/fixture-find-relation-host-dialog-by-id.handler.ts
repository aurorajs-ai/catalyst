/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureFindRelationHostDialogByIdService } from '@app/fixture/relation-host-dialog/application/find/fixture-find-relation-host-dialog-by-id.service.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindRelationHostDialogByIdHandler {
  constructor(private readonly findByIdService: FixtureFindRelationHostDialogByIdService) {}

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

    return relationHostDialog;
  }
}
