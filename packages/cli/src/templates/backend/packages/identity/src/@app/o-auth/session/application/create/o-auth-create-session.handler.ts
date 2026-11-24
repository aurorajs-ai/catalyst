/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthCreateSessionInput, OAuthSession } from '@api/graphql.js';
import { OAuthCreateSessionService } from '@app/o-auth/session/application/create/o-auth-create-session.service.js';
import { OAuthFindSessionByIdService } from '@app/o-auth/session/application/find/o-auth-find-session-by-id.service.js';
import { OAuthSessionFieldSchema } from '@app/o-auth/session/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateSessionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateSessionService,
    private readonly findByIdService: OAuthFindSessionByIdService,
  ) {}

  @EmitEvent('oAuth.session.created')
  @ApplySchema({ schema: OAuthSessionFieldSchema, operation: 'create' })
  async main(payload: OAuthCreateSessionInput, handlerMeta?: HandlerMeta): Promise<OAuthSession> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
