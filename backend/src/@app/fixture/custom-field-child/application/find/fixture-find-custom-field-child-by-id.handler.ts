/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureFindCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FixtureFindCustomFieldChildByIdHandler {
  constructor(private readonly findByIdService: FixtureFindCustomFieldChildByIdService) {}

  @Format(FixtureCustomFieldChildFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    const customFieldChild = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldChild) {
      throw new NotFoundException(`FixtureCustomFieldChild with id: ${id}, not found`);
    }

    return customFieldChild;
  }
}
