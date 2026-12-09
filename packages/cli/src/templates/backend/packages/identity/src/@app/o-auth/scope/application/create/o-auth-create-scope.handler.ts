/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { OAuthCreateScopeInput, OAuthScope } from '@api/graphql.js';
import { OAuthCreateScopeService } from '@app/o-auth/scope/application/create/o-auth-create-scope.service.js';
import { OAuthFindScopeByIdService } from '@app/o-auth/scope/application/find/o-auth-find-scope-by-id.service.js';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthCreateScopeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: OAuthCreateScopeService,
    private readonly findByIdService: OAuthFindScopeByIdService,
  ) {}

  @EmitEvent('oAuth.scope.created')
  @ApplySchema({ schema: OAuthScopeFieldSchema, operation: 'create' })
  async main(payload: OAuthCreateScopeInput, handlerMeta?: HandlerMeta): Promise<OAuthScope> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
