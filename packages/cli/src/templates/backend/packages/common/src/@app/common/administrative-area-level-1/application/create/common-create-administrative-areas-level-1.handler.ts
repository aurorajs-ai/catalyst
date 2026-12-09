/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel1Input } from '@api/graphql.js';
import { CommonCreateAdministrativeAreasLevel1Service } from '@app/common/administrative-area-level-1/application/create/common-create-administrative-areas-level-1.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateAdministrativeAreasLevel1Handler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateAdministrativeAreasLevel1Service,
  ) {}

  @EmitEvent('common.administrativeAreaLevel1.created', { returnInputPayload: true })
  @ApplySchema({ schema: CommonAdministrativeAreaLevel1FieldSchema, operation: 'create' })
  async main(
    payload: CommonCreateAdministrativeAreaLevel1Input[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
