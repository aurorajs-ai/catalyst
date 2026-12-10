/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureCreateRelationHostDialogInput } from '@api/graphql.js';
import { FixtureDrizzleRelationHostDialogRepository } from '@app/fixture/relation-host-dialog/infrastructure/drizzle/fixture-drizzle-relation-host-dialog.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCreateRelationHostDialogsService {
  constructor(private readonly repository: FixtureDrizzleRelationHostDialogRepository) {}

  async main(
    payload: FixtureCreateRelationHostDialogInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
