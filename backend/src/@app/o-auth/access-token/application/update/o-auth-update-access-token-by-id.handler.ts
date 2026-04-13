/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessToken, OAuthUpdateAccessTokenByIdInput } from '@api/graphql';
import {
  OAuthFindAccessTokenByIdService,
  OAuthUpdateAccessTokenByIdService,
} from '@app/o-auth/access-token';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthUpdateAccessTokenByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: OAuthUpdateAccessTokenByIdService,
    private readonly findByIdService: OAuthFindAccessTokenByIdService,
  ) {}

  @EmitEvent('oAuth.accessToken.updated')
  @ApplySchema(OAuthAccessTokenFieldSchema)
  async main(
    payload: OAuthUpdateAccessTokenByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAccessToken> {
    const accessToken = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!accessToken) {
      throw new NotFoundException(`OAuthAccessToken with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diff(payload, accessToken);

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
