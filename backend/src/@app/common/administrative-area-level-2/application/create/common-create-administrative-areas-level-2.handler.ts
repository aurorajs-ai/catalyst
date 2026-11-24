/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel2Input } from '@api/graphql.js';
import { CommonCreateAdministrativeAreasLevel2Service } from '@app/common/administrative-area-level-2/application/create/common-create-administrative-areas-level-2.service.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateAdministrativeAreasLevel2Handler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateAdministrativeAreasLevel2Service,
  ) {}

  @EmitEvent('common.administrativeAreaLevel2.created', { returnInputPayload: true })
  @ApplySchema({ schema: CommonAdministrativeAreaLevel2FieldSchema, operation: 'create' })
  async main(
    payload: CommonCreateAdministrativeAreaLevel2Input[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
