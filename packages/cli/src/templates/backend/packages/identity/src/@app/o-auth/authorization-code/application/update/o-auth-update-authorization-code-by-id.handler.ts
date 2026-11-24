/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode, OAuthUpdateAuthorizationCodeByIdInput } from '@api/graphql.js';
import { OAuthFindAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/find/o-auth-find-authorization-code-by-id.service.js';
import { OAuthUpdateAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/update/o-auth-update-authorization-code-by-id.service.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthUpdateAuthorizationCodeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: OAuthUpdateAuthorizationCodeByIdService,
    private readonly findByIdService: OAuthFindAuthorizationCodeByIdService,
  ) {}

  @EmitEvent('oAuth.authorizationCode.updated')
  @ApplySchema({ schema: OAuthAuthorizationCodeFieldSchema, operation: 'update' })
  async main(
    payload: OAuthUpdateAuthorizationCodeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAuthorizationCode> {
    const authorizationCode = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!authorizationCode) {
      throw new NotFoundException(`OAuthAuthorizationCode with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, authorizationCode);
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
