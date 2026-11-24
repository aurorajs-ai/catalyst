/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild, FixtureUpdateCustomFieldChildrenInput } from '@api/graphql.js';
import { FixtureGetCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/get/fixture-get-custom-field-children.service.js';
import { FixtureUpdateCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/update/fixture-update-custom-field-children.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateCustomFieldChildrenHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FixtureUpdateCustomFieldChildrenService,
    private readonly getService: FixtureGetCustomFieldChildrenService,
  ) {}

  @EmitEvent('fixture.customFieldChild.updated')
  @ApplySchema({ schema: FixtureCustomFieldChildFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateCustomFieldChildrenInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
