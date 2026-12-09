/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureDeleteCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/delete/fixture-delete-custom-field-children.service.js';
import { FixtureGetCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/get/fixture-get-custom-field-children.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteCustomFieldChildrenHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteCustomFieldChildrenService,
    private readonly getService: FixtureGetCustomFieldChildrenService,
  ) {}

  @EmitEvent('fixture.customFieldChild.deleted')
  @Format(FixtureCustomFieldChildFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild[]> {
    const customFieldChildren = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldChildren;
  }
}
