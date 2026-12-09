/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureUpdateCustomFieldChildByIdInput } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureUpdateCustomFieldChildByIdService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    payload: FixtureUpdateCustomFieldChildByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
