/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDeleteCustomFieldParentsService } from '@app/fixture/custom-field-parent/application/delete/fixture-delete-custom-field-parents.service.js';
import { FixtureGetCustomFieldParentsService } from '@app/fixture/custom-field-parent/application/get/fixture-get-custom-field-parents.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteCustomFieldParentsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteCustomFieldParentsService,
    private readonly getService: FixtureGetCustomFieldParentsService,
  ) {}

  @EmitEvent('fixture.customFieldParent.deleted')
  @Format(FixtureCustomFieldParentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldParent[]> {
    const customFieldParents = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldParents;
  }
}
