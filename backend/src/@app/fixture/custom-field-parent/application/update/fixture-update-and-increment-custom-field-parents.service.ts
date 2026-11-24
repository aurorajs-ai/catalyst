/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureUpdateCustomFieldParentsInput } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldParentRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureUpdateAndIncrementCustomFieldParentsService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldParentRepository) {}

  async main(
    payload: FixtureUpdateCustomFieldParentsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateAndIncrement(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateAndIncrementOptions: handlerMeta?.repositoryOptions,
    });
  }
}
