/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthCountAccessTokenService } from '@app/o-auth/access-token/application/count/o-auth-count-access-token.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCountAccessTokenHandler {
  constructor(private readonly countService: OAuthCountAccessTokenService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.countService.main(queryStatement, constraint, handlerMeta);
  }
}
