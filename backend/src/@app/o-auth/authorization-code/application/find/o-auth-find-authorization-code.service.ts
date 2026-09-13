/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql';
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindAuthorizationCodeService {
  constructor(private readonly repository: OAuthDrizzleAuthorizationCodeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthAuthorizationCode> {
    const authorizationCode = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return authorizationCode;
  }
}
