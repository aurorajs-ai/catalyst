/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthBrowserSession, OAuthCreateBrowserSessionInput } from '@api/graphql.js';
import { OAuthCreateBrowserSessionService } from '@app/o-auth/browser-session/application/create/o-auth-create-browser-session.service.js';
import { OAuthFindBrowserSessionByIdService } from '@app/o-auth/browser-session/application/find/o-auth-find-browser-session-by-id.service.js';
import { OAuthBrowserSessionFieldSchema } from '@app/o-auth/browser-session/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateBrowserSessionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateBrowserSessionService,
    private readonly findByIdService: OAuthFindBrowserSessionByIdService,
  ) {}

  @EmitEvent('oAuth.browserSession.created')
  @ApplySchema({ schema: OAuthBrowserSessionFieldSchema, operation: 'create' })
  async main(
    payload: OAuthCreateBrowserSessionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthBrowserSession> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
