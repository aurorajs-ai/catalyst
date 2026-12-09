/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication, OAuthUpdateApplicationByIdInput } from '@api/graphql.js';
import { OAuthFindApplicationByIdService } from '@app/o-auth/application/application/find/o-auth-find-application-by-id.service.js';
import { OAuthUpdateApplicationByIdService } from '@app/o-auth/application/application/update/o-auth-update-application-by-id.service.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { assertConfidentialApplicationHasSecret } from '@app/o-auth/application/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthUpdateApplicationByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: OAuthUpdateApplicationByIdService,
    private readonly findByIdService: OAuthFindApplicationByIdService,
  ) {}

  @EmitEvent('oAuth.application.updated')
  @ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'update' })
  async main(
    payload: OAuthUpdateApplicationByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplication> {
    const application = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!application) {
      throw new NotFoundException(`OAuthApplication with id: ${payload.id}, not found`);
    }

    // Edited by hand: validate the RESULTING state (presented value, else the stored one), so a
    // confidential application can never end up with no secret.
    assertConfidentialApplicationHasSecret({
      tokenEndpointAuthMethod:
        payload.tokenEndpointAuthMethod ?? application.tokenEndpointAuthMethod,
      secret: payload.secret !== undefined ? payload.secret : application.secret,
    });

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, application);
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
