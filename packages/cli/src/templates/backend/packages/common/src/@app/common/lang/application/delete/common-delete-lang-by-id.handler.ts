/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang } from '@api/graphql.js';
import { CommonDeleteLangByIdService } from '@app/common/lang/application/delete/common-delete-lang-by-id.service.js';
import { CommonFindLangByIdService } from '@app/common/lang/application/find/common-find-lang-by-id.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonDeleteLangByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: CommonDeleteLangByIdService,
    private readonly findByIdService: CommonFindLangByIdService,
  ) {}

  @EmitEvent('common.lang.deleted')
  @Format(CommonLangFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonLang> {
    const lang = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!lang) {
      throw new NotFoundException(`CommonLang with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return lang;
  }
}
