/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonCreateLangInput, CommonLang } from '@api/graphql.js';
import { CommonCreateLangService } from '@app/common/lang/application/create/common-create-lang.service.js';
import { CommonFindLangByIdService } from '@app/common/lang/application/find/common-find-lang-by-id.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateLangHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateLangService,
    private readonly findByIdService: CommonFindLangByIdService,
  ) {}

  @EmitEvent('common.lang.created')
  @ApplySchema({ schema: CommonLangFieldSchema, operation: 'create' })
  async main(payload: CommonCreateLangInput, handlerMeta?: HandlerMeta): Promise<CommonLang> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
