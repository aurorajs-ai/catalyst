/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCreateCustomFieldChildInput } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureUpsertCustomFieldChildService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    payload: FixtureCreateCustomFieldChildInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.upsert(payload, {
      upsertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
