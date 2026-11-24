/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel3Input } from '@api/graphql.js';
import { CommonCreateAdministrativeAreasLevel3Service } from '@app/common/administrative-area-level-3/application/create/common-create-administrative-areas-level-3.service.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateAdministrativeAreasLevel3Handler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateAdministrativeAreasLevel3Service,
  ) {}

  @EmitEvent('common.administrativeAreaLevel3.created', { returnInputPayload: true })
  @ApplySchema({ schema: CommonAdministrativeAreaLevel3FieldSchema, operation: 'create' })
  async main(
    payload: CommonCreateAdministrativeAreaLevel3Input[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
