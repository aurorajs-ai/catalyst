/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthSession, OAuthUpdateSessionByIdInput } from '@api/graphql.js';
import { OAuthFindSessionByIdService } from '@app/o-auth/session/application/find/o-auth-find-session-by-id.service.js';
import { OAuthUpdateSessionByIdService } from '@app/o-auth/session/application/update/o-auth-update-session-by-id.service.js';
import { OAuthSessionFieldSchema } from '@app/o-auth/session/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthUpdateSessionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: OAuthUpdateSessionByIdService,
    private readonly findByIdService: OAuthFindSessionByIdService,
  ) {}

  @EmitEvent('oAuth.session.updated')
  @ApplySchema({ schema: OAuthSessionFieldSchema, operation: 'update' })
  async main(
    payload: OAuthUpdateSessionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthSession> {
    const session = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!session) {
      throw new NotFoundException(`OAuthSession with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, session);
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
