/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2,
  CommonCreateAdministrativeAreaLevel2Input,
} from '@api/graphql.js';
import { CommonCreateAdministrativeAreaLevel2Service } from '@app/common/administrative-area-level-2/application/create/common-create-administrative-area-level-2.service.js';
import { CommonFindAdministrativeAreaLevel2ByIdService } from '@app/common/administrative-area-level-2/application/find/common-find-administrative-area-level-2-by-id.service.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateAdministrativeAreaLevel2Handler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateAdministrativeAreaLevel2Service,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel2ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel2.created')
  @ApplySchema({ schema: CommonAdministrativeAreaLevel2FieldSchema, operation: 'create' })
  async main(
    payload: CommonCreateAdministrativeAreaLevel2Input,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
