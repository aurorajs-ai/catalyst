/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLang, CommonUpdateLangByIdInput } from '@api/graphql.js';
import { CommonFindLangByIdService } from '@app/common/lang/application/find/common-find-lang-by-id.service.js';
import { CommonUpdateLangByIdService } from '@app/common/lang/application/update/common-update-lang-by-id.service.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonUpdateLangByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: CommonUpdateLangByIdService,
    private readonly findByIdService: CommonFindLangByIdService,
  ) {}

  @EmitEvent('common.lang.updated')
  @ApplySchema({ schema: CommonLangFieldSchema, operation: 'update' })
  async main(
    payload: CommonUpdateLangByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonLang> {
    const lang = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!lang) {
      throw new NotFoundException(`CommonLang with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, lang);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
