/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent, FixtureUpdateCustomFieldParentsInput } from '@api/graphql.js';
import { FixtureGetCustomFieldParentsService } from '@app/fixture/custom-field-parent/application/get/fixture-get-custom-field-parents.service.js';
import { FixtureUpdateCustomFieldParentsService } from '@app/fixture/custom-field-parent/application/update/fixture-update-custom-field-parents.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateCustomFieldParentsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FixtureUpdateCustomFieldParentsService,
    private readonly getService: FixtureGetCustomFieldParentsService,
  ) {}

  @EmitEvent('fixture.customFieldParent.updated')
  @ApplySchema({ schema: FixtureCustomFieldParentFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateCustomFieldParentsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldParent[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
