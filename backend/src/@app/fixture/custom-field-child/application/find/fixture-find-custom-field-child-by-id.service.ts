/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindCustomFieldChildByIdService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    const customFieldChild = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return customFieldChild;
  }
}
