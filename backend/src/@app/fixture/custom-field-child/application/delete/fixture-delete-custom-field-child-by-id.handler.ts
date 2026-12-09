/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureDeleteCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/delete/fixture-delete-custom-field-child-by-id.service.js';
import { FixtureFindCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteCustomFieldChildByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteCustomFieldChildByIdService,
    private readonly findByIdService: FixtureFindCustomFieldChildByIdService,
  ) {}

  @EmitEvent('fixture.customFieldChild.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return customFieldChild;
  }
}
