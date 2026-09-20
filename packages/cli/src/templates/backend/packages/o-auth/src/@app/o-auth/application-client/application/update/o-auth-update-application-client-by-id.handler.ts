/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient, OAuthUpdateApplicationClientByIdInput } from '@api/graphql.js';
import { OAuthFindApplicationClientByIdService } from '@app/o-auth/application-client/application/find/o-auth-find-application-client-by-id.service.js';
import { OAuthUpdateApplicationClientByIdService } from '@app/o-auth/application-client/application/update/o-auth-update-application-client-by-id.service.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthUpdateApplicationClientByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: OAuthUpdateApplicationClientByIdService,
    private readonly findByIdService: OAuthFindApplicationClientByIdService,
  ) {}

  @EmitEvent('oAuth.applicationClient.updated')
  @ApplySchema({ schema: OAuthApplicationClientFieldSchema, operation: 'update' })
  async main(
    payload: OAuthUpdateApplicationClientByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthApplicationClient> {
    const applicationClient = await this.findByIdService.main(
      payload.applicationId,
      payload.clientId,
      constraint,
      handlerMeta,
    );

    if (!applicationClient) {
      throw new NotFoundException(
        `OAuthApplicationClient with applicationId: ${payload.applicationId}, clientId: ${payload.clientId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, applicationClient);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        applicationId: payload.applicationId,
        clientId: payload.clientId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.applicationId,
      payload.clientId,
      constraint,
      handlerMeta,
    );
  }
}
