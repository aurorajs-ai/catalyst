/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthBrowserSession, OAuthUpdateBrowserSessionByIdInput } from '@api/graphql.js';
import { OAuthFindBrowserSessionByIdService } from '@app/o-auth/browser-session/application/find/o-auth-find-browser-session-by-id.service.js';
import { OAuthUpdateBrowserSessionByIdService } from '@app/o-auth/browser-session/application/update/o-auth-update-browser-session-by-id.service.js';
import { OAuthBrowserSessionFieldSchema } from '@app/o-auth/browser-session/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthUpdateBrowserSessionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: OAuthUpdateBrowserSessionByIdService,
    private readonly findByIdService: OAuthFindBrowserSessionByIdService,
  ) {}

  @EmitEvent('oAuth.browserSession.updated')
  @ApplySchema({ schema: OAuthBrowserSessionFieldSchema, operation: 'update' })
  async main(
    payload: OAuthUpdateBrowserSessionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthBrowserSession> {
    const browserSession = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!browserSession) {
      throw new NotFoundException(`OAuthBrowserSession with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, browserSession);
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
