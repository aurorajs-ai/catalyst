/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialog } from '@api/graphql.js';
import { FixtureDrizzleRelationHostDialogRepository } from '@app/fixture/relation-host-dialog/infrastructure/drizzle/fixture-drizzle-relation-host-dialog.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindRelationHostDialogService {
  constructor(private readonly repository: FixtureDrizzleRelationHostDialogRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostDialog> {
    const relationHostDialog = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return relationHostDialog;
  }
}
