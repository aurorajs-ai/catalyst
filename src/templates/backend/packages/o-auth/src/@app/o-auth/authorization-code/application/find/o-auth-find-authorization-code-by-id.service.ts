/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql';
import { OAuthSequelizeAuthorizationCodeRepository } from '@app/o-auth/authorization-code';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindAuthorizationCodeByIdService {
  constructor(private readonly repository: OAuthSequelizeAuthorizationCodeRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAuthorizationCode> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
