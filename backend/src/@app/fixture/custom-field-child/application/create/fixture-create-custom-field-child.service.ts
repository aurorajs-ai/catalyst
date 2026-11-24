/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCreateCustomFieldChildInput } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCreateCustomFieldChildService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    payload: FixtureCreateCustomFieldChildInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
