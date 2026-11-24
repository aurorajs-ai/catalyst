/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonCreateLangInput } from '@api/graphql.js';
import { CommonCreateLangsService } from '@app/common/lang/application/create/common-create-langs.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateLangsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateLangsService,
  ) {}

  @EmitEvent('common.lang.created', { returnInputPayload: true })
  @ApplySchema({ schema: CommonLangFieldSchema, operation: 'create' })
  async main(payload: CommonCreateLangInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
