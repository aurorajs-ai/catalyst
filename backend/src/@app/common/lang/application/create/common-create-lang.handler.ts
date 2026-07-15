/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { CommonCreateLangInput, CommonLang } from '@api/graphql';
import { CommonCreateLangService, CommonFindLangByIdService } from '@app/common/lang';
import { CommonLangFieldSchema } from '@app/common/lang/domain';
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
  @ApplySchema(CommonLangFieldSchema)
  async main(payload: CommonCreateLangInput, handlerMeta?: HandlerMeta): Promise<CommonLang> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
