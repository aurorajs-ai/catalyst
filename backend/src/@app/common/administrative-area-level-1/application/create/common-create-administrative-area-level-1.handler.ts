/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import {
  CommonAdministrativeAreaLevel1,
  CommonCreateAdministrativeAreaLevel1Input,
} from '@api/graphql.js';
import { CommonCreateAdministrativeAreaLevel1Service } from '@app/common/administrative-area-level-1/application/create/common-create-administrative-area-level-1.service.js';
import { CommonFindAdministrativeAreaLevel1ByIdService } from '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1-by-id.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateAdministrativeAreaLevel1Handler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateAdministrativeAreaLevel1Service,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel1ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel1.created')
  @ApplySchema({ schema: CommonAdministrativeAreaLevel1FieldSchema, operation: 'create' })
  async main(
    payload: CommonCreateAdministrativeAreaLevel1Input,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
