/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureDrizzleRelationHostDialogRepository } from '@app/fixture/relation-host-dialog/infrastructure/drizzle/fixture-drizzle-relation-host-dialog.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDeleteRelationHostDialogsService {
  constructor(private readonly repository: FixtureDrizzleRelationHostDialogRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const relationHostDialogs = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (relationHostDialogs.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
