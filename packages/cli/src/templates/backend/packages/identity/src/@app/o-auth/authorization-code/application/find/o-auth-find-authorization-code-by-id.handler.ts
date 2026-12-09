/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql.js';
import { OAuthFindAuthorizationCodeByIdService } from '@app/o-auth/authorization-code/application/find/o-auth-find-authorization-code-by-id.service.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindAuthorizationCodeByIdHandler {
  constructor(private readonly findByIdService: OAuthFindAuthorizationCodeByIdService) {}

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

    return authorizationCode;
  }
}
