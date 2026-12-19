/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql.js';
import { OAuthDeleteAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/delete/o-auth-delete-authorization-code-by-id.service.js';
import { OAuthFindAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/find/o-auth-find-authorization-code-by-id.service.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { oAuthTranslateDeleteAuthorizationCodeError } from '@app/o-auth/shared/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class OAuthDeleteAuthorizationCodeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: OAuthDeleteAuthorizationCodeByIdService,
    private readonly findByIdService: OAuthFindAuthorizationCodeByIdService,
  ) {}

  @EmitEvent('oAuth.authorizationCode.deleted')
  @Format(OAuthAuthorizationCodeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAuthorizationCode> {
    const authorizationCode = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!authorizationCode) {
      throw new NotFoundException(`OAuthAuthorizationCode with id: ${id}, not found`);
    }

    // #region customizations
    try {
      await this.deleteByIdService.main(id, constraint, handlerMeta);
    } catch (error) {
      throw oAuthTranslateDeleteAuthorizationCodeError(error);
    }
    // #endregion

    return authorizationCode;
  }
}
