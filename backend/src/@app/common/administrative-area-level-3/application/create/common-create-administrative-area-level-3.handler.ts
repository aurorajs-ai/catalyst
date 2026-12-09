/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import {
  CommonAdministrativeAreaLevel3,
  CommonCreateAdministrativeAreaLevel3Input,
} from '@api/graphql.js';
import { CommonCreateAdministrativeAreaLevel3Service } from '@app/common/administrative-area-level-3/application/create/common-create-administrative-area-level-3.service.js';
import { CommonFindAdministrativeAreaLevel3ByIdService } from '@app/common/administrative-area-level-3/application/find/common-find-administrative-area-level-3-by-id.service.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateAdministrativeAreaLevel3Handler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateAdministrativeAreaLevel3Service,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel3ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel3.created')
  @ApplySchema({ schema: CommonAdministrativeAreaLevel3FieldSchema, operation: 'create' })
  async main(
    payload: CommonCreateAdministrativeAreaLevel3Input,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel3> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
